const express = require('express');
const Category = require('../models/Category');
const router = express.Router();

// Public: GET all categories
router.get('/', async (req, res) => {
    try {
        let categories = await Category.find();
        if (categories.length === 0) {
            const defaults = ['Thời Trang', 'Công Nghệ & Điện Tử', 'Sắc Đẹp', 'Nhà Cửa & Đời Sống', 'Sách & Văn Phòng Phẩm'];
            await Category.insertMany(defaults.map(name => ({ name })));
            categories = await Category.find();
        }
        res.json(categories);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Public: Create a new category
router.post('/', async (req, res) => {
    try {
        if (!req.body.name) return res.status(400).json({ error: 'Name is required' });
        // Check if exists
        let cat = await Category.findOne({ name: req.body.name });
        if (cat) return res.json(cat);
        cat = await Category.create({ name: req.body.name });
        res.json(cat);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Delete a category
router.delete('/:id', async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) return res.status(404).json({ message: 'Not found' });
        
        // Actually we should check if products are using it, but for demo:
        await category.deleteOne();
        res.json({ message: 'Deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
