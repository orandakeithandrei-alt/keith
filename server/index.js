import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
app.use(cors());
app.use(express.static('public'));

const server = http.createServer(app);
const io = new Server(server, {
	cors: { origin: '*'}
});

// In-memory game state. For demo purposes only.
const rooms = new Map();

function getOrCreateRoom(roomId) {
	if (!rooms.has(roomId)) {
		rooms.set(roomId, {
			id: roomId,
			players: new Map(), // socketId -> { name, choice|null, score }
			round: 1,
			createdAt: Date.now()
		});
	}
	return rooms.get(roomId);
}

function determineResult(choiceA, choiceB) {
	if (choiceA === choiceB) return 'draw';
	const winsOver = {
		rock: 'scissors',
		paper: 'rock',
		scissors: 'paper'
	};
	return winsOver[choiceA] === choiceB ? 'a' : 'b';
}

io.on('connection', (socket) => {
	let joinedRoomId = null;

	socket.on('join', ({ roomId, name }) => {
		if (!roomId) roomId = uuidv4().slice(0, 6);
		const room = getOrCreateRoom(roomId);
		if (room.players.size >= 2) {
			socket.emit('error_message', 'Room is full');
			return;
		}
		joinedRoomId = roomId;
		socket.join(roomId);
		room.players.set(socket.id, { name: name || 'Player', choice: null, score: 0 });
		io.to(roomId).emit('room_update', {
			roomId,
			players: Array.from(room.players, ([id, p]) => ({ id, name: p.name, score: p.score })),
			round: room.round
		});
		socket.emit('joined', { roomId });
	});

	socket.on('choose', (choice) => {
		if (!joinedRoomId) return;
		const room = rooms.get(joinedRoomId);
		if (!room) return;
		if (!['rock', 'paper', 'scissors'].includes(choice)) return;
		const player = room.players.get(socket.id);
		if (!player) return;
		player.choice = choice;
		io.to(joinedRoomId).emit('choice_made', { playerId: socket.id });

		// If both players have chosen, resolve round
		if (room.players.size === 2) {
			const [idA, playerA] = Array.from(room.players)[0];
			const [idB, playerB] = Array.from(room.players)[1];
			if (playerA.choice && playerB.choice) {
				const result = determineResult(playerA.choice, playerB.choice);
				let winnerId = null;
				if (result === 'a') {
					playerA.score += 1;
					winnerId = idA;
				} else if (result === 'b') {
					playerB.score += 1;
					winnerId = idB;
				}
				io.to(joinedRoomId).emit('round_result', {
					round: room.round,
					choices: {
						[idA]: playerA.choice,
						[idB]: playerB.choice
					},
					winnerId,
					players: Array.from(room.players, ([id, p]) => ({ id, name: p.name, score: p.score }))
				});
				// reset for next round
				playerA.choice = null;
				playerB.choice = null;
				room.round += 1;
			}
		}
	});

	socket.on('reset_scores', () => {
		if (!joinedRoomId) return;
		const room = rooms.get(joinedRoomId);
		if (!room) return;
		for (const [, p] of room.players) p.score = 0;
		room.round = 1;
		io.to(joinedRoomId).emit('room_update', {
			roomId: joinedRoomId,
			players: Array.from(room.players, ([id, p]) => ({ id, name: p.name, score: p.score })),
			round: room.round
		});
	});

	socket.on('disconnect', () => {
		if (!joinedRoomId) return;
		const room = rooms.get(joinedRoomId);
		if (!room) return;
		room.players.delete(socket.id);
		io.to(joinedRoomId).emit('room_update', {
			roomId: joinedRoomId,
			players: Array.from(room.players, ([id, p]) => ({ id, name: p.name, score: p.score })),
			round: room.round
		});
		if (room.players.size === 0) {
			rooms.delete(joinedRoomId);
		}
	});
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
	console.log(`Server running on http://localhost:${PORT}`);
});

