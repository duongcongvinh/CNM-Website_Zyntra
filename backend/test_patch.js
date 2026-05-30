const mongoose = require('mongoose');
require('dotenv').config();
const Order = require('./models/Order');
const User = require('./models/User');
const Product = require('./models/Product');
const jwt = require('jsonwebtoken');
const axios = require('axios');

async function test() {
    await mongoose.connect(process.env.MONGO_URI);
    
    // Find an order
    const order = await Order.findOne({ status: 'shipped' }).populate('customer');
    if (!order) {
        console.log('No shipped order found. Trying to mock one...');
        const user = await User.findOne();
        return process.exit(0);
    }
    
    console.log('Found Shipped Order:', order._id);
    
    // Generate token for customer
    const token = jwt.sign({ id: order.customer._id, role: order.customer.role }, process.env.JWT_SECRET);
    
    try {
        const res = await axios.patch(`http://localhost:5000/api/orders/${order._id}/status`, {
            status: 'delivered'
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('SUCCESS:', res.data.status);
    } catch (err) {
        console.log('ERROR:', err.response ? err.response.data : err.message);
    }
    
    process.exit(0);
}

test();
