const express = require('express');
const router = express.Router();
const Withdrawal = require('../models/Withdrawal');
const User = require('../models/User');
const auth = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const user = await User.findById(req.user._id);
    if (user.balance < amount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    const withdrawal = new Withdrawal({
      user: req.user._id,
      amount
    });

    await withdrawal.save();

    res.status(201).json({ 
      message: 'Withdrawal request submitted. Status: pending until admin approval.',
      withdrawal
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    let withdrawals;
    if (req.user.role === 'admin') {
      withdrawals = await Withdrawal.find()
        .populate('user', 'username role balance')
        .sort({ createdAt: -1 });
    } else {
      withdrawals = await Withdrawal.find({ user: req.user._id })
        .sort({ createdAt: -1 });
    }
    res.json(withdrawals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can approve/reject withdrawals' });
    }

    const { status } = req.body;
    const withdrawal = await Withdrawal.findById(req.params.id).populate('user');

    if (!withdrawal) return res.status(404).json({ message: 'Withdrawal not found' });

    if (status === 'approved') {
      const user = await User.findById(withdrawal.user._id);
      user.balance -= withdrawal.amount;
      if (user.balance < 0) user.balance = 0;
      await user.save();

      withdrawal.status = status;
      withdrawal.processedAt = new Date();
      await withdrawal.save();

      const updatedUser = await User.findById(withdrawal.user._id).select('-password');
      res.json({ message: `Withdrawal ${status}`, withdrawal, user: updatedUser });
    } else {
      withdrawal.status = status;
      withdrawal.processedAt = new Date();
      await withdrawal.save();

      res.json({ message: `Withdrawal ${status}`, withdrawal });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
