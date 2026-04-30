const mongoose = require('mongoose');

const ProfitSchema = new mongoose.Schema({
  name: { type: String, required: true },
  image: { type: String },
  price: { type: Number, required: true },
  minInvestment: { type: Number, required: true, default: 5000 },
  maxInvestment: { type: Number, required: true, default: 50000 },
  profitPercent: { type: Number, required: true, default: 40 },
  durationDays: { type: Number, required: true, default: 3 },
  description: { type: String },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Profit', ProfitSchema);
