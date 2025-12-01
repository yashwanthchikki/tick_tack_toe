# Tic-Tac-Toe Arena

A multiplayer Tic-Tac-Toe game with Classic, Disappearing-7, and Timed modes. Play locally, challenge friends in private rooms, or join public games with players worldwide.

## Table of Contents
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Setup & Installation](#setup--installation)
- [Configuration](#configuration)
- [API Endpoints](#api-endpoints)
- [WebSocket Events](#websocket-events)
- [Testing Multiplayer](#testing-multiplayer)
- [Deployment](#deployment)
- [Features](#features)

## Tech Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Vanilla CSS** - Styling
- **Chart.js & react-chartjs-2** - Performance analytics visualization
- **Axios** - HTTP client
- **Socket.io-client** - Real-time communication
- **React Router v6** - Navigation

### Backend
- **Node.js 18+** - Runtime
- **Express.js** - Web framework
- **Socket.io** - WebSocket communication
- **Sequelize** - SQLite ORM
- **MongoDB** - NoSQL database
- **JWT (jsonwebtoken)** - Authentication
- **bcryptjs** - Password hashing

### Database
- **SQLite** - User authentication, credentials, and local data
- **MongoDB** - Match history and player statistics

## Architecture

### Project Structure
```
tick_tack_toe/
├── client/                 # React frontend (Vite)
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── nakama/                # Node.js backend (Express + Socket.io)
│   ├── config/            # Database connections
│   ├── game/              # GameManager (room & match logic)
│   ├── middleware/        # Auth middleware
│   ├── models/            # DB models (User, Stats, Match, Buddy)
│   ├── routes/            # API endpoints (auth, buddies, stats)
│   ├── services/          # Business logic (MatchService)
│   ├── .env               # Environment variables
│   ├── database.sqlite    # SQLite database
│   └── index.js           # Main server entry point
├── Dockerfile             # Multi-stage Docker build
├── docker-compose.yml     # Docker orchestration
└── README.md
```

### Design Decisions

#### Multi-Database Approach
- **SQLite** for authentication: Fast, file-based, no external service needed
- **MongoDB** for statistics: Flexible schema for storing match data and player performance

#### Real-time Communication
- **Socket.io** for multiplayer functionality: Enables instant game updates, room joining, and rematch negotiations
- Connection authentication via JWT tokens

#### Game Manager Pattern
- In-memory `GameManager` class handles game rooms and state
- Rooms stored as `Map` for O(1) lookups
- Each room maintains board state, player turns, move history, and timers

#### Security
- JWT-based authentication middleware on protected routes
- Password hashing with bcryptjs
- Socket.io connections validated via JWT

## Prerequisites

- **Node.js** 18.x or higher
- **MongoDB** connection string (Atlas or local instance)
- **npm** or **yarn**
- **Docker** & **Docker Compose** (for containerized deployment)

## Setup & Installation

### Local Development

1. **Clone and Install Dependencies**
   ```bash
   cd tick_tack_toe
   
   # Install backend dependencies
   cd nakama
   npm install
   
   # Install frontend dependencies (in new terminal)
   cd client
   npm install
   ```

2. **Configure Environment Variables**
   
   Create/update `nakama/.env`:
   ```env
   MONGO_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/dbname?retryWrites=true&w=majority
   PORT=5000
   JWT_SECRET=your-super-secret-key
   ```

3. **Start Backend Server**
   ```bash
   cd nakama
   npm run dev      # Development mode with nodemon
   # OR
   npm start        # Production mode
   ```
   Server will run on `http://localhost:5000`

4. **Start Frontend Client** (in a new terminal)
   ```bash
   cd client
   npm run dev      # Vite dev server
   ```
   Client will run on `http://localhost:5173`

5. **Access the Application**
   Open browser to `http://localhost:5173`

## Configuration

### Environment Variables (`nakama/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGO_URI` | MongoDB connection string | Required |
| `PORT` | Server port | `5000` |
| `JWT_SECRET` | Secret key for JWT signing | `supersecretkey` |

### Socket.io Configuration
- CORS enabled for frontend communication
- Supports cross-origin requests from Vite dev server

### SQLite Configuration
- Auto-creates `database.sqlite` on first run
- Sequelize ORM handles schema synchronization
- Located in `nakama/database.sqlite`

## API Endpoints

### Authentication Routes (`/auth`)

#### **POST** `/register`
Register a new user account.

**Request:**
```json
{
  "username": "player1",
  "password": "securepass123",
  "email": "player1@example.com"  // Optional
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "username": "player1",
    "email": "player1@example.com"
  }
}
```

#### **POST** `/login`
Login with existing credentials.

**Request:**
```json
{
  "username": "player1",
  "password": "securepass123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "username": "player1"
  }
}
```

#### **GET** `/me`
Get current user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "id": 1,
  "username": "player1",
  "email": "player1@example.com"
}
```

#### **PUT** `/me`
Update user profile (requires authentication).

**Request:**
```json
{
  "email": "newemail@example.com"
}
```

---

### Buddies Routes (`/buddies`)

#### **GET** `/search?username=searchTerm`
Search for players by username (requires authentication).

**Response:**
```json
[
  {
    "id": 2,
    "username": "opponent1",
    "email": "opponent1@example.com"
  }
]
```

#### **GET** `/user/:id`
Get specific user profile by ID (requires authentication).

**Response:**
```json
{
  "id": 2,
  "username": "opponent1",
  "email": "opponent1@example.com"
}
```

#### **GET** `/`
Get current user's buddy list (requires authentication).

**Response:**
```json
[
  {
    "id": 2,
    "username": "buddy1",
    "status": "accepted"
  },
  {
    "id": 3,
    "username": "buddy2",
    "status": "accepted"
  }
]
```

#### **POST** `/request`
Send buddy request to another player (requires authentication).

**Request:**
```json
{
  "buddyId": 2
}
```

**Response:**
```json
{
  "msg": "Buddy request sent",
  "friendshipId": 1
}
```

#### **PUT** `/accept`
Accept an incoming buddy request (requires authentication).

**Request:**
```json
{
  "friendshipId": 1
}
```

**Response:**
```json
{
  "msg": "Buddy request accepted"
}
```

---

### Statistics Routes (`/stats`)

#### **GET** `/me`
Get current user's game statistics (requires authentication).

**Response:**
```json
{
  "userId": 1,
  "wins": 15,
  "losses": 8,
  "draws": 3,
  "totalGames": 26,
  "winRate": 57.69,
  "currentStreak": 3,
  "bestWinStreak": 7
}
```

#### **GET** `/leaderboard?limit=10`
Get global leaderboard (public, no authentication required).

**Response:**
```json
[
  {
    "rank": 1,
    "username": "champion",
    "wins": 156,
    "winRate": 78.5
  },
  {
    "rank": 2,
    "username": "player1",
    "wins": 145,
    "winRate": 75.2
  }
]
```

---

## WebSocket Events

### Real-time Game Communication

All WebSocket events are handled through Socket.io connections. Clients must provide JWT token on connection.

#### **Client → Server Events**

| Event | Parameters | Description |
|-------|-----------|-------------|
| `get_statuses` | None | Request online status of all players |
| `create_room` | `{ mode, isPublic }` | Create new game room |
| `join_room` | `{ roomId }` | Join existing room |
| `search_rooms` | `{ query, mode }` | Search public rooms (query by ID/Host, filter by mode) |
| `make_move` | `{ roomId, position }` | Make a game move (0-8 board positions) |
| `request_rematch` | `{ roomId }` | Request rematch with opponent |
| `leave_room` | `{ roomId }` | Leave game room |

#### **Server → Client Events**

| Event | Data | Description |
|-------|------|-------------|
| `all_statuses` | Array of user statuses | Current online players |
| `room_created` | `{ roomId, room }` | Room successfully created |
| `public_rooms` | Array of rooms | Search results |
| `status_update` | `{ userId, status }` | Player status changed |
| `error` | `{ message }` | Error occurred |

### Example WebSocket Usage

**Create a room:**
```javascript
socket.emit('create_room', {
  mode: 'classic',      // or 'disappearing', 'timed'
  isPublic: true
});

socket.on('room_created', ({ roomId, room }) => {
  console.log(`Room ${roomId} created`);
});
```

**Join a room:**
```javascript
socket.emit('join_room', { roomId: 'room-123' });
```

**Make a move:**
```javascript
socket.emit('make_move', {
  roomId: 'room-123',
  position: 4  // Center board position
});
```

---

## Testing Multiplayer

### Prerequisites
- Both backend and frontend running
- User accounts created

### Test Scenarios

#### **Scenario 1: Local Testing (Single Machine)**
1. Open two browser tabs/windows
2. Login with different users in each tab
3. Create a room from Tab 1
4. Join room ID from Tab 2
5. Alternate moves and verify real-time updates

#### **Scenario 2: Network Testing (Multiple Machines)**
1. Deploy backend to accessible server (e.g., EC2, Heroku)
2. Update frontend API URL to server address
3. Have players on different machines join same room
4. Verify move synchronization and game state

#### **Scenario 3: Game Modes**

**Classic Mode:**
- Play standard Tic-Tac-Toe
- Verify win/loss/draw detection
- Check stats update after game ends

**Disappearing-7 Mode:**
- Make 7+ moves
- Verify oldest mark disappears
- Confirm valid board state

**Timed Mode:**
- Each player gets 30 seconds per turn
- Verify timeout penalty/auto-skip
- Test turn timer reset on move

#### **Scenario 4: Rematch**
1. Complete a game
2. Request rematch from both players
3. Verify new room created with same players
4. Verify stats not double-counted

#### **Scenario 5: Disconnect Handling**
1. Create room and join
2. Disconnect one player (close tab/network)
3. Verify other player notified
4. Verify room cleanup after timeout

### Debugging WebSocket Issues
```javascript
// Enable Socket.io debug logging (client-side)
const socket = io('http://localhost:5000', {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5
});

socket.on('connect', () => console.log('Connected'));
socket.on('disconnect', () => console.log('Disconnected'));
socket.on('error', (error) => console.error('Socket error:', error));
```

---

## Deployment

### Docker Deployment

#### **Build Docker Image**
```bash
docker build -t tic-tac-toe:latest .
```

#### **Run with Docker Compose**
```bash
docker-compose up -d
```

**docker-compose.yml** configuration:
- Frontend: Port 80 (nginx)
- Backend: Port 5000 (Node.js)
- MongoDB: Atlas connection (no local MongoDB needed)

#### **Multi-stage Dockerfile**
1. **Stage 1**: Build React frontend with Vite
   - Installs dependencies
   - Builds optimized bundle
2. **Stage 2**: Setup Node.js backend
   - Installs build tools for sqlite3
   - Copies built frontend to serve
   - Configures port 5000

#### **Production Environment Variables**
Set in Docker container or `.env`:
```env
MONGO_URI=<production-mongodb-atlas-uri>
JWT_SECRET=<strong-random-secret>
PORT=5000
NODE_ENV=production
```

#### **Health Checks**
Add health endpoint monitoring:
```bash
curl http://localhost:5000/health
```

### Deployment Checklist
- [ ] MongoDB Atlas cluster configured
- [ ] Environment variables set in production
- [ ] SSL/TLS certificate for HTTPS
- [ ] Socket.io CORS configured for frontend domain
- [ ] Database backups scheduled
- [ ] Error logging enabled (e.g., Sentry)
- [ ] Performance monitoring active

---

## Features

### Game Modes
- **Classic**: Standard Tic-Tac-Toe with 3x3 grid
- **Disappearing-7**: After 7 marks, oldest mark disappears
- **Timed**: 30 seconds per turn with automatic skip on timeout

### Online Features
- **Public/Private Rooms**: Create private rooms or join public games
- **Room Search**: Find rooms by ID, Host username, or game mode
- **Real-time Updates**: Instant board sync across players
- **Rematch System**: Both players must agree to replay

### User Features
- **User Accounts**: Secure registration and login
- **Profile Management**: Update email and profile info
- **Buddy System**: Send/receive friend requests
- **Statistics Tracking**: Win rate, streaks, total games
- **Leaderboard**: Global rankings based on wins

### UI Features
- **Responsive Design**: Works on desktop and tablet
- **Sidebar Navigation**: Quick access to all game modes
- **Performance Charts**: Radar chart visualization of stats
- **Live Mode**: Play locally on same device

---

## Troubleshooting

### Common Issues

**Port Already in Use**
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

**MongoDB Connection Failed**
- Verify connection string in `.env`
- Check network access in MongoDB Atlas
- Ensure IP whitelist includes server IP

**Socket.io Connection Issues**
- Verify CORS settings in `nakama/index.js`
- Check frontend Socket.io URL matches backend address
- Enable Socket.io debug logging

**SQLite "database is locked"**
- Close other connections to database
- Restart backend server
