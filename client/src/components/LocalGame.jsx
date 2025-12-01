import { useState, useEffect } from 'react';

export default function LocalGame() {
    const [board, setBoard] = useState(Array(9).fill(null));
    const [turn, setTurn] = useState('X');
    const [winner, setWinner] = useState(null);
    const [mode, setMode] = useState('classic'); // classic, disappearing, timed
    const [moves, setMoves] = useState([]); // For disappearing
    const [gameActive, setGameActive] = useState(false);
    const [timeLeft, setTimeLeft] = useState(30);

    // Player Names
    const [p1Name, setP1Name] = useState('Player 1');
    const [p2Name, setP2Name] = useState('Player 2');

    // Timer Effect
    useEffect(() => {
        let timer;
        if (gameActive && mode === 'timed' && !winner) {
            timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        setWinner(turn === 'X' ? 'O' : 'X'); // Timeout loss
                        setGameActive(false);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [gameActive, mode, turn, winner]);

    const checkWin = (currentBoard) => {
        const lines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];
        for (let i = 0; i < lines.length; i++) {
            const [a, b, c] = lines[i];
            if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
                return currentBoard[a];
            }
        }
        return null;
    };

    const handleClick = (i) => {
        if (!gameActive || board[i] || winner) return;

        let newBoard = [...board];
        let newMoves = [...moves];

        // Disappearing Logic
        if (mode === 'disappearing') {
            if (newMoves.length >= 6) {
                const oldestMove = newMoves.shift();
                newBoard[oldestMove.position] = null;
            }
            newMoves.push({ player: turn, position: i });
        }

        newBoard[i] = turn;
        setBoard(newBoard);
        setMoves(newMoves);

        const win = checkWin(newBoard);
        if (win) {
            setWinner(win);
            setGameActive(false);
        } else if (mode !== 'disappearing' && newBoard.every(cell => cell !== null)) {
            setWinner('draw');
            setGameActive(false);
        } else {
            setTurn(turn === 'X' ? 'O' : 'X');
            if (mode === 'timed') setTimeLeft(30); // Reset timer
        }
    };

    const startGame = () => {
        if (!p1Name.trim() || !p2Name.trim()) {
            alert("Please enter names for both players");
            return;
        }
        setBoard(Array(9).fill(null));
        setTurn('X');
        setWinner(null);
        setMoves([]);
        setGameActive(true);
        setTimeLeft(30);
    };

    const reset = () => {
        setGameActive(false);
        setBoard(Array(9).fill(null));
        setWinner(null);
    };

    const getWinnerName = (w) => {
        if (w === 'draw') return 'Draw!';
        return w === 'X' ? p1Name : p2Name;
    };

    return (
        <div className="flex-col" style={{ alignItems: 'center', gap: '2rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 'bold' }}>Local Game</h2>

            {!gameActive && !winner ? (
                <div className="card flex-col" style={{ alignItems: 'center', gap: '1rem' }}>
                    <div className="flex-col" style={{ width: '100%' }}>
                        <label className="text-sm text-gray">Player 1 (X)</label>
                        <input className="input" value={p1Name} onChange={e => setP1Name(e.target.value)} />
                    </div>
                    <div className="flex-col" style={{ width: '100%' }}>
                        <label className="text-sm text-gray">Player 2 (O)</label>
                        <input className="input" value={p2Name} onChange={e => setP2Name(e.target.value)} />
                    </div>

                    <div className="flex-col" style={{ width: '100%' }}>
                        <label className="text-sm text-gray">Select Mode</label>
                        <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
                            <option value="classic">Classic</option>
                            <option value="disappearing">Disappearing</option>
                            <option value="timed">Timed (30s)</option>
                        </select>
                    </div>

                    <button className="btn w-full" onClick={startGame}>Start Game</button>
                </div>
            ) : (
                <>
                    <div style={{ fontSize: '1.25rem', textAlign: 'center' }}>
                        {!winner && (
                            <>
                                <p>Turn: <span style={{ fontWeight: 'bold', color: turn === 'X' ? 'var(--accent)' : 'var(--danger)' }}>
                                    {turn === 'X' ? p1Name : p2Name} ({turn})
                                </span></p>
                                {mode === 'timed' && <p style={{ color: timeLeft < 10 ? 'var(--danger)' : 'white' }}>Time: {timeLeft}s</p>}
                            </>
                        )}
                        {winner && <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>
                            {winner === 'draw' ? 'Draw!' : `Winner: ${getWinnerName(winner)}`}
                        </p>}
                    </div>

                    <div className="board">
                        {board.map((cell, i) => (
                            <button
                                key={i}
                                className={`cell ${cell}`}
                                onClick={() => handleClick(i)}
                                disabled={!!winner || (cell !== null)}
                            >
                                {cell}
                            </button>
                        ))}
                    </div>

                    <button className="btn" onClick={reset}>End / Restart</button>
                </>
            )}
        </div>
    );
}
