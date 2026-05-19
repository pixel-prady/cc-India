import db from './src/db/pool.js';

const puzzles = [];
for (let i = 0; i < 5; i++) {
  const dateObj = new Date();
  dateObj.setDate(dateObj.getDate() + i);
  const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
  const formatter = new Intl.DateTimeFormat('en-CA', options);
  const dateStr = formatter.format(dateObj);

  puzzles.push({
    date: dateStr,
    is_active: i === 0, // make today's puzzle active
    categories: [
      { name: 'Indian Cities', difficulty: 0, color: 'green', words: ['DELHI', 'MUMBAI', 'PUNE', 'PATNA'] },
      { name: 'Cricket Terms', difficulty: 1, color: 'amber', words: ['WICKET', 'PITCH', 'STUMP', 'BAT'] },
      { name: 'Bollywood Actors', difficulty: 2, color: 'blue', words: ['SHAH RUKH', 'SALMAN', 'AAMIR', 'HRITHIK'] },
      { name: 'Indian Sweets', difficulty: 3, color: 'pink', words: ['LADDU', 'BARFI', 'JALEBI', 'PEDA'] }
    ]
  });
}

async function seed() {
  try {
    for (const p of puzzles) {
      // Check if exists first to be safe
      const check = await db.query('SELECT id FROM puzzles WHERE puzzle_date = $1', [p.date]);
      if (check.rows.length === 0) {
        const pRes = await db.query('INSERT INTO puzzles (puzzle_date, is_active) VALUES ($1, $2) RETURNING id', [p.date, p.is_active]);
        const pId = pRes.rows[0].id;
        for (let i = 0; i < p.categories.length; i++) {
          const cat = p.categories[i];
          await db.query(
            'INSERT INTO categories (puzzle_id, name, difficulty, color, words, display_order) VALUES ($1, $2, $3, $4, $5, $6)',
            [pId, cat.name, cat.difficulty, cat.color, cat.words, i]
          );
        }
      }
    }
    console.log('Seeded 5 test puzzles successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seed();
