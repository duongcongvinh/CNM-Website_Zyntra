const express = require('express');
const Product = require('../models/Product');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const router = express.Router();

// Public: get approved products
router.get('/', async (req, res) => {
    const { keyword, category, minPrice, maxPrice, minRating } = req.query;
    
    // Auto-unlock check for all locked products that have expired
    await Product.updateMany(
        { isLocked: true, lockedUntil: { $lt: new Date(), $ne: null } },
        { $set: { isLocked: false, lockedUntil: null } }
    );
    
    let filter = { status: 'approved', isLocked: { $ne: true } };
    
    if (keyword) filter.name = { $regex: keyword, $options: 'i' };
    if (category) filter.category = category;
    
    if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = Number(minPrice);
        if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    
    if (minRating) {
        filter.rating = { $gte: Number(minRating) };
    }
    
    const products = await Product.find(filter)
        .sort({ _id: -1 })
        .populate('seller', 'name sellerType')
        .populate('category');
    res.json(products);
});

// Admin/Seller: get all products without approval filter
router.get('/manage', auth, async (req, res) => {
    let filter = {};
    if (req.user.role === 'seller') {
        filter.seller = req.user._id;
    } else if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden' });
    }
    
    // Optionally filter by status (for Admin looking for 'pending')
    if (req.query.status) {
        filter.status = req.query.status;
    }
    
    const products = await Product.find(filter).sort({ _id: -1 }).populate('seller', 'name sellerType').populate('category');
    res.json(products);
});

// GET specific product by ID
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id).populate('seller', 'name sellerType').populate('category');
        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Seller create product
router.post('/', auth, roleCheck('seller'), async (req, res) => {
    try {
        const { name, description, price, category, images, stock, discountPercentage } = req.body;
        const product = new Product({ name, description, price, category, images, stock, discountPercentage, seller: req.user._id });
        await product.save();
        res.status(201).json(product);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Seller update own product
router.put('/:id', auth, roleCheck('seller'), async (req, res) => {
    try {
        const product = await Product.findOne({ _id: req.params.id, seller: req.user._id });
        if (!product) return res.status(404).json({ message: 'Not found or not yours' });
        Object.assign(product, req.body);
        product.status = 'pending'; // Reset to pending for re-approval
        product.rejectionReason = ''; // Clear old reason
        await product.save();
        res.json(product);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Delete product (seller or admin)
router.delete('/:id', auth, async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });
    if (req.user.role !== 'admin' && product.seller.toString() !== req.user._id.toString())
        return res.status(403).json({ message: 'Forbidden' });
    await product.deleteOne();
    res.json({ message: 'Deleted' });
});

// Admin approve product
router.patch('/:id/approve', auth, roleCheck('admin'), async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Not found' });
        product.status = 'approved';
        product.rejectionReason = ''; // Clear reason when approved
        await product.save();
        res.json(product);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Admin reject product
router.patch('/:id/reject', auth, roleCheck('admin'), async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Not found' });
        
        const { reason } = req.body;
        product.status = 'rejected';
        product.rejectionReason = reason || 'Không có lý do cụ thể';
        
        await product.save();
        res.json(product);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Admin lock product
router.patch('/:id/lock', auth, roleCheck('admin'), async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Not found' });
        
        const { duration } = req.body;
        
        if (product.isLocked && !duration) {
            // Unlock
            product.isLocked = false;
            product.lockedUntil = null;
        } else {
            // Lock
            product.isLocked = true;
            if (duration === 'permanent') {
                product.lockedUntil = null;
            } else if (typeof duration === 'number') {
                const unlockDate = new Date();
                unlockDate.setDate(unlockDate.getDate() + duration);
                product.lockedUntil = unlockDate;
            } else {
                product.lockedUntil = null;
            }
        }
        
        await product.save();
        
        let message = product.isLocked ? 'Đã khóa sản phẩm' : 'Đã mở khóa sản phẩm';
        if (product.isLocked && product.lockedUntil) {
            message += ` đến ${product.lockedUntil.toLocaleDateString('vi-VN')}`;
        }
        res.json({ message, product });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;