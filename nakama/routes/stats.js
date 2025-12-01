const express = require('express');
const router = express.Router();
const Stats = require('../models/Stats');
const User = require('../models/UserSql');
const auth = require('../middleware/auth');

// @route   GET api/stats/me
// @desc    Get current user stats
// @access  Private
router.get('/me', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const stats = await Stats.findOne({ userId });
        res.json(stats);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   GET api/stats/leaderboard
// @desc    Get top 10 players
// @access  Public
router.get('/leaderboard', async (req, res) => {
    try {
        const stats = await Stats.find().sort({ rating: -1 }).limit(10);
        const leaderboard = [];
        for (const stat of stats) {
            const user = await User.findByPk(stat.userId);
            if (user) {
                leaderboard.push({
                    username: user.username,
                    rating: stat.rating,
                    wins: stat.totalWins
                });
            }
        }
        res.json(leaderboard);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;
