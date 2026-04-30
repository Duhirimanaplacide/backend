const express = require('express');
const router = express.Router();
const Investment = require('../models/Investment');
const User = require('../models/User');
const Profit = require('../models/Profit');
const auth = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const { carId, amount, days, userId } = req.body;

    if (!carId || !amount || !days) {
      return res.status(400).json({ message: 'Car, amount, and days are required' });
    }

    const car = await Profit.findById(carId);
    if (!car) return res.status(404).json({ message: 'Car not found' });
    if (!car.isActive) return res.status(400).json({ message: 'This car is not available for investment' });

    if (amount < car.minInvestment || amount > car.maxInvestment) {
      return res.status(400).json({ 
        message: `Investment must be between ${car.minInvestment} and ${car.maxInvestment}` 
      });
    }

    const profitAmount = amount * (car.profitPercent / 100);
    const expectedReturn = amount + profitAmount;
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);

    const investmentTarget = userId || req.user._id;
    const createdByAdmin = req.user.role === 'admin' && userId;

    const investment = new Investment({
      user: investmentTarget,
      car: carId,
      amount,
      days,
      profitPercent: car.profitPercent,
      expectedReturn,
      endDate,
      status: createdByAdmin ? 'active' : 'pending',
      bonusAmount: 2500,
      bonusStatus: 'pending',
      createdByAdmin
    });

    await investment.save();

    res.status(201).json({ 
      message: createdByAdmin ? 'Investment created by admin' : 'Investment request submitted. Bonus of 2500 after admin approval.',
      investment
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    let investments;
    if (req.user.role === 'admin') {
      investments = await Investment.find()
        .populate('user', 'username role balance')
        .populate('car', 'name price image')
        .sort({ createdAt: -1 });
    } else {
      investments = await Investment.find({ user: req.user._id })
        .populate('car', 'name price profitPercent durationDays image')
        .sort({ createdAt: -1 });
    }
    res.json(investments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const investment = await Investment.findById(req.params.id)
      .populate('user', 'username role balance')
      .populate('car', 'name price profitPercent durationDays image');
    
    if (!investment) return res.status(404).json({ message: 'Investment not found' });
    
    if (req.user.role !== 'admin' && investment.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    res.json(investment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can update investment status' });
    }

    const { status, customProfit, adminNote } = req.body;
    const investment = await Investment.findById(req.params.id).populate('user');

    if (!investment) return res.status(404).json({ message: 'Investment not found' });

    if (customProfit !== undefined) {
      investment.customProfit = customProfit;
      investment.expectedReturn = investment.amount + customProfit;
    }

    if (status === 'active' && investment.bonusStatus === 'pending') {
      investment.bonusStatus = 'approved';
      const user = await User.findById(investment.user._id);
      user.balance += investment.bonusAmount;
      await user.save();
    }

    if (adminNote) investment.adminNote = adminNote;
    investment.status = status;
    await investment.save();

    res.json({ message: `Investment ${status}`, investment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/profit', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can set profit' });
    }

    const { customProfit, actualReturn } = req.body;
    const investment = await Investment.findById(req.params.id);

    if (!investment) return res.status(404).json({ message: 'Investment not found' });

    if (customProfit !== undefined) {
      investment.customProfit = customProfit;
      investment.expectedReturn = investment.amount + customProfit;
    }

    if (actualReturn !== undefined) {
      investment.actualReturn = actualReturn;
    }

    await investment.save();
    res.json({ message: 'Profit updated', investment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/bonus', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can approve bonuses' });
    }

    const { bonusStatus, bonusAmount } = req.body;
    const investment = await Investment.findById(req.params.id).populate('user');

    if (!investment) return res.status(404).json({ message: 'Investment not found' });

    investment.bonusStatus = bonusStatus;
    if (bonusAmount) investment.bonusAmount = bonusAmount;

    if (bonusStatus === 'approved') {
      const user = await User.findById(investment.user._id);
      user.balance += investment.bonusAmount;
      await user.save();
    }

    await investment.save();
    res.json({ message: `Bonus ${bonusStatus}`, investment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
