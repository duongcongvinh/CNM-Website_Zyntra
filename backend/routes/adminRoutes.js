const express = require('express');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

const router = express.Router();

// Tất cả API trong cụm này yêu cầu Đăng Nhập + Quyền Admin
router.use(auth, roleCheck('admin'));

// 1. Thống kê tổng quan (Dashboard)
router.get('/stats', async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalProducts = await Product.countDocuments();
        const totalOrders = await Order.countDocuments();
        const pendingProducts = await Product.countDocuments({ status: 'pending' });
        
        res.json({ totalUsers, totalProducts, totalOrders, pendingProducts });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Lấy danh sách toàn bộ người dùng 
router.get('/users', async (req, res) => {
    try {
        // Lấy danh sách không bao gồm password
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Nâng cấp quyền & Loại người bán (ví dụ: Customer -> Seller, Individual -> Business)
router.patch('/users/:id/role', async (req, res) => {
    try {
        const { role, sellerType } = req.body; 
        if (role && !['admin', 'seller', 'customer'].includes(role)) {
            return res.status(400).json({ message: 'Role không hợp lệ' });
        }
        if (sellerType && !['individual', 'business'].includes(sellerType)) {
            return res.status(400).json({ message: 'Loại người bán không hợp lệ' });
        }
        
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Người dùng không tồn tại' });
        
        if (role) user.role = role;
        if (sellerType) user.sellerType = sellerType;
        
        await user.save();
        res.json({ message: 'Cập nhật thông tin thành công', user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Khóa / Mở khóa người dùng
router.patch('/users/:id/lock', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Người dùng không tồn tại' });
        
        if (user.role === 'admin') return res.status(403).json({ message: 'Không thể khóa Admin' });
        
        const { duration } = req.body; // duration could be 7, 30, 'permanent', or undefined/null (for unlocking)
        
        if (user.isLocked && !duration) {
            // Mở khóa
            user.isLocked = false;
            user.lockedUntil = null;
        } else {
            // Khóa tài khoản
            user.isLocked = true;
            if (duration === 'permanent') {
                user.lockedUntil = null;
            } else if (typeof duration === 'number') {
                const unlockDate = new Date();
                unlockDate.setDate(unlockDate.getDate() + duration);
                user.lockedUntil = unlockDate;
            } else {
                // Mặc định khóa vĩnh viễn nếu không truyền đúng param
                user.lockedUntil = null;
            }
        }
        
        await user.save();
        
        let message = user.isLocked ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản';
        if (user.isLocked && user.lockedUntil) {
            message += ` đến ${user.lockedUntil.toLocaleDateString('vi-VN')}`;
        }
        
        res.json({ message, user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
