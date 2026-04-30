const express = require('express');
const router = express.Router();
const Bonus = require('../models/Bonus');
const User = require('../models/User');
const auth = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const { amount, reason } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const bonus = new Bonus({
      user: req.user._id,
      amount,
      reason: reason || 'Bonus request'
    });

    await bonus.save();

    res.status(201).json({ 
      message: 'Bonus request submitted. Pending admin approval.',
      bonus
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    let bonuses;
    if (req.user.role === 'admin') {
      bonuses = await Bonus.find()
        .populate('user', 'username role balance')
        .sort({ createdAt: -1 });
    } else {
      bonuses = await Bonus.find({ user: req.user._id })
        .sort({ createdAt: -1 });
    }
    res.json(bonuses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can approve bonuses' });
    }

    const { status, adminNote } = req.body;
    const bonus = await Bonus.findById(req.params.id).populate('user');

    if (!bonus) return res.status(404).json({ message: 'Bonus request not found' });

    if (status === 'approved') {
      const user = await User.findById(bonus.user._id);
      user.balance += bonus.amount;
      await user.save();
    }

    bonus.status = status;
    bonus.processedAt = new Date();
    if (adminNote) bonus.adminNote = adminNote;
    await bonus.save();

    res.json({ message: `Bonus ${status}`, bonus });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
