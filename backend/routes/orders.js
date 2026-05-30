const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const router = express.Router();

// Create order (customer)
router.post('/', auth, async (req, res) => {
    try {
        const { items, shippingAddress, paymentMethod } = req.body;
        console.log("--- Starting Order Creation ---");
        console.log("Payload:", JSON.stringify({ itemsCount: items?.length, shippingAddress, paymentMethod }));
        
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: 'Giỏ hàng trống hoặc không hợp lệ' });
        }

        let total = 0;
        const processedItems = [];
        const sellerIds = new Set();

        for (let item of items) {
            const prod = await Product.findById(item.productId);
            if (!prod) return res.status(400).json({ message: `Sản phẩm không tồn tại (ID: ${item.productId})` });
            if (prod.status !== 'approved') return res.status(400).json({ message: `Sản phẩm ${prod.name} chưa được kiểm duyệt.` });
            if (prod.stock < item.quantity) return res.status(400).json({ message: `Sản phẩm ${prod.name} chỉ còn ${prod.stock} cái trong kho` });
            
            // Collect seller ID
            if (prod.seller) sellerIds.add(prod.seller.toString());

            // Deduct stock and add sold count
            prod.stock -= item.quantity;
            prod.soldCount += item.quantity;
            await prod.save();

            total += prod.price * item.quantity;
            processedItems.push({
                product: prod._id,
                quantity: item.quantity,
                price: prod.price
            });
        }

        const orderCode = Math.floor(Date.now() / 1000) + Math.floor(Math.random() * 100000);

        const order = new Order({
            customer: req.user._id,
            items: processedItems,
            totalAmount: total,
            shippingAddress,
            paymentMethod: paymentMethod || 'COD',
            orderCode
        });

        await order.save();

        let checkoutUrl = null;
        let qrData = null;
        let errorMessage = null;
        if (paymentMethod === 'PAYOS') {
            const { PayOS } = require("@payos/node");
            if (process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY && process.env.PAYOS_CHECKSUM_KEY) {
                const payos = new PayOS(
                    process.env.PAYOS_CLIENT_ID,
                    process.env.PAYOS_API_KEY,
                    process.env.PAYOS_CHECKSUM_KEY
                );
                console.log("PayOS v2 initialized.");
                const domain = process.env.FRONTEND_URL || 'http://localhost:5173';
                try {
                    const tenMinutesInSeconds = 10 * 60;
                    const expiredAt = Math.floor(Date.now() / 1000) + tenMinutesInSeconds;

                    const paymentLinkRes = await payos.paymentRequests.create({
                        orderCode: orderCode,
                        amount: total,
                        description: `TT DH ${orderCode}`,
                        returnUrl: `${domain}/orders`,
                        cancelUrl: `${domain}/checkout`,
                        expiredAt: expiredAt
                    });
                    checkoutUrl = paymentLinkRes.checkoutUrl;
                    qrData = paymentLinkRes.qrCode;
                    console.log("PayOS Link Created Successfully.");
                } catch (payosError) {
                    console.error("PayOS Error Details:", payosError);
                    // Log more info
                    errorMessage = payosError.message || "Lỗi tạo link PayOS";
                    // Log the error to help debug
                    require('fs').appendFileSync('error.log', `[${new Date().toISOString()}] PayOS Error: ${payosError.message}\n${payosError.stack}\n`);
                }
            }
        }

        // Real-time Notification for Sellers
        const io = req.app.get('io');
        if (io) {
            sellerIds.forEach(sellerId => {
                io.to(`seller_${sellerId}`).emit('new-order', {
                    orderId: order._id,
                    totalAmount: order.totalAmount,
                    message: 'Bạn có đơn hàng mới!'
                });
            });
        }

        res.status(201).json({ order, checkoutUrl, qrData, errorMessage });
    } catch (err) {
        console.error('--- CRITICAL Order Error ---');
        console.error('Message:', err.message);
        console.error('Stack:', err.stack);
        // Log to a file we can read
        require('fs').appendFileSync('debug.log', `[${new Date().toISOString()}] ERROR: ${err.message}\n${err.stack}\n`);
        res.status(500).json({ message: 'Lỗi hệ thống khi tạo đơn hàng', error: err.message });
    }
});

// Endpoint dùng để Frontend gọi kiểm tra polling trạng thái PayOS
router.get('/:orderCode/payment-status', async (req, res) => {
    try {
        const orderCode = Number(req.params.orderCode);
        const order = await Order.findOne({ orderCode });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        
        if (order.status === 'paid' || order.status === 'confirmed') {
            return res.json({ paid: true });
        }

        const { PayOS } = require("@payos/node");
        if (process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY) {
            const payos = new PayOS(
                process.env.PAYOS_CLIENT_ID,
                process.env.PAYOS_API_KEY,
                process.env.PAYOS_CHECKSUM_KEY
            );
            try {
                const paymentInfo = await payos.paymentRequests.get(orderCode);
                if (paymentInfo && paymentInfo.status === 'PAID') {
                    // Update the order in our database
                    order.status = 'paid';
                    await order.save();
                    return res.json({ paid: true });
                }
            } catch (payosErr) {
                // If it fails (like order not found on PayOS), just ignore and return false
            }
        }
        res.json({ paid: false });
    } catch (error) {
        res.status(500).json({ paid: false, error: error.message });
    }
});

// Customer get own orders
router.get('/my-orders', auth, async (req, res) => {
    const orders = await Order.find({ customer: req.user._id }).populate('items.product');
    res.json(orders);
});

// Admin get all orders
router.get('/all', auth, roleCheck('admin'), async (req, res) => {
    try {
        const orders = await Order.find().populate('items.product customer');
        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Seller get orders containing their products
router.get('/', auth, roleCheck('seller'), async (req, res) => {
    const products = await Product.find({ seller: req.user._id }).select('_id');
    const productIds = products.map(p => p._id);
    const orders = await Order.find({ 'items.product': { $in: productIds } }).populate('items.product customer');
    res.json(orders);
});

// Update order status (seller only for their products, admin all)
router.patch('/:id/status', auth, async (req, res) => {
    const { status } = req.body;
    const order = await Order.findById(req.params.id).populate('items.product');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    let isAuthorized = req.user.role === 'admin';

    // Allow customer to mark their own order as delivered
    if (order.customer.toString() === req.user._id.toString() && status === 'delivered') {
        isAuthorized = true;
    }

    if (!isAuthorized && req.user.role === 'seller') {
        const hasProduct = order.items.some(item => item.product.seller.toString() === req.user._id.toString());
        if (hasProduct) isAuthorized = true;
    }
    if (!isAuthorized) return res.status(403).json({ message: 'Forbidden' });
    order.status = status;
    await order.save();
    res.json(order);
});

// Cancel order (Customer)
router.patch('/:id/cancel', auth, async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'Only pending orders can be cancelled' });
    
    // Restore stock
    for (let item of order.items) {
        const prod = await Product.findById(item.product);
        if (prod) {
            prod.stock += item.quantity;
            prod.soldCount = Math.max(0, prod.soldCount - item.quantity); // Prevent negative
            await prod.save();
        }
    }
    
    order.status = 'cancelled';
    await order.save();
    res.json(order);
});

module.exports = router;