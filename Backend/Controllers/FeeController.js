const Fee = require('../Models/Fee');
const FeePayment = require('../Models/FeePayment');
const User = require('../Models/User');
const crypto = require('crypto');
const Razorpay = require('razorpay');

// Initialize Razorpay
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Admin: Create new fee structure
exports.createFee = async (req, res) => {
    console.log("DEBUG: createFee called with body:", req.body);
    try {
        const { title, description, amount, dueDate, feeType, applicableStudents } = req.body;
        
        if (!title || !amount || !dueDate) {
            return res.status(400).json({ msg: "Title, amount, and dueDate are required" });
        }

        const fee = new Fee({
            title,
            description,
            amount,
            dueDate,
            feeType: feeType || 'tuition',
            applicableStudents: applicableStudents || [],
            createdBy: req.user.id
        });
        
        await fee.save();
        res.status(201).json({ msg: "Fee structure created successfully", fee });
    } catch (err) {
        console.error("Create Fee Error:", err);
        res.status(500).json({ msg: "Server Error: " + err.message });
    }
};

// Student: Get fees applicable to them
exports.getFees = async (req, res) => {
    try {
        const studentId = req.user.id;
        
        // Get fees that are applicable to this student
        const fees = await Fee.find({
            isActive: true,
            $or: [
                { applicableStudents: { $size: 0 } }, // No specific students = all students
                { applicableStudents: studentId }      // Or specifically assigned to this student
            ]
        }).sort({ dueDate: 1 });

        // Get payment status for each fee
        const feesWithStatus = await Promise.all(fees.map(async (fee) => {
            const payment = await FeePayment.findOne({ feeId: fee._id, studentId });
            return {
                ...fee.toObject(),
                paymentStatus: payment?.status || 'pending',
                paymentId: payment?._id
            };
        }));

        res.json(feesWithStatus);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
};

// Admin: Get all fees created
exports.getAllFees = async (req, res) => {
    console.log("DEBUG: getAllFees called");
    try {
        const fees = await Fee.find().populate('createdBy', 'name').sort({ dueDate: 1 });
        res.json(fees);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};

// Student: Create Razorpay order for payment
exports.createRazorpayOrder = async (req, res) => {
    try {
        const { feeId } = req.body;
        const studentId = req.user.id;

        // Get fee details
        const fee = await Fee.findById(feeId);
        if (!fee) return res.status(404).json({ msg: "Fee not found" });

        // Check if already paid
        const existingPayment = await FeePayment.findOne({ feeId, studentId, status: 'paid' });
        if (existingPayment) {
            return res.status(400).json({ msg: "Fee already paid" });
        }

        // Create Razorpay order
        const options = {
            amount: Math.round(fee.amount * 100), // Amount in paise
            currency: 'INR',
            receipt: `rcpt_${feeId.toString().slice(-10)}_${studentId.toString().slice(-10)}`,
            notes: {
                feeId: feeId.toString(),
                studentId: studentId.toString(),
                title: fee.title
            }
        };

        console.log("DEBUG: Creating Razorpay order with options:", options);
        const order = await razorpay.orders.create(options);
        console.log("DEBUG: Razorpay order created:", order.id);

        // Save or update fee payment record
        let payment = await FeePayment.findOne({ feeId, studentId });
        if (!payment) {
            payment = new FeePayment({
                feeId,
                studentId,
                amount: fee.amount,
                paymentMethod: 'razorpay',
                status: 'pending'
            });
        }

        payment.razorpayOrderId = order.id;
        await payment.save();

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            key: process.env.RAZORPAY_KEY_ID,
            paymentId: payment._id
        });
    } catch (err) {
        console.error("Razorpay Order Error:", err);
        res.status(500).json({ msg: "Error creating order: " + err.message });
    }
};

// Student: Verify Razorpay payment
exports.verifyRazorpayPayment = async (req, res) => {
    try {
        const { razorpayOrderId, razorpayPaymentId, razorpaySignature, feeId } = req.body;
        const studentId = req.user.id;

        // Verify signature
        const body = razorpayOrderId + '|' + razorpayPaymentId;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest('hex');

        if (expectedSignature !== razorpaySignature) {
            return res.status(400).json({ msg: "Payment verification failed" });
        }

        // Update payment record
        const payment = await FeePayment.findOne({ feeId, studentId, razorpayOrderId });
        if (!payment) {
            return res.status(404).json({ msg: "Payment record not found" });
        }

        payment.status = 'paid';
        payment.razorpayPaymentId = razorpayPaymentId;
        payment.razorpaySignature = razorpaySignature;
        payment.paidAt = new Date();
        await payment.save();

        res.json({ msg: "Payment verified successfully", payment });
    } catch (err) {
        console.error("Payment Verification Error:", err);
        res.status(500).json({ msg: "Server Error: " + err.message });
    }
};

// Student: Get their own payments
exports.getMyPayments = async (req, res) => {
    try {
        const payments = await FeePayment.find({ studentId: req.user.id })
            .populate('feeId', 'title amount dueDate')
            .sort({ createdAt: -1 });
        res.json(payments);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};

// Admin: Get all payments for tracking
exports.getPayments = async (req, res) => {
    try {
        const payments = await FeePayment.find()
            .populate('feeId', 'title amount')
            .populate('studentId', 'name universityId email')
            .sort({ createdAt: -1 });
        res.json(payments);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};

// Admin: Get payment statistics
exports.getPaymentStats = async (req, res) => {
    try {
        const totalFees = await Fee.countDocuments();
        const totalPayments = await FeePayment.countDocuments();
        const paidPayments = await FeePayment.countDocuments({ status: 'paid' });
        const pendingPayments = await FeePayment.countDocuments({ status: 'pending' });
        const totalAmount = await FeePayment.aggregate([
            { $match: { status: 'paid' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        res.json({
            totalFees,
            totalPayments,
            paidPayments,
            pendingPayments,
            totalAmountCollected: totalAmount[0]?.total || 0
        });
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};

// Admin: Get status of all students for a specific fee
exports.getFeeStudentStatus = async (req, res) => {
    try {
        const { feeId } = req.params;
        
        // Check if fee exists
        const fee = await Fee.findById(feeId);
        if (!fee) return res.status(404).json({ msg: "Fee not found" });

        // Get all students
        const students = await User.find({ role: 'student' }).select('name universityId email');

        // Get all payments for this fee
        const payments = await FeePayment.find({ feeId });

        // Map students to their payment status
        const statusReport = students.map(student => {
            const payment = payments.find(p => p.studentId.toString() === student._id.toString());
            return {
                studentId: student._id,
                name: student.name,
                universityId: student.universityId,
                email: student.email,
                status: payment ? payment.status : 'unpaid',
                paymentId: payment ? payment._id : null,
                paidAt: payment ? payment.paidAt : null
            };
        });

        res.json(statusReport);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
};

// Admin: Delete a fee structure
exports.deleteFee = async (req, res) => {
    try {
        const { id } = req.params;
        const fee = await Fee.findById(id);
        
        if (!fee) return res.status(404).json({ msg: "Fee not found" });

        // Optionally check if payments exist and warn or prevent deletion
        // For now, just delete
        await Fee.findByIdAndDelete(id);
        
        // Also delete associated payment records if desired, or keep them for history
        // await FeePayment.deleteMany({ feeId: id });

        res.json({ msg: "Fee structure deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
};
