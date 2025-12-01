import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Lobby({ socket }) {
    const [mode, setMode] = useState('classic');
    const [isPublic, setIsPublic] = useState(true);
    const [roomId, setRoomId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchMode, setSearchMode] = useState('all'); // Filter mode
    const [publicRooms, setPublicRooms] = useState([]);
    const [activeTab, setActiveTab] = useState('create'); // 'create' | 'join' | 'search'
    const navigate = useNavigate();

    useEffect(() => {
        if (!socket) return;

        // Initial load
        socket.emit('search_rooms', { query: '', mode: 'all' });

        socket.on('public_rooms', (rooms) => setPublicRooms(rooms));

        socket.on('room_created', ({ roomId }) => {
            navigate(`/game/${roomId}`);
        });

        return () => {
            socket.off('public_rooms');
            socket.off('room_created');
        }
    }, [socket, navigate]);

    // Debounce Search
    useEffect(() => {
        if (!socket) return;
        const timeoutId = setTimeout(() => {
            socket.emit('search_rooms', { query: searchQuery, mode: searchMode });
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, searchMode, socket]);

    const createRoom = () => {
        if (!socket) return;
        socket.emit('create_room', { mode, isPublic });
    };

    const joinRoom = (id) => {
        if (!socket) return;
        socket.emit('join_room', { roomId: id });
        navigate(`/game/${id}`);
    };

    return (
        <div className="flex-col" style={{ width: '100%', maxWidth: '600px', gap: '2rem' }}>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid #334155', paddingBottom: '1rem', overflowX: 'auto' }}>
                {['create', 'join', 'search'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
                            fontWeight: 'bold',
                            fontSize: '1.1rem',
                            textTransform: 'capitalize',
                            borderBottom: activeTab === tab ? '2px solid var(--accent)' : 'none',
                            paddingBottom: '0.25rem',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {tab} Room
                    </button>
                ))}
            </div>

            {/* Create Room */}
            {activeTab === 'create' && (
                <div className="card">
                    <h3 className="mb-4" style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Create New Room</h3>
                    <div className="flex-col">
                        <label className="text-sm text-gray">Game Mode</label>
                        <select className="input" value={mode} onChange={e => setMode(e.target.value)}>
                            <option value="classic">Classic</option>
                            <option value="disappearing">Disappearing</option>
                            <option value="timed">Timed (30s)</option>
                        </select>

                        <label className="text-sm text-gray">Visibility</label>
                        <div className="flex-row" style={{ gap: '1rem' }}>
                            <button
                                className="btn"
                                style={{ flex: 1, backgroundColor: isPublic ? 'var(--accent)' : '#334155' }}
                                onClick={() => setIsPublic(true)}
                            >
                                Public
                            </button>
                            <button
                                className="btn"
                                style={{ flex: 1, backgroundColor: !isPublic ? 'var(--accent)' : '#334155' }}
                                onClick={() => setIsPublic(false)}
                            >
                                Private
                            </button>
                        </div>

                        <button className="btn w-full" style={{ marginTop: '1rem' }} onClick={createRoom}>Create Room</button>
                    </div>
                </div>
            )}

            {/* Join Room */}
            {activeTab === 'join' && (
                <div className="card">
                    <h3 className="mb-4" style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Join Private Room</h3>
                    <div className="flex-col">
                        <input
                            className="input"
                            placeholder="Enter Room ID"
                            value={roomId}
                            onChange={e => setRoomId(e.target.value)}
                        />
                        <button className="btn w-full" onClick={() => joinRoom(roomId)}>Join Room</button>
                    </div>
                </div>
            )}

            {/* Search Room */}
            {activeTab === 'search' && (
                <div className="flex-col">
                    <div className="flex-col" style={{ gap: '0.5rem' }}>
                        <input
                            className="input"
                            placeholder="Search rooms by ID or Host..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                        <select className="input" value={searchMode} onChange={e => setSearchMode(e.target.value)}>
                            <option value="all">All Modes</option>
                            <option value="classic">Classic</option>
                            <option value="disappearing">Disappearing</option>
                            <option value="timed">Timed</option>
                        </select>
                    </div>

                    <div className="flex-col" style={{ marginTop: '1rem' }}>
                        {publicRooms.map(room => (
                            <div key={room.id} className="room-item">
                                <div>
                                    <p style={{ fontWeight: 'bold', margin: 0 }}>{room.mode}</p>
                                    <p className="text-sm text-gray" style={{ margin: 0 }}>Host: {room.id}</p>
                                </div>
                                <button className="btn" style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }} onClick={() => joinRoom(room.id)}>Join</button>
                            </div>
                        ))}
                        {publicRooms.length === 0 && <p className="text-gray text-center">No rooms found.</p>}
                    </div>
                </div>
            )}
        </div>
    );
}
