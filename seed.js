const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

mongoose.connect('mongodb://localhost:27017/profit')
  .then(async () => {
    const User = require('./models/User');
    const Profit = require('./models/Profit');
    
    const existingAdmin = await User.findOne({ username: 'admin' });
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      await User.create({ username: 'admin', password: hashedPassword, role: 'admin' });
      console.log('Admin user created: admin / admin123');
    } else {
      console.log('Admin user already exists');
    }

    const existingProfits = await Profit.countDocuments();
    if (existingProfits === 0) {
      await Profit.insertMany([
        { name: 'Toyota Camry', price: 50000, minInvestment: 5000, maxInvestment: 50000, profitPercent: 40, durationDays: 3 },
        { name: 'Honda CR-V', price: 45000, minInvestment: 5000, maxInvestment: 45000, profitPercent: 40, durationDays: 3 },
        { name: 'BMW X5', price: 50000, minInvestment: 10000, maxInvestment: 50000, profitPercent: 40, durationDays: 5 }
      ]);
      console.log('Sample cars added');
    } else {
      console.log('Cars already exist');
    }
    
    process.exit();
  })
  .catch(err => {
    console.log(err);
    process.exit();
  });