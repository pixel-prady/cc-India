import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import axios from 'axios';
import db from '../db/pool.js';
import { sendOtp } from '../services/sms.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '30d';

// POST /api/auth/google
router.post('/google', async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) return res.status(400).json({ error: 'Missing idToken' });

  try {
    // 1. Verify token with Google API (for simplicity using tokeninfo endpoint)
    const googleRes = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    const { sub: google_id, email, name, picture } = googleRes.data;

    if (!google_id) return res.status(400).json({ error: 'Invalid Google token' });

    // 2. Check if user exists
    let userResult = await db.query('SELECT * FROM users WHERE google_id = $1', [google_id]);
    let user;

    if (userResult.rows.length === 0) {
      // 3. Create new user
      const insertResult = await db.query(
        `INSERT INTO users (google_id, email, display_name) 
         VALUES ($1, $2, $3) RETURNING *`,
        [google_id, email, name || 'Player']
      );
      user = insertResult.rows[0];
    } else {
      user = userResult.rows[0];
    }

    if (user.is_banned) return res.status(403).json({ error: 'Account banned' });

    // 4. Update last login
    await db.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    // 5. Generate JWT
    const token = jwt.sign({ user_id: user.id, display_name: user.display_name }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({ token, user: { id: user.id, display_name: user.display_name, email: user.email } });
  } catch (err) {
    console.error('Google Auth Error:', err.message);
    res.status(500).json({ error: 'Google Authentication failed' });
  }
});

// POST /api/auth/phone/send-otp
router.post('/phone/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: 'Missing phone number' });

  try {
    const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
    const hash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60000); // 10 minutes

    await db.query(
      `INSERT INTO otp_verifications (phone, otp_hash, expires_at) VALUES ($1, $2, $3)`,
      [phone, hash, expiresAt]
    );

    await sendOtp(phone, otp);

    res.json({ success: true, message: 'OTP sent successfully' });
  } catch (err) {
    console.error('OTP Send Error:', err);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// POST /api/auth/phone/verify-otp
router.post('/phone/verify-otp', async (req, res) => {
  const { phone, otp } = req.body;
  if (!phone || !otp) return res.status(400).json({ error: 'Missing phone or OTP' });

  try {
    const otpResult = await db.query(
      `SELECT * FROM otp_verifications 
       WHERE phone = $1 AND used = FALSE AND expires_at > NOW() 
       ORDER BY created_at DESC LIMIT 1`,
      [phone]
    );

    if (otpResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const otpRecord = otpResult.rows[0];
    const isValid = await bcrypt.compare(otp, otpRecord.otp_hash);

    if (!isValid) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // Mark used
    await db.query('UPDATE otp_verifications SET used = TRUE WHERE id = $1', [otpRecord.id]);

    // Find or create user
    let userResult = await db.query('SELECT * FROM users WHERE phone = $1', [phone]);
    let user;

    if (userResult.rows.length === 0) {
      const insertResult = await db.query(
        `INSERT INTO users (phone, display_name) VALUES ($1, $2) RETURNING *`,
        [phone, 'Player']
      );
      user = insertResult.rows[0];
    } else {
      user = userResult.rows[0];
    }

    if (user.is_banned) return res.status(403).json({ error: 'Account banned' });

    await db.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    const token = jwt.sign({ user_id: user.id, display_name: user.display_name }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({ token, user: { id: user.id, display_name: user.display_name, phone: user.phone } });
  } catch (err) {
    console.error('OTP Verify Error:', err);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];
  try {
    // Verify token ignoring expiration
    const decoded = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true });
    
    // Validate user still exists and not banned
    const userResult = await db.query('SELECT id, display_name, is_banned FROM users WHERE id = $1', [decoded.user_id]);
    if (userResult.rows.length === 0 || userResult.rows[0].is_banned) {
      return res.status(403).json({ error: 'Invalid or banned user' });
    }

    const user = userResult.rows[0];
    const newToken = jwt.sign({ user_id: user.id, display_name: user.display_name }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    
    res.json({ token: newToken });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  // Simple token invalidation: frontend clears it. 
  // For backend, real invalidation would require a redis blacklist.
  res.json({ success: true, message: 'Logged out successfully' });
});

export default router;
