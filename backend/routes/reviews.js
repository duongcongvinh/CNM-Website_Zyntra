const express = require('express');
const Review = require('../models/Review');
const Product = require('../models/Product');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

// Get reviews for a product
router.get('/:productId', async (req, res) => {
    try {
        const reviews = await Review.find({ product: req.params.productId })
            .populate('user', 'name')
            .sort('-createdAt');
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get consolidated reviews for a seller
router.get('/seller/my-reviews', auth, async (req, res) => {
    try {
        // Find all products by this seller
        const products = await Product.find({ seller: req.user._id }).select('_id');
        const productIds = products.map(p => p._id);
        
        // Find all reviews for these products
        const reviews = await Review.find({ product: { $in: productIds } })
            .populate('user', 'name')
            .populate('product', 'name images')
            .sort('-createdAt');
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Post a review
router.post('/', auth, async (req, res) => {
    try {
        const { product: productId, rating, comment } = req.body;
        
        // Ensure product exists
        const product = await Product.findById(productId);
        if (!product) return res.status(404).json({ message: 'Product not found' });

        // Optional: Check if user actually bought the item via Order model. 
        // For development, we'll allow any authenticated user to review.
        
        const review = new Review({
            product: productId,
            user: req.user._id,
            rating,
            comment
        });
        await review.save();

        // Update product average rating
        const allReviews = await Review.find({ product: productId });
        const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
        product.rating = parseFloat(avg.toFixed(1));
        await product.save();

        // return the populated review
        await review.populate('user', 'name');
        res.status(201).json(review);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Admin: Get all reviews
router.get('/', auth, roleCheck('admin'), async (req, res) => {
    try {
        const reviews = await Review.find()
            .populate('user', 'name')
            .populate('product', 'name images')
            .sort('-createdAt');
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Delete a review
router.delete('/:id', auth, roleCheck('admin'), async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) return res.status(404).json({ message: 'Review not found' });

        const productId = review.product;
        await review.deleteOne();

        // Update product average rating
        const allReviews = await Review.find({ product: productId });
        const product = await Product.findById(productId);
        if (product) {
            if (allReviews.length > 0) {
                const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
                product.rating = parseFloat(avg.toFixed(1));
            } else {
                product.rating = 0;
            }
            await product.save();
        }

        res.json({ message: 'Review deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

