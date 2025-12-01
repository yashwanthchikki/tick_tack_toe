const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const sequelize = require('./config/sqlite');
const authRoutes = require('./routes/auth');
const buddyRoutes = require('./routes/buddies');
const statsRoutes = require('./routes/stats');
const GameManager = require('./game/GameManager');
const { saveMatch } = require('./services/MatchService');
const auth = require('./middleware/auth');

require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Connect Databases
connectDB();
sequelize.sync({ alter: true }).then(() => console.log('SQLite synced'));

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/buddies', buddyRoutes);
app.use('/api/stats', statsRoutes);

// Socket Middleware
io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication error"));
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) return next(new Error("Authentication error"));
        socket.user = decoded.user;
        next();
    });
});

// User Status Tracking
const userStatus = new Map(); // userId -> { status, socketId }

const broadcastStatus = (userId, status) => {
    io.emit('status_update', { userId, status });
};

// Socket.io Logic
io.on('connection', (socket) => {
    const userId = socket.user.id;
    console.log('New client connected:', socket.id, userId);

    userStatus.set(userId, { status: 'online', socketId: socket.id });
    broadcastStatus(userId, 'online');

    socket.on('get_statuses', () => {
        const statuses = {};
        for (const [uid, data] of userStatus) {
            statuses[uid] = data.status;
        }
        socket.emit('all_statuses', statuses);
    });

    socket.on('create_room', ({ mode, isPublic }) => {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();

        const timeoutCallback = async (rId, winner) => {
            io.to(rId).emit('game_over', { winner });
            const room = GameManager.getRoom(rId);
            if (room) await saveMatch(room, winner);

            // Update status back to online for players
            if (room) {
                room.players.forEach(pid => {
                    const uid = room.playerData[pid]?.userId;
                    if (uid) {
                        userStatus.set(uid, { status: 'online', socketId: pid });
                        broadcastStatus(uid, 'online');
                    }
                });
            }
        };

        const room = GameManager.createRoom(roomId, socket.id, mode, isPublic, timeoutCallback);
        room.playerData[socket.id] = { userId };

        userStatus.set(userId, { status: 'waiting', socketId: socket.id });
        broadcastStatus(userId, 'waiting');

        socket.join(roomId);
        socket.emit('room_created', { roomId, room });
    });

    socket.on('join_room', ({ roomId }) => {
        const userId = socket.user.id;
        const result = GameManager.joinRoom(roomId, socket.id, { userId });
        if (result.error) {
            socket.emit('error', result.error);
        } else {
            socket.join(roomId);

            userStatus.set(userId, { status: 'playing', socketId: socket.id });
            broadcastStatus(userId, 'playing');

            // Update host status too
            const hostId = result.room.host;
            const hostUserId = result.room.playerData[hostId]?.userId;
            if (hostUserId) {
                userStatus.set(hostUserId, { status: 'playing', socketId: hostId });
                broadcastStatus(hostUserId, 'playing');
            }

            io.to(roomId).emit('player_joined', { room: result.room });
            if (result.room.players.length === 2) {
                GameManager.startGame(roomId);
                io.to(roomId).emit('game_start', { room: result.room });
            }
        }
    });

    socket.on('search_rooms', ({ query, mode }) => {
        const rooms = GameManager.searchRooms(query || '', mode);
        socket.emit('public_rooms', rooms);
    });

    socket.on('make_move', async ({ roomId, position }) => {
        const result = GameManager.makeMove(roomId, socket.id, position);
        if (result.error) {
            socket.emit('error', result.error);
        } else {
            io.to(roomId).emit('move_made', {
                board: result.board,
                turn: result.turn
            });

            if (result.winner) {
                io.to(roomId).emit('game_over', { winner: result.winner });
                await saveMatch(result.room, result.winner);

                // Reset statuses
                result.room.players.forEach(pid => {
                    const uid = result.room.playerData[pid]?.userId;
                    if (uid) {
                        userStatus.set(uid, { status: 'online', socketId: pid });
                        broadcastStatus(uid, 'online');
                    }
                });
            }
        }
    });

    socket.on('request_rematch', ({ roomId }) => {
        const result = GameManager.requestRematch(roomId, socket.id);
        if (result.error) return;

        if (result.restart) {
            GameManager.startGame(roomId);
            io.to(roomId).emit('game_start', { room: result.room });

            // Set playing status again
            result.room.players.forEach(pid => {
                const uid = result.room.playerData[pid]?.userId;
                if (uid) {
                    userStatus.set(uid, { status: 'playing', socketId: pid });
                    broadcastStatus(uid, 'playing');
                }
            });
        }
    });

    socket.on('leave_room', ({ roomId }) => {
        const result = GameManager.leaveRoom(roomId, socket.id);

        userStatus.set(userId, { status: 'online', socketId: socket.id });
        broadcastStatus(userId, 'online');

        if (result && result.closed) {
            io.to(roomId).emit('room_closed');
        }
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        userStatus.delete(userId);
        broadcastStatus(userId, 'offline');
    });
});

// Serve Static Assets in Production
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server started on port ${PORT}`));
