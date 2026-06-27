// fixPassword.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User'); // adjust path

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const email = 'vishalivivek2006@gmail.com';
  const plainPassword = 'Vishali@2006';
  const hashed = await bcrypt.hash(plainPassword, 10);

  const user = await User.findOneAndUpdate(
    { email },
    { password: hashed },
    { new: true }
  );
  console.log('✅ Fixed password for:', user?.email);
  mongoose.disconnect();
})();
