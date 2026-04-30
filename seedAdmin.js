const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Profit = require('./models/Profit');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/profit';

async function seedAdmin() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected');

    const existingAdmin = await User.findOne({ role: 'admin' });
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('Duhire2007!', salt);

      const admin = new User({
        username: 'admin',
        password: hashedPassword,
        role: 'admin'
      });

      await admin.save();
      console.log('Admin user created successfully');
      console.log('Username: admin');
      console.log('Password: Duhire2007!');
    } else {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('Duhire2007!', salt);
      existingAdmin.username = 'admin';
      existingAdmin.password = hashedPassword;
      await existingAdmin.save();
      console.log('Admin user updated successfully');
      console.log('Username: admin');
      console.log('Password: Duhire2007!');
    }

    const existingProfits = await Profit.countDocuments();
    if (existingProfits === 0) {
      const sampleCars = [
        { name: 'Toyota Camry', image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=500', price: 50000, minInvestment: 5000, maxInvestment: 50000, profitPercent: 40, durationDays: 3, description: 'Reliable sedan with great returns' },
        { name: 'Honda CR-V', image: 'https://images.unsplash.com/photo-1596906828305-8f21bfe7a38d?w=500', price: 45000, minInvestment: 5000, maxInvestment: 45000, profitPercent: 40, durationDays: 3, description: 'Popular SUV investment' },
        { name: 'BMW X5', image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500', price: 50000, minInvestment: 10000, maxInvestment: 50000, profitPercent: 40, durationDays: 5, description: 'Luxury SUV with premium returns' }
      ];
      await Profit.insertMany(sampleCars);
      console.log('Sample cars added');
    } else {
      console.log('Cars already exist');
    }

    process.exit(0);
  } catch (err) {
    console.error('Error seeding:', err);
  } finally {
    mongoose.disconnect();
  }
}

seedAdmin();
