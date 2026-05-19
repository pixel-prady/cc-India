import cron from 'node-cron';
import db from '../db/pool.js';

export function startActivatePuzzleCron() {
  // Run at 00:00 every day in Asia/Kolkata timezone
  cron.schedule('0 0 * * *', async () => {
    try {
      const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
      const formatter = new Intl.DateTimeFormat('en-CA', options);
      const todayIST = formatter.format(new Date());

      // Activate today's puzzle
      const result = await db.query(
        'UPDATE puzzles SET is_active = TRUE WHERE puzzle_date = $1 RETURNING id',
        [todayIST]
      );

      if (result.rows.length > 0) {
        console.log(`[Cron] Activated puzzle for ${todayIST}`);
      } else {
        console.warn(`[Cron Warning] No puzzle found to activate for ${todayIST}`);
      }
    } catch (err) {
      console.error('[Cron Error] Failed to activate puzzle:', err);
    }
  }, {
    timezone: "Asia/Kolkata"
  });
}
