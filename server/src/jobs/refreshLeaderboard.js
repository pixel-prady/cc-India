import cron from 'node-cron';
import { refreshLeaderboardCache } from '../services/leaderboard.js';
import { getIO } from '../services/socket.js';

export function startLeaderboardCron() {
  // Run every 60 seconds
  cron.schedule('* * * * *', async () => {
    try {
      const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
      const formatter = new Intl.DateTimeFormat('en-CA', options);
      const todayIST = formatter.format(new Date());

      await refreshLeaderboardCache(todayIST);
      
      try {
        const io = getIO();
        io.to('leaderboard_' + todayIST).emit('leaderboard_updated');
      } catch (err) {
        // io not ready
      }
    } catch (err) {
      console.error('[Cron Error] Failed to refresh leaderboard cache:', err);
    }
  });
}
