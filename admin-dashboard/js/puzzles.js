import { getAuthHeaders, logout } from './auth.js';
const API_BASE = 'http://localhost:3000/api';

document.getElementById('logoutBtn').addEventListener('click', logout);

async function loadPuzzles() {
    try {
        const res = await fetch(`${API_BASE}/admin/puzzles`, { headers: getAuthHeaders() });
        if(res.ok) {
            const data = await res.json();
            const tbody = document.getElementById('puzzlesTable');
            tbody.innerHTML = '';
            
            data.puzzles.forEach(p => {
                const dateStr = new Date(p.puzzle_date).toISOString().split('T')[0];
                const tr = document.createElement('tr');
                tr.className = 'border-b hover:bg-gray-50';
                tr.innerHTML = `
                    <td class="p-4">${p.id}</td>
                    <td class="p-4 font-semibold">${dateStr}</td>
                    <td class="p-4">
                        <input type="checkbox" ${p.is_active ? 'checked' : ''} onchange="toggleActive('${dateStr}', this.checked)">
                    </td>
                    <td class="p-4">
                        <button onclick="deletePuzzle('${dateStr}')" class="text-red-500 hover:underline">Delete</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch(err) { console.error(err); }
}

window.toggleActive = async (date, isActive) => {
    try {
        await fetch(`${API_BASE}/admin/puzzles/${date}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ is_active: isActive })
        });
    } catch(err) { alert('Failed to update'); }
};

window.deletePuzzle = async (date) => {
    if(!confirm(`Delete puzzle for ${date}?`)) return;
    try {
        const res = await fetch(`${API_BASE}/admin/puzzles/${date}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if(res.ok) loadPuzzles();
    } catch(err) { alert('Failed to delete'); }
};

loadPuzzles();
