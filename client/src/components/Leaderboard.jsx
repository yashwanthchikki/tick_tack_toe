import { useState, useEffect } from 'react';
import axios from 'axios';

export default function Leaderboard() {
    const [leaders, setLeaders] = useState([]);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const res = await axios.get('/api/stats/leaderboard');
                setLeaders(res.data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchLeaderboard();
    }, []);

    return (
        <div className="flex-col" style={{ width: '100%', maxWidth: '600px', gap: '2rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 'bold' }}>World Ranking</h2>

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
        </div>
    );
}
