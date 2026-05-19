import http from 'http';
import dotenv from 'dotenv';
dotenv.config();

import app from './src/app.js';
import { initSocket } from './src/services/socket.js';
import { startLeaderboardCron } from './src/jobs/refreshLeaderboard.js';
import { startActivatePuzzleCron } from './src/jobs/activatePuzzle.js';

const PORT = process.env.PORT || 3000;

const httpServer = http.createServer(app);
initSocket(httpServer);

// Start Cron Jobs
startLeaderboardCron();
startActivatePuzzleCron();

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
