const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

let twilioClient = null;
let twilioPhoneNumber = null;

if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_ACCOUNT_SID.startsWith('AC')) {
  const twilio = require('twilio');
  twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { subject, messageText, recipientId } = req.body;
    
    if (!subject || !messageText) {
      return res.status(400).json({ message: 'Subject and message are required' });
    }
    
    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      return res.status(404).json({ message: 'No admin found' });
    }

    const recipient = admin;

    const newMessage = new Message({
      sender: req.user._id,
      recipient: recipientId || admin._id,
      subject,
      message: messageText,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
      status: 'sent'
    });

    await newMessage.save();
    
    const populatedMsg = await newMessage.populate('sender', 'username role');
    
    if (twilioClient && recipient && recipient.phone) {
      try {
        await twilioClient.messages.create({
          body: `New message from ${req.user.username}: ${messageText}`,
          from: twilioPhoneNumber,
          to: recipient.phone
        });
      } catch (smsErr) {
        console.error('SMS error:', smsErr);
      }
    }
    
    res.status(201).json(populatedMsg);
  } catch (err) {
    console.error('Message error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    let messages;
    if (req.user.role === 'admin') {
      messages = await Message.find()
        .populate('sender', 'username role')
        .populate('recipient', 'username role')
        .sort({ createdAt: -1 });
    } else {
      messages = await Message.find({ 
        $or: [{ sender: req.user._id }, { recipient: req.user._id }]
      })
        .populate('sender', 'username role')
        .populate('recipient', 'username role')
        .sort({ createdAt: -1 });
    }
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { message } = req.body;
    const msg = await Message.findById(req.params.id);
    
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    if (msg.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    msg.message = message;
    msg.isEdited = true;
    await msg.save();
    
    res.json(await msg.populate('sender', 'username role'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const msg = await Message.findById(req.params.id);
    
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    if (msg.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await msg.deleteOne();
    res.json({ message: 'Message deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const msg = await Message.findById(req.params.id);
    
    if (!msg) return res.status(404).json({ message: 'Message not found' });
    if (msg.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    msg.status = status;
    if (status === 'read') msg.isRead = true;
    await msg.save();
    
    res.json(msg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/read', auth, async (req, res) => {
  try {
    const message = await Message.findByIdAndUpdate(
      req.params.id,
      { isRead: true, status: 'read' },
      { new: true }
    ).populate('sender', 'username').populate('recipient', 'username');
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    res.json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/reply', auth, upload.single('image'), async (req, res) => {
  try {
    const { message: replyText } = req.body;
    
    if (!replyText) {
      return res.status(400).json({ message: 'Reply message is required' });
    }
    
    const originalMessage = await Message.findById(req.params.id).populate('sender', 'username phone');
    if (!originalMessage) {
      return res.status(404).json({ message: 'Message not found' });
    }

    const newReply = new Message({
      sender: req.user._id,
      recipient: originalMessage.sender._id,
      subject: `Re: ${originalMessage.subject}`,
      message: replyText,
      replyTo: originalMessage._id,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
      status: 'delivered'
    });

    await newReply.save();

    let smsSent = false;
    const userRecipient = originalMessage.sender;
    if (twilioClient && userRecipient && userRecipient.phone) {
      try {
        await twilioClient.messages.create({
          body: `Reply from admin: ${replyText}`,
          from: twilioPhoneNumber,
          to: userRecipient.phone
        });
        smsSent = true;
      } catch (smsErr) {
        console.error('SMS error:', smsErr);
      }
    }

    res.status(201).json({ ...newReply.toObject(), smsSent });
  } catch (err) {
    console.error('Reply error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;