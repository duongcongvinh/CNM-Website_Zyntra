const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();

router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, sellerType } = req.body;
        const hashed = await bcrypt.hash(password, 10);
        const user = new User({ name, email, password: hashed, role, sellerType });
        await user.save();
        res.status(201).json({ message: 'User created. Wait for admin approval if seller.' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });
        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(400).json({ message: 'Invalid credentials' });
        
        if (user.isLocked) {
            if (user.lockedUntil && new Date() > user.lockedUntil) {
                // Hết hạn khóa -> tự động mở khóa
                user.isLocked = false;
                user.lockedUntil = null;
                await user.save();
            } else {
                let msg = 'Tài khoản của bạn đã bị khóa bởi Admin';
                if (user.lockedUntil) {
                    msg += ` đến ngày ${user.lockedUntil.toLocaleDateString('vi-VN')}`;
                } else {
                    msg += ' vĩnh viễn';
                }
                return res.status(403).json({ message: msg });
            }
        }
        if (user.role === 'seller' && !user.isApproved) return res.status(403).json({ message: 'Account not approved by admin' });
        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, sellerType: user.sellerType } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;