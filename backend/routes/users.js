const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const router = express.Router();

router.get('/', auth, roleCheck('admin'), async (req, res) => {
    const users = await User.find().select('-password');
    res.json(users);
});

router.put('/:id/approve', auth, roleCheck('admin'), async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isApproved = true;
    await user.save();
    res.json({ message: 'User approved' });
});

router.delete('/:id', auth, roleCheck('admin'), async (req, res) => {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
});

router.put('/:id/lock', auth, roleCheck('admin'), async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isLocked = true;
    await user.save();
    res.json({ message: 'User locked' });
});

router.put('/:id/unlock', auth, roleCheck('admin'), async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isLocked = false;
    await user.save();
    res.json({ message: 'User unlocked' });
});

module.exports = router;