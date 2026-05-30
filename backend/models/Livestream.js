const mongoose = require('mongoose');

const livestreamSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    startTime: { type: Date, default: Date.now },
    endTime: Date,
    views: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
});

module.exports = mongoose.model('Livestream', livestreamSchema);