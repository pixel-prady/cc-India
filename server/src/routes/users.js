import express from 'express';
import db from '../db/pool.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.use(verifyToken);

router.get('/me', async (req, res) => {
  try {
    const result = await db.query('SELECT id, display_name, phone, email, upi_id, pan_number, avatar_index, total_played, total_wins, current_streak, max_streak, prizes_won, total_prize_amt FROM users WHERE id = $1', [req.user.user_id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/me', async (req, res) => {
  try {
    const { upi_id } = req.body;
    await db.query('UPDATE users SET upi_id = $1 WHERE id = $2', [upi_id, req.user.user_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
