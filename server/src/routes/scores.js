import express from 'express';
import db from '../db/pool.js';
import { verifyToken } from '../middleware/auth.js';
import { validateGuesses } from '../services/scoring.js';
import { refreshLeaderboardCache, getPlayerRank } from '../services/leaderboard.js';
import { getIO } from '../services/socket.js';

const router = express.Router();

function getTodayIST() {
  const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
  const formatter = new Intl.DateTimeFormat('en-CA', options);
  return formatter.format(new Date());
}

// POST /api/scores/submit
router.post('/submit', verifyToken, async (req, res) => {
  const user_id = req.user.id;
  const { puzzle_date, start_time_ms, end_time_ms, guess_history } = req.body;

  try {
    const todayIST = getTodayIST();
    if (puzzle_date !== todayIST) return res.status(400).json({ error: 'Wrong date' });

    const puzzle = await db.query(
      'SELECT * FROM puzzles WHERE puzzle_date=$1 AND is_active=TRUE', 
      [puzzle_date]
    );
    if (!puzzle.rows.length) return res.status(404).json({ error: 'No puzzle today' });

    const existing = await db.query(
      'SELECT id FROM daily_scores WHERE user_id=$1 AND puzzle_date=$2',
      [user_id, puzzle_date]
    );
    if (existing.rows.length) return res.status(409).json({ error: 'Already submitted' });

    const categories = await db.query(
      'SELECT * FROM categories WHERE puzzle_id=$1', [puzzle.rows[0].id]
    );
    const validationResult = validateGuesses(guess_history, categories.rows);
    if (!validationResult.is_solved) return res.status(400).json({ error: 'Puzzle not solved' });

    const time_seconds = (end_time_ms - start_time_ms) / 1000;
    const wrong_guesses = validationResult.wrong_count;
    const score = Math.max(1, Math.round(10000 - (time_seconds * 5) - (wrong_guesses * 500)));

    await db.query(`
      INSERT INTO daily_scores
      (user_id, puzzle_id, puzzle_date, start_time, end_time,
       time_seconds, wrong_guesses, score, is_solved, guess_history)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE,$9)`,
      [user_id, puzzle.rows[0].id, puzzle_date,
       new Date(start_time_ms), new Date(end_time_ms),
       time_seconds, wrong_guesses, score, JSON.stringify(guess_history)]
    );

    await db.query(`
      UPDATE users 
      SET total_played = total_played + 1, 
          total_wins = total_wins + 1,
          current_streak = current_streak + 1
      WHERE id = $1
    `, [user_id]);

    await refreshLeaderboardCache(puzzle_date);
    
    try {
      getIO().to('leaderboard_' + puzzle_date).emit('leaderboard_updated');
    } catch(e) {
      console.log('Socket IO not available or emit failed', e.message);
    }

    const rank = await getPlayerRank(user_id, puzzle_date);
    
    return res.json({ success: true, score, rank, time_seconds, wrong_guesses });

  } catch (err) {
    console.error('Submit Score Error:', err);
    res.status(500).json({ error: 'Failed to submit score' });
  }
});

// GET /api/scores/my/:date
router.get('/my/:date', verifyToken, async (req, res) => {
  try {
    const { date } = req.params;
    const user_id = req.user.id;
    
    const result = await db.query(
      'SELECT * FROM daily_scores WHERE user_id = $1 AND puzzle_date = $2',
      [user_id, date]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No score found' });
    }

    res.json({ success: true, score: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch score' });
  }
});

export default router;
