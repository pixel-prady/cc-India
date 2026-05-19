export function validateGuesses(guessHistory, categories) {
  let correctCount = 0;
  let wrongCount = 0;

  // Pre-process categories to easily check equality
  const categoryWordSets = categories.map(cat => new Set(cat.words.map(w => w.toLowerCase())));

  for (const guess of guessHistory) {
    if (!Array.isArray(guess) || guess.length !== 4) {
      wrongCount++;
      continue;
    }

    const guessSet = new Set(guess.map(w => w.toLowerCase()));
    
    // Check if this guess matches any category perfectly
    let isCorrect = false;
    for (const catSet of categoryWordSets) {
      if (areSetsEqual(guessSet, catSet)) {
        isCorrect = true;
        break;
      }
    }

    if (isCorrect) {
      correctCount++;
    } else {
      wrongCount++;
    }
  }

  return {
    is_solved: correctCount === 4,
    correct_count: correctCount,
    wrong_count: wrongCount
  };
}

function areSetsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}
