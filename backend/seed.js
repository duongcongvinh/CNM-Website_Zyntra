const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Product = require('./models/Product');
const Category = require('./models/Category');

async function seed() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce_c2c');
        console.log('MongoDB connected for seeding');

        // Clear existing data
        await Product.deleteMany({});
        await Category.deleteMany({});

        // Add Categories
        const catDienTu = await Category.create({ name: 'Điện tử' });
        const catDienThoai = await Category.create({ name: 'Điện thoại' });
        const catLamDep = await Category.create({ name: 'Làm đẹp' });
        const catNhaCua = await Category.create({ name: 'Nhà cửa' });
        const catDongHo = await Category.create({ name: 'Đồng hồ' });
        const catThoiTrang = await Category.create({ name: 'Thời trang' });

        // Get or Create Users
        let vinhUser = await User.findOne({ email: 'vinh@gmail.com' });
        if (!vinhUser) { // fallback
            vinhUser = await User.create({
                name: 'Vinh Store',
                email: 'vinh@gmail.com',
                password: 'hashedpassword',
                role: 'seller',
                sellerType: 'individual',
                isApproved: true
            });
        }
        
        const defaultSeller = await User.findOne({ email: 'mall1@test.com' });

        const productsToSeed = [
            // Vinh's Products
            {
                name: 'Tai Nghe Bluetooth Không Dây Siêu Bass',
                description: 'Trải nghiệm âm thanh cực đỉnh với màng loa kép, bass sâu chắc. Pin dung lượng cao nghe liên tục 20 giờ.',
                price: 850000,
                category: catDienTu._id,
                images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60'],
                seller: vinhUser._id,
                status: 'approved',
                soldCount: 154,
                stock: 50,
                rating: 4.8,
                discountPercentage: 15
            },
            {
                name: 'Bàn phím cơ không dây RGB',
                description: 'Bàn phím cơ TKL, switch Red bấm siêu êm, có LED RGB tùy chỉnh.',
                price: 1250000,
                category: catDienTu._id,
                images: ['https://images.unsplash.com/photo-1595225476474-87563907a212?w=500&auto=format&fit=crop&q=60'],
                seller: vinhUser._id,
                status: 'approved',
                soldCount: 88,
                stock: 20,
                rating: 5,
                discountPercentage: 5
            },
            {
                name: 'Kem dưỡng ẩm trắng da thiên nhiên S-Bio',
                description: 'Cấp ẩm x3 lần, giúp da sáng mịn căng bóng. Thích hợp cho da nhạy cảm.',
                price: 320000,
                category: catLamDep._id,
                images: ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500&auto=format&fit=crop&q=60'],
                seller: vinhUser._id,
                status: 'approved',
                soldCount: 1020,
                stock: 300,
                rating: 4.9,
                discountPercentage: 10
            },
            {
                name: 'Áo Khoác Nam Thể Thao Mùa Đông',
                description: 'Áo gió chống nước 2 lớp chuẩn form, mặc nhẹ và giữ ấm tốt.',
                price: 490000,
                category: catThoiTrang._id,
                images: ['https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&auto=format&fit=crop&q=60'],
                seller: vinhUser._id,
                status: 'approved',
                soldCount: 25,
                stock: 120,
                rating: 4.5,
                discountPercentage: 0
            },
            {
                name: 'Đồng Hồ Nam Dây Da Lịch Lãm',
                description: 'Thiết kế sang trọng, chạy máy Quartz bền bỉ, chống nước 3ATM.',
                price: 990000,
                category: catDongHo._id,
                images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60'],
                seller: vinhUser._id,
                status: 'approved',
                soldCount: 450,
                stock: 45,
                rating: 4.7,
                discountPercentage: 20
            },
            {
                name: 'Kính Mát Thời Trang Mùa Hè',
                description: 'Chống mỏi mắt, chống tia UV cực tốt, form kính phù hợp mọi khuôn mặt nhỏ to.',
                price: 250000,
                category: catThoiTrang._id,
                images: ['https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500&auto=format&fit=crop&q=60'],
                seller: vinhUser._id,
                status: 'approved',
                soldCount: 50,
                stock: 90,
                rating: 4.3,
                discountPercentage: 0
            },
            
            // Other Seller Products
            {
                name: 'Điện thoại thông minh siêu nét S23',
                description: 'Mắt thần bóng đêm chụp cực đỉnh.',
                price: 22000000,
                category: catDienThoai._id,
                images: ['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&auto=format&fit=crop&q=60'],
                seller: defaultSeller ? defaultSeller._id : vinhUser._id,
                status: 'approved',
                soldCount: 9500,
                stock: 10,
                rating: 4.9,
                discountPercentage: 5
            },
            {
                name: 'Son môi đỏ gạch mịn lì',
                description: 'Son sáp cao cấp, bền màu đến 12h, không trôi khi ăn uống.',
                price: 550000,
                category: catLamDep._id,
                images: ['https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500&auto=format&fit=crop&q=60'],
                seller: defaultSeller ? defaultSeller._id : vinhUser._id,
                status: 'approved',
                soldCount: 300,
                stock: 150,
                rating: 4.7,
                discountPercentage: 0
            },
            {
                name: 'Nồi chiên không dầu tự động thông minh',
                description: 'Chiên thức ăn thơm ngon không tốn 1 giọt dầu.',
                price: 1850000,
                category: catNhaCua._id,
                images: ['https://images.unsplash.com/photo-1584285437812-70b1cb3cd68b?w=500&auto=format&fit=crop&q=60'],
                seller: defaultSeller ? defaultSeller._id : vinhUser._id,
                status: 'approved',
                soldCount: 65,
                stock: 30,
                rating: 4.6,
                discountPercentage: 12
            },
            {
                name: 'Chậu cây cảnh để bàn',
                description: 'Tăng sinh khí cho không gian phòng làm việc.',
                price: 120000,
                category: catNhaCua._id,
                images: ['https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=500&auto=format&fit=crop&q=60'],
                seller: defaultSeller ? defaultSeller._id : vinhUser._id,
                status: 'approved',
                soldCount: 15,
                stock: 75,
                rating: 4.9,
                discountPercentage: 0
            }
        ];

        await Product.insertMany(productsToSeed);

        // Optional: Create 1 default livestream for user Vinh
        const Livestream = require('./models/Livestream');
        await Livestream.deleteMany({ seller: vinhUser._id });

        const VinhProducts = await Product.find({ seller: vinhUser._id }).limit(3);
        
        await Livestream.create({
            title: '🎉 Sale Đỉnh Cuối Tuần - Giảm tới 50%',
            description: 'Mình xả kho toàn bộ các mã đồng hồ và đồ công nghệ dư nhé các bác ơi!',
            seller: vinhUser._id,
            products: VinhProducts.map(p => p._id),
            isActive: true,
            startTime: new Date()
        });

        console.log('Seeding completed successfully with rich placeholder items!');
        process.exit(0);
    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
}

seed();
