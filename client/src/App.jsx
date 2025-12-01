import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import io from 'socket.io-client';
import axios from 'axios';
import Auth from './components/Auth';
import Lobby from './components/Lobby';
import Game from './components/Game';
import LocalGame from './components/LocalGame';
import Profile from './components/Profile';
import Sidebar from './components/Sidebar';

function App() {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [socket, setSocket] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }

        // Establish Socket Connection immediately
        const newSocket = io({
            auth: { token },
            transports: ['websocket'], // Enforce websocket to avoid polling issues
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 1000,
        });

        // Connection Event Handlers
        newSocket.on('connect', () => {
            console.log('Socket connected:', newSocket.id);
            setLoading(false);
        });

        newSocket.on('disconnect', (reason) => {
            console.log('Socket disconnected:', reason);
            if (reason === 'io server disconnect') {
                newSocket.connect();
            }
        });

        newSocket.on('connect_error', (err) => {
            console.error('Socket connection error:', err.message);
            setLoading(false);
            // If authentication fails, clear token and logout
            if (err.message === "Authentication error") {
                localStorage.removeItem('token');
                setToken(null);
            }
        });

        setSocket(newSocket);

        return () => {
            console.log('Cleaning up socket...');
            newSocket.close();
        };
    }, [token]);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    if (loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

    return (
        <Router>
            <div style={{ display: 'flex', minHeight: '100vh' }}>
                {token && <Sidebar isOpen={isSidebarOpen} toggle={toggleSidebar} />}

                <div style={{
                    flex: 1,
                    marginLeft: (token && isSidebarOpen) ? '250px' : '0',
                    transition: 'margin-left 0.3s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '2rem'
                }}>
                    {token && (
                        <button
                            onClick={toggleSidebar}
                            style={{
                                position: 'fixed',
                                top: '1rem',
                                left: '1rem',
                                zIndex: 101,
                                background: 'var(--bg-secondary)',
                                border: '1px solid #334155',
                                color: 'white',
                                padding: '0.5rem',
                                borderRadius: '0.5rem',
                                display: isSidebarOpen ? 'none' : 'block'
                            }}
                        >
                            ☰
                        </button>
                    )}

                    <h1 className="title">Tic-Tac-Toe</h1>

                    <Routes>
                        <Route path="/" element={!token ? <Auth setToken={setToken} /> : <Navigate to="/profile" />} />
                        <Route path="/lobby" element={token ? <Lobby socket={socket} /> : <Navigate to="/" />} />
                        <Route path="/game/:roomId" element={token ? <Game socket={socket} /> : <Navigate to="/" />} />
                        <Route path="/local" element={token ? <LocalGame /> : <Navigate to="/" />} />
                        <Route path="/profile" element={token ? <Profile socket={socket} /> : <Navigate to="/" />} />
                    </Routes>
                </div>
            </div>
        </Router>
    )
}

export default App
