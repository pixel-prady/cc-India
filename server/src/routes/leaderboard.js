import express from 'express';
import db from '../db/pool.js';
import { verifyToken } from '../middleware/auth.js';
import { getPlayerRank } from '../services/leaderboard.js';

const router = express.Router();

// GET /api/leaderboard/:date
router.get('/:date', verifyToken, async (req, res) => {
  try {
    const { date } = req.params;
    
    // First, try to get from cache
    const cacheResult = await db.query(
      'SELECT top10, total_solvers, last_updated FROM leaderboard_cache WHERE puzzle_date = $1',
      [date]
    );

    if (cacheResult.rows.length > 0) {
      return res.json({
        success: true,
        top10: cacheResult.rows[0].top10,
        total_solvers: cacheResult.rows[0].total_solvers,
        last_updated: cacheResult.rows[0].last_updated
      });
    }

    // If cache not found, return empty leaderboard
    res.json({
      success: true,
      top10: [],
      total_solvers: 0,
      last_updated: new Date()
    });
  } catch (err) {
    console.error('Fetch Leaderboard Error:', err);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// GET /api/leaderboard/:date/my-rank
router.get('/:date/my-rank', verifyToken, async (req, res) => {
  try {
    const { date } = req.params;
    const user_id = req.user.id;

    const rank = await getPlayerRank(user_id, date);
    
    if (rank === null) {
      return res.status(404).json({ error: 'No score submitted' });
    }

    res.json({ success: true, rank });
  } catch (err) {
    console.error('Fetch Rank Error:', err);
    res.status(500).json({ error: 'Failed to fetch rank' });
  }
});

export default router;
