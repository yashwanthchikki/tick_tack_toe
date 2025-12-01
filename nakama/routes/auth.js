const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const User = require('../models/UserSql');
const Stats = require('../models/Stats');
const auth = require('../middleware/auth');

// Register
router.post('/register', async (req, res) => {
    const { username, password, email } = req.body; // Email is optional
    try {
        let user = await User.findOne({ where: { username } });
        if (user) return res.status(400).json({ msg: 'Username already exists' });

        if (email) {
            user = await User.findOne({ where: { email } });
            if (user) return res.status(400).json({ msg: 'Email already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = await User.create({
            username,
            email: email || null,
            password: hashedPassword
        });

        // Initialize stats in MongoDB using the SQLite UUID
        const stats = new Stats({ userId: user.id });
        await stats.save();

        const payload = { user: { id: user.id, username: user.username } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
            if (err) throw err;
            res.json({ token });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Login
router.post('/login', async (req, res) => {
    const { login, password } = req.body; // 'login' can be username or email
    try {
        const user = await User.findOne({
            where: {
                [Op.or]: [
                    { username: login },
                    { email: login }
                ]
            }
        });

        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        const payload = { user: { id: user.id, username: user.username } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
            if (err) throw err;
            res.json({ token, user: { id: user.id, username: user.username } });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Get User
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id, {
            attributes: { exclude: ['password'] }
        });

        // Fetch stats from MongoDB
        const stats = await Stats.findOne({ userId: req.user.id });

        res.json({ user, stats });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Update Profile (Username)
router.put('/me', auth, async (req, res) => {
    const { username } = req.body;
    try {
        // Check if username exists
        let user = await User.findOne({ where: { username } });
        if (user && user.id !== req.user.id) {
            return res.status(400).json({ msg: 'Username already taken' });
        }

        user = await User.findByPk(req.user.id);
        user.username = username;
        await user.save();

        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
