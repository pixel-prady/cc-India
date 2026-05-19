import { getAuthHeaders, logout } from './auth.js';
const API_BASE = 'http://localhost:3000/api';

document.getElementById('logoutBtn').addEventListener('click', logout);

const categoriesContainer = document.getElementById('categoriesContainer');
const difficultyColors = [
    { name: 'Easy', val: 0, color: 'green' },
    { name: 'Medium', val: 1, color: 'amber' },
    { name: 'Hard', val: 2, color: 'blue' },
    { name: 'Very Hard', val: 3, color: 'pink' }
];

// Generate 4 category inputs
for(let i=0; i<4; i++) {
    const d = difficultyColors[i];
    const html = `
        <div class="p-4 border rounded bg-gray-50 category-block" data-difficulty="${d.val}" data-color="${d.color}">
            <h3 class="font-bold mb-3 flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-${d.color}-500" style="background-color: ${d.color}"></span>
                Difficulty ${i+1}: ${d.name}
            </h3>
            <div class="mb-3">
                <label class="text-sm font-semibold">Category Name</label>
                <input type="text" class="w-full border p-2 rounded cat-name" required maxlength="80">
            </div>
            <div class="grid grid-cols-4 gap-4">
                <input type="text" class="border p-2 rounded cat-word uppercase" placeholder="Word 1" required maxlength="20">
                <input type="text" class="border p-2 rounded cat-word uppercase" placeholder="Word 2" required maxlength="20">
                <input type="text" class="border p-2 rounded cat-word uppercase" placeholder="Word 3" required maxlength="20">
                <input type="text" class="border p-2 rounded cat-word uppercase" placeholder="Word 4" required maxlength="20">
            </div>
        </div>
    `;
    categoriesContainer.insertAdjacentHTML('beforeend', html);
}

document.getElementById('puzzleForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorMsg = document.getElementById('errorMsg');
    const successMsg = document.getElementById('successMsg');
    errorMsg.classList.add('hidden');
    successMsg.classList.add('hidden');

    const date = document.getElementById('puzzleDate').value;
    const blocks = document.querySelectorAll('.category-block');
    
    let categories = [];
    let allWords = new Set();
    let hasDuplicate = false;

    blocks.forEach(block => {
        const name = block.querySelector('.cat-name').value.trim();
        const words = Array.from(block.querySelectorAll('.cat-word')).map(inp => inp.value.trim().toUpperCase());
        
        words.forEach(w => {
            if(allWords.has(w)) hasDuplicate = true;
            allWords.add(w);
        });

        categories.push({
            name,
            difficulty: parseInt(block.dataset.difficulty),
            color: block.dataset.color,
            words
        });
    });

    if (hasDuplicate) {
        errorMsg.textContent = "Error: All 16 words must be unique!";
        errorMsg.classList.remove('hidden');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/admin/puzzles`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ puzzle_date: date, is_active: false, categories })
        });
        const data = await res.json();
        if (res.ok) {
            successMsg.classList.remove('hidden');
            document.getElementById('puzzleForm').reset();
            setTimeout(() => { successMsg.classList.add('hidden'); }, 3000);
        } else {
            errorMsg.textContent = data.error || 'Failed to save puzzle';
            errorMsg.classList.remove('hidden');
        }
    } catch(err) {
        errorMsg.textContent = 'Network error';
        errorMsg.classList.remove('hidden');
    }
});
