const mongoose = require('mongoose');

const StatsSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    classic: {
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
        games: { type: Number, default: 0 },
    },
    disappearing: {
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
        games: { type: Number, default: 0 },
    },
    timed: {
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
        games: { type: Number, default: 0 },
    },
    totalGames: { type: Number, default: 0 },
    totalWins: { type: Number, default: 0 },
    totalLosses: { type: Number, default: 0 },
    rating: { type: Number, default: 0 }, // Default rating 0
});

module.exports = mongoose.model('Stats', StatsSchema);
