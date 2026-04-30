const express = require('express');
const router = express.Router();
const Profit = require('../models/Profit');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', auth, async (req, res) => {
  try {
    const profits = await Profit.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(profits);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/all', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can view all profits' });
    }
    const profits = await Profit.find().sort({ createdAt: -1 });
    res.json(profits);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const profit = await Profit.findById(req.params.id);
    if (!profit) return res.status(404).json({ message: 'Car not found' });
    res.json(profit);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can add cars' });
    }
    const data = { ...req.body };
    if (req.file) data.image = `/uploads/${req.file.filename}`;
    const profit = new Profit(data);
    await profit.save();
    res.status(201).json(profit);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can update cars' });
    }
    const data = { ...req.body };
    if (req.file) data.image = `/uploads/${req.file.filename}`;
    const profit = await Profit.findByIdAndUpdate(req.params.id, data, { new: true });
    if (!profit) return res.status(404).json({ message: 'Car not found' });
    res.json(profit);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can delete cars' });
    }
    const profit = await Profit.findByIdAndDelete(req.params.id);
    if (!profit) return res.status(404).json({ message: 'Car not found' });
    res.json({ message: 'Car deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
