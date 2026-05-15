const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    amount: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    feeType: { type: String, enum: ['tuition', 'hostel', 'exam', 'library', 'other'], default: 'tuition' },
    applicableStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Specific students or all
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Fee', feeSchema);
