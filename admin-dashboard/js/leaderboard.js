import { getAuthHeaders, logout } from './auth.js';
const API_BASE = 'http://localhost:3000/api';

document.getElementById('logoutBtn').addEventListener('click', logout);

// Set today's date
const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
const formatter = new Intl.DateTimeFormat('en-CA', options);
const today = formatter.format(new Date());

document.getElementById('datePicker').value = today;

document.getElementById('loadBtn').addEventListener('click', loadLeaderboard);

async function loadLeaderboard() {
    const date = document.getElementById('datePicker').value;
    try {
        const res = await fetch(`${API_BASE}/admin/leaderboard/${date}`, { headers: getAuthHeaders() });
        if(res.ok) {
            const data = await res.json();
            const tbody = document.getElementById('leaderboardTable');
            tbody.innerHTML = '';

            data.leaderboard.forEach((r, idx) => {
                // Top 10 only for prizes typically
                const amount = idx === 0 ? 200 : (idx === 1 ? 100 : (idx === 2 ? 50 : (idx < 10 ? 20 : 0)));
                
                const tr = document.createElement('tr');
                tr.className = 'border-b hover:bg-gray-50';
                tr.innerHTML = `
                    <td class="p-4 font-bold text-gray-500">${r.rank}</td>
                    <td class="p-4">${r.display_name}<br><span class="text-xs text-gray-400">${r.phone || 'Google Login'}</span></td>
                    <td class="p-4 font-bold text-primary">${r.score}</td>
                    <td class="p-4">${r.time_seconds}s (${r.wrong_guesses} wrong)</td>
                    <td class="p-4 text-sm text-gray-600">${r.upi_id || 'Not Provided'}</td>
                    <td class="p-4">
                        ${amount > 0 ? `<button onclick="payPrize('${date}', '${r.user_id}', ${amount}, ${r.rank}, ${r.score})" class="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600">Pay ₹${amount}</button>` : '-'}
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch(err) { console.error(err); }
}

window.payPrize = async (date, userId, amount, rank, score) => {
    const ref = prompt(`Enter UPI Transaction Reference for ₹${amount} payment:`);
    if(!ref) return;

    try {
        const res = await fetch(`${API_BASE}/admin/prizes/pay`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ puzzle_date: date, user_id: userId, amount, rank, score, upi_txn_ref: ref })
        });
        if(res.ok) {
            alert('Prize marked as paid!');
        } else {
            alert('Failed to update prize');
        }
    } catch(err) { alert('Error'); }
};

loadLeaderboard();
