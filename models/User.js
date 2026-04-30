const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'user'], default: 'user' },
  phone: { type: String },
  balance: { type: Number, default: 0 },
  profilePicture: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);