const Match = require('../models/Match');
const Stats = require('../models/Stats');

const saveMatch = async (room, winner) => {
    try {
        const p1Socket = room.players[0];
        const p2Socket = room.players[1];
        const p1Id = room.playerData[p1Socket]?.userId;
        const p2Id = room.playerData[p2Socket]?.userId;

        if (p1Id && p2Id) {
            const matchResult = winner === 'X' ? 'p1_win' : winner === 'O' ? 'p2_win' : 'draw';

            const match = new Match({
                player1Id: p1Id,
                player2Id: p2Id,
                mode: room.mode,
                result: matchResult
            });
            await match.save();

            const updateStats = async (userId, isWin, isDraw, mode) => {
                const stats = await Stats.findOne({ userId });
                if (stats) {
                    stats.totalGames += 1;
                    stats[mode].games += 1;
                    if (isWin) {
                        stats.totalWins += 1;
                        stats[mode].wins += 1;
                    } else if (!isDraw) {
                        stats.totalLosses += 1;
                        stats[mode].losses += 1;
                    }

                    // Calculate Rating as Win Ratio (%)
                    if (stats.totalGames > 0) {
                        stats.rating = parseFloat(((stats.totalWins / stats.totalGames) * 100).toFixed(2));
                    } else {
                        stats.rating = 0;
                    }

                    await stats.save();
                }
            };

            if (matchResult === 'p1_win') {
                await updateStats(p1Id, true, false, room.mode);
                await updateStats(p2Id, false, false, room.mode);
            } else if (matchResult === 'p2_win') {
                await updateStats(p1Id, false, false, room.mode);
                await updateStats(p2Id, true, false, room.mode);
            } else {
                await updateStats(p1Id, false, true, room.mode);
                await updateStats(p2Id, false, true, room.mode);
            }
        }
    } catch (err) {
        console.error("Error saving match:", err);
    }
};

module.exports = { saveMatch };
