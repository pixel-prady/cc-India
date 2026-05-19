import db from './src/db/pool.js';

async function clearPuzzles() {
  try {
    await db.query('TRUNCATE TABLE puzzles CASCADE');
    console.log('Successfully cleared all puzzles from the database!');
    process.exit(0);
  } catch (err) {
    console.error('Error clearing database:', err);
    process.exit(1);
  }
}

clearPuzzles();
