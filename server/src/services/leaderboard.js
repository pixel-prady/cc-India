import db from '../db/pool.js';

export async function refreshLeaderboardCache(puzzleDate) {
  const query = `
    SELECT ds.user_id, u.display_name, ds.score,
           ds.time_seconds, ds.wrong_guesses, ds.submitted_at,
           ROW_NUMBER() OVER (
             ORDER BY ds.score DESC, ds.time_seconds ASC,
                      ds.wrong_guesses ASC, ds.submitted_at ASC
           ) AS rank
    FROM daily_scores ds
    JOIN users u ON u.id = ds.user_id
    WHERE ds.puzzle_date = $1 AND ds.is_solved = TRUE
    ORDER BY rank
    LIMIT 10;
  `;

  const top10Result = await db.query(query, [puzzleDate]);
  
  const totalSolversResult = await db.query(
    'SELECT COUNT(*) FROM daily_scores WHERE puzzle_date = $1 AND is_solved = TRUE',
    [puzzleDate]
  );
  const totalSolvers = parseInt(totalSolversResult.rows[0].count, 10);

  // Upsert into leaderboard_cache
  await db.query(`
    INSERT INTO leaderboard_cache (puzzle_date, top10, total_solvers, last_updated)
    VALUES ($1, $2, $3, NOW())
    ON CONFLICT (puzzle_date) 
    DO UPDATE SET top10 = EXCLUDED.top10, total_solvers = EXCLUDED.total_solvers, last_updated = NOW()
  `, [puzzleDate, JSON.stringify(top10Result.rows), totalSolvers]);
}

export async function getPlayerRank(userId, puzzleDate) {
  const userScoreResult = await db.query(
    'SELECT score, time_seconds, wrong_guesses, submitted_at FROM daily_scores WHERE user_id = $1 AND puzzle_date = $2 AND is_solved = TRUE',
    [userId, puzzleDate]
  );

  if (userScoreResult.rows.length === 0) return null;

  const { score, time_seconds, wrong_guesses, submitted_at } = userScoreResult.rows[0];

  const rankResult = await db.query(`
    SELECT COUNT(*) + 1 AS rank
    FROM daily_scores
    WHERE puzzle_date = $1 AND is_solved = TRUE AND
    (
      score > $2 OR
      (score = $2 AND time_seconds < $3) OR
      (score = $2 AND time_seconds = $3 AND wrong_guesses < $4) OR
      (score = $2 AND time_seconds = $3 AND wrong_guesses = $4 AND submitted_at < $5)
    )
  `, [puzzleDate, score, time_seconds, wrong_guesses, submitted_at]);

  return parseInt(rankResult.rows[0].rank, 10);
}
