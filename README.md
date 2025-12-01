# Tic-Tac-Toe Arena

A multiplayer Tic-Tac-Toe game with Classic, Disappearing-7, and Timed modes.

## Tech Stack
- **Frontend**: React, Vite, Vanilla CSS, Chart.js
- **Backend**: Node.js, Express, Socket.io
- **Database**: 
  - **SQLite**: User Authentication & Credentials
  - **MongoDB**: Match History & User Stats

## Prerequisites
- Node.js installed
- MongoDB connection string (configured in `server/.env`)

## Setup & Run

1. **Install Dependencies**
   Run the following command in the root directory:
   ```bash
   npm install
   npm run install-all
   ```

2. **Start the Application**
   Run the following command in the root directory:
   ```bash
   npm start
   ```
   This will start both the backend server (port 5000) and the frontend client (port 5173).

3. **Access the Game**
   Open your browser and navigate to `http://localhost:5173`.

## Features
- **Sidebar Navigation**: Easy access to all modes.
- **Live (Local) Mode**: Play with a friend on the same device.
- **Online Room Mode**:
  - **Create**: Public/Private rooms, Select Mode (Classic, Disappearing-7, Timed).
  - **Join**: Enter Room ID.
  - **Search**: Find public rooms by ID or Host.
- **Profile**: View your stats and a Radar Chart of your performance.
- **Leaderboard**: See the top players globally.
- **Game Logic**:
  - **Classic**: Standard Tic-Tac-Toe.
  - **Disappearing-7**: 7th mark removes the oldest.
  - **Timed**: 30s per turn.
  - **Rematch**: Both players must agree to replay.
