-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── TABLE 1: users ───
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id       VARCHAR(255) UNIQUE,          -- from Google OAuth
  phone           VARCHAR(20) UNIQUE,           -- +919876543210
  display_name    VARCHAR(60) NOT NULL DEFAULT 'Player',
  email           VARCHAR(255),                 -- from Google OAuth
  upi_id          VARCHAR(100),                 -- for prize payment
  pan_number      VARCHAR(10),                  -- for TDS compliance
  avatar_index    INT DEFAULT 0,                -- index of avatar icon
  is_banned       BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  last_login      TIMESTAMPTZ DEFAULT NOW(),
  total_played    INT DEFAULT 0,
  total_wins      INT DEFAULT 0,
  current_streak  INT DEFAULT 0,
  max_streak      INT DEFAULT 0,
  prizes_won      INT DEFAULT 0,
  total_prize_amt NUMERIC(10,2) DEFAULT 0
);

-- ─── TABLE 2: puzzles ───
CREATE TABLE puzzles (
  id           SERIAL PRIMARY KEY,
  puzzle_date  DATE UNIQUE NOT NULL,             -- '2025-06-01'
  is_active    BOOLEAN DEFAULT FALSE,
  created_by   VARCHAR(60) DEFAULT 'admin',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TABLE 3: categories ───
CREATE TABLE categories (
  id           SERIAL PRIMARY KEY,
  puzzle_id    INT REFERENCES puzzles(id) ON DELETE CASCADE,
  name         VARCHAR(80) NOT NULL,
  difficulty   INT NOT NULL CHECK (difficulty IN (0,1,2,3)),
  color        VARCHAR(10) NOT NULL CHECK (color IN ('green','amber','blue','pink')),
  words        TEXT[] NOT NULL,                  -- array of 4 words
  display_order INT NOT NULL DEFAULT 0
);

-- ─── TABLE 4: daily_scores ───
CREATE TABLE daily_scores (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  puzzle_id       INT REFERENCES puzzles(id) ON DELETE CASCADE,
  puzzle_date     DATE NOT NULL,
  start_time      TIMESTAMPTZ NOT NULL,          -- when Game screen loaded
  end_time        TIMESTAMPTZ,                   -- when last group solved
  time_seconds    NUMERIC(8,2),                  -- end - start in seconds
  wrong_guesses   INT DEFAULT 0,
  score           INT DEFAULT 0,
  is_solved       BOOLEAN DEFAULT FALSE,
  guess_history   JSONB,                         -- array of guess arrays
  submitted_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, puzzle_date)                   -- one entry per user per day
);

-- ─── TABLE 5: leaderboard_cache ───
-- Refreshed every 60 seconds by a cron job, fast to read
CREATE TABLE leaderboard_cache (
  puzzle_date     DATE PRIMARY KEY,
  top10           JSONB NOT NULL,                -- array of top 10 objects
  total_solvers   INT DEFAULT 0,
  last_updated    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TABLE 6: prizes ───
CREATE TABLE prizes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  puzzle_date     DATE NOT NULL,
  user_id         UUID REFERENCES users(id),
  display_name    VARCHAR(60),
  upi_id          VARCHAR(100),
  pan_number      VARCHAR(10),
  rank            INT NOT NULL,
  score           INT NOT NULL,
  amount          NUMERIC(10,2) NOT NULL,
  paid            BOOLEAN DEFAULT FALSE,
  paid_at         TIMESTAMPTZ,
  paid_by         VARCHAR(60) DEFAULT 'admin',
  upi_txn_ref     VARCHAR(100),                  -- UPI transaction ID
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TABLE 7: admin_sessions ───
CREATE TABLE admin_sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token       VARCHAR(255) UNIQUE NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  expires_at  TIMESTAMPTZ NOT NULL
);

-- ─── TABLE 8: otp_verifications ───
CREATE TABLE otp_verifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       VARCHAR(20) NOT NULL,
  otp_hash    VARCHAR(255) NOT NULL,             -- bcrypt hash of OTP
  expires_at  TIMESTAMPTZ NOT NULL,              -- 10 minutes from creation
  used        BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── INDEXES for performance ───
CREATE INDEX idx_daily_scores_date   ON daily_scores(puzzle_date);
CREATE INDEX idx_daily_scores_score  ON daily_scores(puzzle_date, score DESC);
CREATE INDEX idx_daily_scores_user   ON daily_scores(user_id);
CREATE INDEX idx_prizes_date         ON prizes(puzzle_date);
CREATE INDEX idx_puzzles_date        ON puzzles(puzzle_date);
CREATE INDEX idx_categories_puzzle   ON categories(puzzle_id);
