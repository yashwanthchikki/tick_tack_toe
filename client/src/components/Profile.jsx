import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Chart as ChartJS,
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend
);

export default function Profile({ socket }) {
    const [user, setUser] = useState(null);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [leaders, setLeaders] = useState([]);
    const [activeTab, setActiveTab] = useState('stats'); // stats, leaderboard, buddies, requests
    const [buddies, setBuddies] = useState([]);
    const [pending, setPending] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [statuses, setStatuses] = useState({});
    const [viewUser, setViewUser] = useState(null);

    // Edit Profile
    const [isEditing, setIsEditing] = useState(false);
    const [newUsername, setNewUsername] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem('token');
                const config = { headers: { 'x-auth-token': token } };

                const [meRes, leadersRes, buddiesRes] = await Promise.all([
                    axios.get('/api/auth/me', config),
                    axios.get('/api/stats/leaderboard'),
                    axios.get('/api/buddies', config)
                ]);

                setUser(meRes.data.user);
                setStats(meRes.data.stats);
                setNewUsername(meRes.data.user.username);

                setLeaders(leadersRes.data);
                setBuddies(buddiesRes.data.friends);
                setPending(buddiesRes.data.pending);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Socket for Status Updates
    useEffect(() => {
        if (!socket) return;

        socket.emit('get_statuses');

        const handleAllStatuses = (data) => setStatuses(data);
        const handleStatusUpdate = ({ userId, status }) => {
            setStatuses(prev => ({ ...prev, [userId]: status }));
        };

        socket.on('all_statuses', handleAllStatuses);
        socket.on('status_update', handleStatusUpdate);

        return () => {
            socket.off('all_statuses', handleAllStatuses);
            socket.off('status_update', handleStatusUpdate);
        };
    }, [socket]);

    // Search Users
    useEffect(() => {
        const search = async () => {
            if (!searchQuery) {
                setSearchResults([]);
                return;
            }
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(`/api/buddies/search?q=${searchQuery}`, {
                    headers: { 'x-auth-token': token }
                });
                setSearchResults(res.data);
            } catch (err) {
                console.error(err);
            }
        };
        const timeout = setTimeout(search, 300);
        return () => clearTimeout(timeout);
    }, [searchQuery]);

    const sendRequest = async (recipientId) => {
        try {
            const token = localStorage.getItem('token');
            await axios.post('/api/buddies/request', { recipientId }, {
                headers: { 'x-auth-token': token }
            });
            alert('Request sent!');
            setSearchQuery('');
        } catch (err) {
            alert(err.response?.data?.msg || 'Error');
        }
    };

    const acceptRequest = async (requestId) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put('/api/buddies/accept', { requestId }, {
                headers: { 'x-auth-token': token }
            });
            // Refresh buddies
            const res = await axios.get('/api/buddies', { headers: { 'x-auth-token': token } });
            setBuddies(res.data.friends);
            setPending(res.data.pending);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchUserProfile = async (userId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`/api/buddies/user/${userId}`, {
                headers: { 'x-auth-token': token }
            });
            setViewUser(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleUpdateProfile = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.put('/api/auth/me', { username: newUsername }, {
                headers: { 'x-auth-token': token }
            });
            setUser(res.data);
            setIsEditing(false);
            alert('Profile updated!');
        } catch (err) {
            alert(err.response?.data?.msg || 'Error updating profile');
        }
    };

    if (loading) return <p>Loading...</p>;

    // Helper for safe stat access
    const getStat = (s, mode) => s[mode] || { games: 0, wins: 0, losses: 0 };

    // Render View User Modal/Section
    if (viewUser) {
        const uStats = viewUser.stats;
        const getWinRate = (mode) => {
            const s = getStat(uStats, mode);
            return s.games === 0 ? 0 : (s.wins / s.games) * 100;
        };
        const uData = {
            labels: ['Classic', 'Disappearing', 'Timed'],
            datasets: [{
                label: 'Win Rate (%)',
                data: [getWinRate('classic'), getWinRate('disappearing'), getWinRate('timed')],
                backgroundColor: 'rgba(59, 130, 246, 0.2)',
                borderColor: 'rgba(59, 130, 246, 1)',
                borderWidth: 2,
            }],
        };

        return (
            <div className="flex-col" style={{ width: '100%', maxWidth: '600px', gap: '2rem' }}>
                <button className="btn" onClick={() => setViewUser(null)}>Back to My Profile</button>
                <h2 style={{ fontSize: '2rem', fontWeight: 'bold' }}>{viewUser.user.username}'s Profile</h2>
                <div className="grid-layout">
                    <div className="card text-center"><p className="text-gray">Rating</p><p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent)' }}>{uStats.rating}</p></div>
                    <div className="card text-center"><p className="text-gray">Games</p><p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{uStats.totalGames}</p></div>
                    <div className="card text-center"><p className="text-gray">Wins</p><p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>{uStats.totalWins}</p></div>
                </div>
                <div className="card" style={{ display: 'flex', justifyContent: 'center' }}>
                    <div style={{ width: '100%', maxWidth: '300px' }}><Radar data={uData} options={{ scales: { r: { beginAtZero: true, max: 100, ticks: { display: false }, grid: { color: '#334155' }, angleLines: { color: '#334155' }, pointLabels: { color: '#94a3b8' } } }, plugins: { legend: { display: false } } }} /></div>
                </div>
            </div>
        );
    }

    // Main Profile Render
    const getWinRate = (mode) => {
        const s = getStat(stats, mode);
        return s.games === 0 ? 0 : (s.wins / s.games) * 100;
    };
    const data = {
        labels: ['Classic', 'Disappearing', 'Timed'],
        datasets: [{
            label: 'Win Rate (%)',
            data: [getWinRate('classic'), getWinRate('disappearing'), getWinRate('timed')],
            backgroundColor: 'rgba(59, 130, 246, 0.2)',
            borderColor: 'rgba(59, 130, 246, 1)',
            borderWidth: 2,
        }],
    };

    return (
        <div className="flex-col" style={{ width: '100%', maxWidth: '600px', gap: '2rem' }}>

            {/* Header with Edit */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {isEditing ? (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input className="input" value={newUsername} onChange={e => setNewUsername(e.target.value)} />
                        <button className="btn" style={{ backgroundColor: 'var(--success)' }} onClick={handleUpdateProfile}>Save</button>
                        <button className="btn" style={{ backgroundColor: 'var(--danger)' }} onClick={() => setIsEditing(false)}>Cancel</button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <h2 style={{ fontSize: '2rem', fontWeight: 'bold', margin: 0 }}>{user.username}</h2>
                        <button className="btn" style={{ fontSize: '0.8rem', padding: '0.25rem 0.5rem' }} onClick={() => setIsEditing(true)}>Edit Profile</button>
                    </div>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid #334155', paddingBottom: '1rem' }}>
                {['stats', 'leaderboard', 'buddies', 'requests'].map(tab => (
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
                            paddingBottom: '0.25rem'
                        }}
                    >
                        {tab}
                        {tab === 'requests' && pending.length > 0 && (
                            <span style={{
                                marginLeft: '0.5rem',
                                backgroundColor: 'var(--danger)',
                                color: 'white',
                                borderRadius: '50%',
                                padding: '0.1rem 0.4rem',
                                fontSize: '0.7rem'
                            }}>
                                {pending.length}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Stats Tab */}
            {activeTab === 'stats' && (
                <>
                    <div className="grid-layout">
                        <div className="card text-center"><p className="text-gray">Rating</p><p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent)' }}>{stats.rating}</p></div>
                        <div className="card text-center"><p className="text-gray">Total Games</p><p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.totalGames}</p></div>
                        <div className="card text-center"><p className="text-gray">Total Wins</p><p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>{stats.totalWins}</p></div>
                        <div className="card text-center"><p className="text-gray">Total Losses</p><p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--danger)' }}>{stats.totalLosses}</p></div>
                    </div>
                    <div className="card" style={{ display: 'flex', justifyContent: 'center' }}>
                        <div style={{ width: '100%', maxWidth: '400px' }}>
                            <Radar data={data} options={{ scales: { r: { beginAtZero: true, max: 100, ticks: { display: false }, grid: { color: '#334155' }, angleLines: { color: '#334155' }, pointLabels: { color: '#94a3b8' } } }, plugins: { legend: { display: false } } }} />
                        </div>
                    </div>
                </>
            )}

            {/* Leaderboard Tab */}
            {activeTab === 'leaderboard' && (
                <div className="card flex-col" style={{ gap: '0' }}>
                    <div className="room-item" style={{ background: 'transparent', borderBottom: '1px solid #334155' }}>
                        <span style={{ width: '30px', fontWeight: 'bold' }}>#</span>
                        <span style={{ flex: 1, fontWeight: 'bold' }}>Player</span>
                        <span style={{ width: '80px', textAlign: 'right', fontWeight: 'bold' }}>Rating</span>
                        <span style={{ width: '60px', textAlign: 'right', fontWeight: 'bold' }}>Wins</span>
                    </div>
                    {leaders.map((player, index) => (
                        <div key={index} className="room-item" style={{ background: index % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent', borderRadius: 0 }}>
                            <span style={{ width: '30px', color: index < 3 ? 'var(--accent)' : 'inherit' }}>{index + 1}</span>
                            <span style={{ flex: 1 }}>{player.username}</span>
                            <span style={{ width: '80px', textAlign: 'right', color: 'var(--accent)' }}>{player.rating}</span>
                            <span style={{ width: '60px', textAlign: 'right' }}>{player.wins}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Buddies Tab */}
            {activeTab === 'buddies' && (
                <div className="flex-col" style={{ gap: '2rem' }}>
                    {/* Search */}
                    <div className="flex-col">
                        <input
                            className="input"
                            placeholder="Search users to add..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                        {searchResults.length > 0 && (
                            <div className="card flex-col" style={{ gap: '0.5rem', maxHeight: '200px', overflowY: 'auto' }}>
                                {searchResults.map(u => (
                                    <div key={u.id} className="room-item" style={{ padding: '0.5rem' }}>
                                        <span>{u.username}</span>
                                        <button className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={() => sendRequest(u.id)}>Add</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* My Buddies */}
                    <div className="card">
                        <h3 className="mb-4" style={{ fontSize: '1rem', fontWeight: 'bold' }}>My Buddies</h3>
                        <div className="flex-col">
                            {buddies.map(b => {
                                const status = statuses[b.id] || 'offline';
                                let statusColor = 'gray';
                                if (status === 'online') statusColor = 'var(--success)';
                                if (status === 'playing') statusColor = 'var(--accent)';
                                if (status === 'waiting') statusColor = 'orange';

                                return (
                                    <div key={b.id} className="room-item" onClick={() => fetchUserProfile(b.id)} style={{ cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: statusColor }}></div>
                                            <span>{b.username}</span>
                                        </div>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                            {status === 'online' ? 'Online' : status === 'playing' ? 'In Game' : status === 'waiting' ? 'Waiting' : 'Offline'}
                                        </span>
                                    </div>
                                );
                            })}
                            {buddies.length === 0 && <p className="text-gray">No buddies yet.</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* Requests Tab */}
            {activeTab === 'requests' && (
                <div className="card">
                    <h3 className="mb-4" style={{ fontSize: '1rem', fontWeight: 'bold' }}>Pending Requests</h3>
                    <div className="flex-col">
                        {pending.map(p => (
                            <div key={p.id} className="room-item">
                                <span>{p.username}</span>
                                <button className="btn" style={{ backgroundColor: 'var(--success)', padding: '0.25rem 0.5rem' }} onClick={() => acceptRequest(p.requestId)}>Accept</button>
                            </div>
                        ))}
                        {pending.length === 0 && <p className="text-gray">No pending requests.</p>}
                    </div>
                </div>
            )}
        </div>
    );
}
