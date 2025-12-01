const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const User = require('../models/UserSql');
const Buddy = require('../models/BuddySql');
const Stats = require('../models/Stats');
const auth = require('../middleware/auth');

// Search Users
router.get('/search', auth, async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) return res.json([]);

        const users = await User.findAll({
            where: {
                username: { [Op.like]: `%${q}%` },
                id: { [Op.ne]: req.user.id } // Exclude self
            },
            attributes: ['id', 'username'],
            limit: 100 // Limit to 100 results
        });
        res.json(users);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Get User Profile (Public)
router.get('/user/:id', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id, { attributes: ['id', 'username'] });
        if (!user) return res.status(404).json({ msg: 'User not found' });

        const stats = await Stats.findOne({ userId: req.params.id });
        res.json({ user, stats });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Get Buddies
router.get('/', auth, async (req, res) => {
    try {
        const buddies = await Buddy.findAll({
            where: {
                [Op.or]: [
                    { requesterId: req.user.id },
                    { recipientId: req.user.id }
                ],
                status: 'accepted'
            }
        });

        const friendIds = buddies.map(b => b.requesterId === req.user.id ? b.recipientId : b.requesterId);

        const friends = await User.findAll({
            where: { id: friendIds },
            attributes: ['id', 'username']
        });

        // Pending Requests (Received)
        const pending = await Buddy.findAll({
            where: { recipientId: req.user.id, status: 'pending' }
        });

        const pendingUsers = [];
        for (const p of pending) {
            const u = await User.findByPk(p.requesterId, { attributes: ['id', 'username'] });
            if (u) pendingUsers.push({ ...u.toJSON(), requestId: p.id });
        }

        res.json({ friends, pending: pendingUsers });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Send Request
router.post('/request', auth, async (req, res) => {
    try {
        const { recipientId } = req.body;
        if (recipientId === req.user.id) return res.status(400).json({ msg: 'Cannot add self' });

        const existing = await Buddy.findOne({
            where: {
                [Op.or]: [
                    { requesterId: req.user.id, recipientId },
                    { requesterId: recipientId, recipientId: req.user.id }
                ]
            }
        });

        if (existing) {
            if (existing.status === 'accepted') return res.status(400).json({ msg: 'Already buddies' });
            return res.status(400).json({ msg: 'Request already pending' });
        }

        await Buddy.create({
            requesterId: req.user.id,
            recipientId
        });

        res.json({ msg: 'Request sent' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Accept Request
router.put('/accept', auth, async (req, res) => {
    try {
        const { requestId } = req.body;
        const request = await Buddy.findByPk(requestId);

        if (!request) return res.status(404).json({ msg: 'Request not found' });
        if (request.recipientId !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

        request.status = 'accepted';
        await request.save();

        res.json({ msg: 'Accepted' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
