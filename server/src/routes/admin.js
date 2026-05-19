import express from 'express';
import jwt from 'jsonwebtoken';
import db from '../db/pool.js';
import { verifyAdminToken } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_SECRET = process.env.ADMIN_SECRET_KEY || 'another_long_random_string_placeholder';

// POST /api/admin/login
router.post('/login', async (req, res) => {
  const { secret_key } = req.body;
  if (secret_key !== ADMIN_SECRET) {
    return res.status(401).json({ error: 'Invalid admin key' });
  }

  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token });
});

// Use verifyAdminToken for all subsequent routes
router.use(verifyAdminToken);

// GET /api/admin/puzzles
router.get('/puzzles', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM puzzles ORDER BY puzzle_date DESC');
    res.json({ puzzles: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/puzzles
router.post('/puzzles', async (req, res) => {
  const { puzzle_date, is_active, categories } = req.body; // categories is array of 4 objects
  try {
    await db.query('BEGIN');
    const puzzleRes = await db.query(
      'INSERT INTO puzzles (puzzle_date, is_active) VALUES ($1, $2) RETURNING id',
      [puzzle_date, is_active || false]
    );
    const puzzle_id = puzzleRes.rows[0].id;

    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i];
      await db.query(
        'INSERT INTO categories (puzzle_id, name, difficulty, color, words, display_order) VALUES ($1, $2, $3, $4, $5, $6)',
        [puzzle_id, cat.name, cat.difficulty, cat.color, cat.words, i]
      );
    }
    await db.query('COMMIT');
    res.json({ success: true, puzzle_id });
  } catch (err) {
    await db.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/puzzles/:date
router.put('/puzzles/:date', async (req, res) => {
  const { date } = req.params;
  const { is_active } = req.body;
  try {
    await db.query('UPDATE puzzles SET is_active = $1 WHERE puzzle_date = $2', [is_active, date]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/admin/puzzles/:date
router.delete('/puzzles/:date', async (req, res) => {
  try {
    await db.query('DELETE FROM puzzles WHERE puzzle_date = $1', [req.params.date]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/leaderboard/:date
router.get('/leaderboard/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const query = `
      SELECT ds.user_id, u.display_name, u.upi_id, u.pan_number, ds.score,
             ds.time_seconds, ds.wrong_guesses, ds.submitted_at, u.phone,
             ROW_NUMBER() OVER (ORDER BY ds.score DESC, ds.time_seconds ASC, ds.wrong_guesses ASC, ds.submitted_at ASC) AS rank
      FROM daily_scores ds
      JOIN users u ON u.id = ds.user_id
      WHERE ds.puzzle_date = $1 AND ds.is_solved = TRUE
    `;
    const result = await db.query(query, [date]);
    res.json({ leaderboard: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/stats/today
router.get('/stats/today', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const solvers = await db.query('SELECT COUNT(*) FROM daily_scores WHERE puzzle_date = $1 AND is_solved = TRUE', [today]);
    const users = await db.query('SELECT COUNT(*) FROM users');
    
    res.json({
      today_solvers: solvers.rows[0].count,
      total_users: users.rows[0].count
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/prizes/pay
router.post('/prizes/pay', async (req, res) => {
  const { puzzle_date, user_id, amount, rank, score, upi_txn_ref } = req.body;
  try {
    const userRes = await db.query('SELECT display_name, upi_id, pan_number FROM users WHERE id = $1', [user_id]);
    const user = userRes.rows[0];

    await db.query(
      `INSERT INTO prizes (puzzle_date, user_id, display_name, upi_id, pan_number, rank, score, amount, paid, paid_at, upi_txn_ref)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, NOW(), $9)`,
      [puzzle_date, user_id, user.display_name, user.upi_id, user.pan_number, rank, score, amount, upi_txn_ref]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/prizes
router.get('/prizes', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM prizes ORDER BY paid_at DESC');
    res.json({ prizes: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM users ORDER BY created_at DESC');
    res.json({ users: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/users/:id/ban
router.put('/users/:id/ban', async (req, res) => {
  const { is_banned } = req.body;
  try {
    await db.query('UPDATE users SET is_banned = $1 WHERE id = $2', [is_banned, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
