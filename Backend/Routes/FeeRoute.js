const express = require('express');
const router = express.Router();

router.use((req, res, next) => {
    console.log(`DEBUG: Fees Route Hit - ${req.method} ${req.url}`);
    next();
});
const { 
    createFee, 
    getFees,
    getAllFees,
    createRazorpayOrder,
    verifyRazorpayPayment,
    getPayments, 
    getMyPayments,
    getPaymentStats,
    getFeeStudentStatus,
    deleteFee
} = require('../Controllers/FeeController');
const { protect, isAdmin } = require('../Middleware/auth');

// Admin: Create a fee structure
router.post('/create', protect, isAdmin, createFee);

// Admin: Get all fees created
router.get('/admin/all-fees', protect, isAdmin, getAllFees);

// Student: Get fees applicable to them
router.get('/my-fees', protect, getFees);

// Student: Create Razorpay order
router.post('/razorpay/create-order', protect, createRazorpayOrder);

// Student: Verify Razorpay payment
router.post('/razorpay/verify-payment', protect, verifyRazorpayPayment);

// Student: Get their own payment history
router.get('/my-payments', protect, getMyPayments);

// Admin: Get all student payments
router.get('/admin/all-payments', protect, isAdmin, getPayments);

// Admin: Get payment statistics
router.get('/admin/stats', protect, isAdmin, getPaymentStats);

// Admin: Get status of all students for a specific fee
router.get('/admin/fee-status/:feeId', protect, isAdmin, getFeeStudentStatus);

// Admin: Delete a fee structure
router.delete('/admin/delete/:id', protect, isAdmin, deleteFee);

module.exports = router;
