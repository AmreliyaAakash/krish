const mongoose = require('mongoose');

const feePaymentSchema = new mongoose.Schema({
    feeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Fee', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    paymentMethod: { type: String, enum: ['razorpay', 'screenshot', 'offline'], default: 'razorpay' },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    amount: { type: Number, required: true },
    transactionId: { type: String },
    screenshotPath: { type: String },
    paidAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('FeePayment', feePaymentSchema);
