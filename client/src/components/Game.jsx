import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function Game({ socket }) {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const [board, setBoard] = useState(Array(9).fill(null));
    const [turn, setTurn] = useState('X');
    const [status, setStatus] = useState('waiting');
    const [winner, setWinner] = useState(null);
    const [mySymbol, setMySymbol] = useState(null);
    const [rematchRequested, setRematchRequested] = useState(false);

    useEffect(() => {
        if (!socket) return;

        socket.on('game_start', ({ room }) => {
            setStatus('playing');
            setBoard(room.board);
            setTurn(room.turn);
            setWinner(null);
            setRematchRequested(false);
            const myIndex = room.players.indexOf(socket.id);
            setMySymbol(myIndex === 0 ? 'X' : 'O');
        });

        socket.on('move_made', ({ board, turn }) => {
            setBoard(board);
            setTurn(turn);
        });

        socket.on('game_over', ({ winner }) => {
            setStatus('finished');
            setWinner(winner);
        });

        socket.on('player_joined', ({ room }) => {
            if (room.players.length === 2) setStatus('playing');
            const myIndex = room.players.indexOf(socket.id);
            if (myIndex !== -1) setMySymbol(myIndex === 0 ? 'X' : 'O');
        });

        socket.on('room_closed', () => {
            alert('Room closed by opponent.');
            navigate('/lobby');
        });

        return () => {
            socket.off('game_start');
            socket.off('move_made');
            socket.off('game_over');
            socket.off('player_joined');
            socket.off('room_closed');
        };
    }, [socket, roomId, navigate]);

    const makeMove = (index) => {
        if (status !== 'playing') return;
        if (board[index]) return;
        if (turn !== mySymbol) return;

        socket.emit('make_move', { roomId, position: index });
    };

    const handleNextMatch = () => {
        setRematchRequested(true);
        socket.emit('request_rematch', { roomId });
    };

    const handleExit = () => {
        socket.emit('leave_room', { roomId });
        navigate('/lobby');
    };

    const copyRoomId = () => {
        navigator.clipboard.writeText(roomId);
        alert('Room ID copied to clipboard!');
    };

    return (
        <div className="flex-col" style={{ alignItems: 'center', gap: '2rem' }}>
            <div style={{ fontSize: '1.25rem', textAlign: 'center' }}>
                {status === 'waiting' && <p>Waiting for opponent...</p>}
                {status === 'playing' && <p>Turn: {turn} {turn === mySymbol ? '(You)' : ''}</p>}
                {status === 'finished' && (
                    <div>
                        <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)', marginBottom: '1rem' }}>
                            {winner === 'draw' ? 'Draw!' : `Winner: ${winner}`}
                        </p>
                        {!rematchRequested ? (
                            <div className="flex-row" style={{ gap: '1rem', justifyContent: 'center' }}>
                                <button className="btn" onClick={handleNextMatch}>Next Match</button>
                                <button className="btn" style={{ backgroundColor: 'var(--danger)' }} onClick={handleExit}>Exit</button>
                            </div>
                        ) : (
                            <p className="text-gray">Waiting for opponent...</p>
                        )}
                    </div>
                )}
            </div>

            <div className="board">
                {board.map((cell, i) => (
                    <button
                        key={i}
                        className={`cell ${cell}`}
                        onClick={() => makeMove(i)}
                        disabled={status !== 'playing' || (cell !== null)}
                    >
                        {cell}
                    </button>
                ))}
            </div>

            {mySymbol && <p className="text-gray">You are: <span style={{ fontWeight: 'bold', color: 'white' }}>{mySymbol}</span></p>}

            <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <p className="text-sm text-gray">Room ID: {roomId}</p>
                <button
                    onClick={copyRoomId}
                    style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid #334155',
                        color: 'white',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0.25rem',
                        cursor: 'pointer',
                        fontSize: '0.8rem'
                    }}
                >
                    Copy
                </button>
            </div>
        </div>
    );
}
