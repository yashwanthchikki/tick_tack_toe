class GameManager {
    constructor() {
        this.rooms = new Map();
    }

    createRoom(roomId, hostId, mode, isPublic, timeoutCallback) {
        this.rooms.set(roomId, {
            id: roomId,
            host: hostId,
            players: [hostId],
            playerData: {},
            mode,
            isPublic,
            board: Array(9).fill(null),
            turn: 'X',
            moves: [],
            status: 'waiting',
            timer: null,
            timeLimit: mode === 'timed' ? 30000 : 0,
            timeoutCallback,
            rematchRequests: new Set()
        });
        return this.rooms.get(roomId);
    }

    getRoom(roomId) {
        return this.rooms.get(roomId);
    }

    getPublicRooms() {
        const publicRooms = [];
        for (const [id, room] of this.rooms) {
            if (room.isPublic && room.status === 'waiting') {
                publicRooms.push(room);
            }
        }
        return publicRooms;
    }

    searchRooms(query, modeFilter) {
        const publicRooms = [];
        const lowerQuery = query.toLowerCase();
        for (const [id, room] of this.rooms) {
            if (room.isPublic && room.status === 'waiting') {
                // Filter by Mode if provided
                if (modeFilter && modeFilter !== 'all' && room.mode !== modeFilter) {
                    continue;
                }

                // Search by Room ID or Host ID (partial match)
                if (room.id.toLowerCase().includes(lowerQuery) || room.host.toLowerCase().includes(lowerQuery)) {
                    publicRooms.push(room);
                }
            }
        }
        return publicRooms;
    }

    joinRoom(roomId, playerId, userData) {
        const room = this.rooms.get(roomId);
        if (!room) return { error: 'Room not found' };
        if (room.players.length >= 2) return { error: 'Room full' };

        room.players.push(playerId);
        room.playerData[playerId] = userData;
        room.status = 'playing';
        return { room };
    }

    startGame(roomId) {
        const room = this.rooms.get(roomId);
        if (room && room.mode === 'timed') {
            this.resetTimer(room);
        }
    }

    resetTimer(room) {
        if (room.timer) clearTimeout(room.timer);
        room.timer = setTimeout(() => {
            this.handleTimeout(room);
        }, room.timeLimit);
    }

    handleTimeout(room) {
        if (room.status !== 'playing') return;
        const winner = room.turn === 'X' ? 'O' : 'X';
        room.status = 'finished';
        if (room.timeoutCallback) {
            room.timeoutCallback(room.id, winner);
        }
    }

    makeMove(roomId, playerId, position) {
        const room = this.rooms.get(roomId);
        if (!room) return { error: 'Room not found' };
        if (room.status !== 'playing') return { error: 'Game not in progress' };

        const playerIndex = room.players.indexOf(playerId);
        if (playerIndex === -1) return { error: 'Player not in room' };

        const symbol = playerIndex === 0 ? 'X' : 'O';
        if (room.turn !== symbol) return { error: 'Not your turn' };
        if (room.board[position]) return { error: 'Cell occupied' };

        // Disappearing logic
        if (room.mode === 'disappearing') {
            if (room.moves.length >= 6) {
                const oldestMove = room.moves.shift();
                room.board[oldestMove.position] = null;
            }
            room.moves.push({ player: symbol, position });
        }

        room.board[position] = symbol;

        const winner = this.checkWin(room.board);
        if (winner) {
            room.status = 'finished';
            if (room.timer) clearTimeout(room.timer);
            return { success: true, winner, board: room.board, room };
        }

        let isDraw = false;
        if (room.mode !== 'disappearing' && room.board.every(cell => cell !== null)) {
            isDraw = true;
        }

        if (isDraw) {
            room.status = 'finished';
            if (room.timer) clearTimeout(room.timer);
            return { success: true, winner: 'draw', board: room.board, room };
        }

        room.turn = symbol === 'X' ? 'O' : 'X';

        if (room.mode === 'timed') {
            this.resetTimer(room);
        }

        return { success: true, board: room.board, turn: room.turn, room };
    }

    requestRematch(roomId, playerId) {
        const room = this.rooms.get(roomId);
        if (!room) return { error: 'Room not found' };

        room.rematchRequests.add(playerId);

        if (room.rematchRequests.size === 2) {
            // Restart game
            room.board = Array(9).fill(null);
            room.turn = 'X';
            room.moves = [];
            room.status = 'playing';
            room.rematchRequests.clear();
            room.timer = null;

            return { restart: true, room };
        }

        return { restart: false, room };
    }

    leaveRoom(roomId, playerId) {
        const room = this.rooms.get(roomId);
        if (!room) return;

        // If waiting, just remove player
        if (room.status === 'waiting') {
            room.players = room.players.filter(p => p !== playerId);
            if (room.players.length === 0) this.rooms.delete(roomId);
            return;
        }

        // If playing or finished, close room usually
        this.rooms.delete(roomId);
        return { closed: true };
    }

    checkWin(board) {
        const lines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];
        for (let i = 0; i < lines.length; i++) {
            const [a, b, c] = lines[i];
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                return board[a];
            }
        }
        return null;
    }
}

module.exports = new GameManager();
