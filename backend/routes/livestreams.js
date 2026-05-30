const express = require('express');
const Livestream = require('../models/Livestream');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const router = express.Router();

// Get livestreams (default: active only, ?all=true for all)
router.get('/', async (req, res) => {
    const filter = req.query.all === 'true' ? {} : { isActive: true };
    const streams = await Livestream.find(filter).populate('seller', 'name').populate('products');
    res.json(streams);
});

// Seller create livestream
router.post('/', auth, roleCheck('seller'), async (req, res) => {
    try {
        const { title, description, products } = req.body;
        
        // Check if seller already has an active livestream
        const activeStream = await Livestream.findOne({ seller: req.user._id, isActive: true });
        if (activeStream) {
            return res.status(400).json({ error: 'Bạn đã có một phiên livestream đang diễn ra. Vui lòng kết thúc phiên cũ trước khi tạo mới.' });
        }

        const stream = new Livestream({ title, description, seller: req.user._id, products });
        await stream.save();
        res.status(201).json(stream);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// End livestream (seller)
router.patch('/:id/end', auth, roleCheck('seller'), async (req, res) => {
    const stream = await Livestream.findOne({ _id: req.params.id, seller: req.user._id });
    if (!stream) return res.status(404).json({ message: 'Not found' });
    stream.isActive = false;
    stream.endTime = Date.now();
    await stream.save();
    res.json(stream);
});

// Get single stream with products
router.get('/:id', async (req, res) => {
    const stream = await Livestream.findById(req.params.id).populate('seller').populate('products');
    res.json(stream);
});

// Increment views (public/anonymous join)
router.patch('/:id/view', async (req, res) => {
    try {
        const stream = await Livestream.findByIdAndUpdate(
            req.params.id, 
            { $inc: { views: 1 } }, 
            { returnDocument: 'after' }
        );
        if (!stream) return res.status(404).json({ message: 'Stream not found' });
        res.json({ views: stream.views });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;