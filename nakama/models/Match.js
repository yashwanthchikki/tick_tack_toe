const mongoose = require('mongoose');

const MatchSchema = new mongoose.Schema({
    player1Id: { type: String, required: true }, // Changed to String for UUID
    player2Id: { type: String, required: true }, // Changed to String for UUID
    mode: { type: String, enum: ['classic', 'disappearing', 'timed'], required: true },
    result: { type: String, enum: ['p1_win', 'p2_win', 'draw'], required: true },
    moves: [{
        player: String, // 'X' or 'O'
        position: Number, // 0-8
        timestamp: Date
    }],
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Match', MatchSchema);
