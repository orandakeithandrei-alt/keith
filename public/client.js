const statusEl = document.getElementById('status');
const playersEl = document.getElementById('players');
const choicesEl = document.getElementById('choices');
const roundEl = document.getElementById('round');
const resultEl = document.getElementById('result');
const logEl = document.getElementById('log');
const nameInput = document.getElementById('name');
const roomInput = document.getElementById('room');
const joinBtn = document.getElementById('join');
const resetBtn = document.getElementById('resetScores');
const copyBtn = document.getElementById('copyLink');

const socket = io();

function setStatus(text) { statusEl.textContent = text; }
function log(message) {
	logEl.textContent += `\n${new Date().toLocaleTimeString()}  ${message}`;
	logEl.scrollTop = logEl.scrollHeight;
}

function updatePlayers(players) {
	playersEl.innerHTML = '';
	players.forEach((p) => {
		const div = document.createElement('div');
		div.className = 'player';
		div.innerHTML = `<h3>${p.name}</h3><div class="score">${p.score}</div>`;
		playersEl.appendChild(div);
	});
}

function enablePlayUI(enabled) {
	choicesEl.style.display = enabled ? 'flex' : 'none';
	resetBtn.disabled = !enabled;
	copyBtn.disabled = !enabled;
}

function setRound(n) { roundEl.textContent = n ? `Round ${n}` : ''; }

const params = new URLSearchParams(location.search);
if (params.get('room')) roomInput.value = params.get('room');
if (params.get('name')) nameInput.value = params.get('name');

joinBtn.addEventListener('click', () => {
	const name = nameInput.value.trim() || 'Player';
	const roomId = roomInput.value.trim();
	socket.emit('join', { roomId, name });
});

resetBtn.addEventListener('click', () => socket.emit('reset_scores'));

copyBtn.addEventListener('click', async () => {
	const url = new URL(location.href);
	url.searchParams.set('room', roomInput.value);
	if (nameInput.value) url.searchParams.set('name', nameInput.value);
	await navigator.clipboard.writeText(url.toString());
	copyBtn.textContent = 'Copied!';
	setTimeout(() => (copyBtn.textContent = 'Copy Invite Link'), 1200);
});

choicesEl.addEventListener('click', (e) => {
	const target = e.target.closest('.choice');
	if (!target) return;
	const choice = target.getAttribute('data-choice');
	socket.emit('choose', choice);
	[...choicesEl.querySelectorAll('.choice')].forEach(c => c.classList.remove('selected'));
	target.classList.add('selected');
	resultEl.textContent = 'Waiting for opponent...';
	resultEl.className = 'result';
});

socket.on('connect', () => setStatus('Connected'));
socket.on('disconnect', () => setStatus('Disconnected'));

socket.on('joined', ({ roomId }) => {
	roomInput.value = roomId;
	enablePlayUI(true);
	setStatus(`In room ${roomId}`);
	log(`Joined room ${roomId}`);
});

socket.on('room_update', ({ roomId, players, round }) => {
	updatePlayers(players);
	setRound(round);
	if (roomId) roomInput.value = roomId;
});

socket.on('choice_made', ({ playerId }) => {
	log(`Player ${playerId.slice(0,6)} locked choice`);
});

socket.on('round_result', ({ round, choices, winnerId, players }) => {
	updatePlayers(players);
	setRound(round + 1);
	const [a, b] = Object.values(choices);
	let text = `You chose ${Object.entries(choices).find(([id]) => id === socket.id)?.[1] || '?'}; Opponent chose ${Object.entries(choices).find(([id]) => id !== socket.id)?.[1] || '?'}`;
	if (!winnerId) {
		resultEl.textContent = `Draw. ${text}`;
		resultEl.className = 'result';
	} else if (winnerId === socket.id) {
		resultEl.textContent = `You win! ${text}`;
		resultEl.className = 'result win';
	} else {
		resultEl.textContent = `You lose. ${text}`;
		resultEl.className = 'result lose';
	}
	[...choicesEl.querySelectorAll('.choice')].forEach(c => c.classList.remove('selected'));
});

socket.on('error_message', (m) => {
	alert(m);
});

