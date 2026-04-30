const mongoose = require('mongoose');

const InvestmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  car: { type: mongoose.Schema.Types.ObjectId, ref: 'Profit', required: true },
  amount: { type: Number, required: true },
  days: { type: Number, required: true },
  profitPercent: { type: Number, required: true },
  customProfit: { type: Number, default: 0 },
  expectedReturn: { type: Number, required: true },
  actualReturn: { type: Number, default: 0 },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date },
  status: { type: String, enum: ['pending', 'active', 'completed', 'cancelled'], default: 'pending' },
  paymentCode: { type: String, default: '12614848' },
  paymentName: { type: String, default: 'Placide' },
  bonusStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  bonusAmount: { type: Number, default: 2500 },
  adminNote: { type: String },
  createdByAdmin: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Investment', InvestmentSchema);
