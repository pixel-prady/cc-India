import express from 'express';
import db from '../db/pool.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/puzzle/today
router.get('/today', verifyToken, async (req, res) => {
  try {
    // Get today's date in IST format 'YYYY-MM-DD'
    const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
    const formatter = new Intl.DateTimeFormat('en-CA', options); // en-CA gives YYYY-MM-DD
    const dateStr = formatter.format(new Date());

    const puzzleResult = await db.query(
      'SELECT * FROM puzzles WHERE puzzle_date = $1 AND is_active = TRUE',
      [dateStr]
    );

    if (puzzleResult.rows.length === 0) {
      return res.status(404).json({ error: 'No active puzzle for today' });
    }

    const puzzle = puzzleResult.rows[0];

    const categoriesResult = await db.query(
      'SELECT * FROM categories WHERE puzzle_id = $1 ORDER BY display_order ASC',
      [puzzle.id]
    );

    res.json({
      success: true,
      puzzle: {
        id: puzzle.id,
        date: puzzle.puzzle_date,
        categories: categoriesResult.rows.map(c => ({
          id: c.id,
          name: c.name,
          difficulty: c.difficulty,
          color: c.color,
          words: c.words,
          display_order: c.display_order
        }))
      }
    });
  } catch (err) {
    console.error('Fetch Puzzle Error:', err);
    res.status(500).json({ error: 'Failed to fetch puzzle' });
  }
});

export default router;
