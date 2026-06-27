require('dotenv').config(); // ✅ Ensure .env variables are loaded

const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sgMail = require('@sendgrid/mail');

// ✅ Initialize SendGrid
if (!process.env.SENDGRID_API_KEY) {
  console.error("❌ SENDGRID_API_KEY is missing in .env");
} else {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// ---------------- Helper Functions ----------------
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

// ---------------- SIGNUP ----------------
exports.signupUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password required' });

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({ email, password });

    res.status(201).json({ token, email: user.email });
  } catch (err) {
    console.error('signupUser error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ---------------- LOGIN ----------------
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password required' });

  try {
    console.log("➡️ Login attempt:", req.body); // 👈 ADD THIS

    const user = await User.findOne({ email });
    console.log("🧠 Found user:", user); // 👈 ADD THIS

    if (!user || !user.password)
      return res.status(400).json({ message: 'Invalid email or password' });

    const isMatch = await user.matchPassword(password);
    console.log("🔑 Password match result:", isMatch); // 👈 ADD THIS

    if (!isMatch)
      return res.status(400).json({ message: 'Invalid email or password' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.status(200).json({ token, email: user.email });
  } catch (err) {
    console.error('loginUser error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ---------------- SEND OTP FOR SIGNUP ----------------
exports.sendSignupOtp = async (req, res) => {
  const { email } = req.body;
  if (!email)
    return res.status(400).json({ message: 'Email is required' });

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: 'User already exists' });

    const otp = generateOtp();
    const user = new User({ email, otp, otpExpiry: Date.now() + 10 * 60 * 1000 });
    await user.save();

    const msg = {
      to: email,
      from: process.env.EMAIL_FROM, // must match verified sender in SendGrid
      subject: 'Your Signup OTP',
      text: `Your OTP is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your OTP is <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
    };

    // ✅ Send OTP using SendGrid
    await sgMail.send(msg);
    console.log(`✅ OTP email sent to ${email}`);

    res.status(200).json({ success: true, message: 'OTP sent successfully' });
  } catch (err) {
    console.error('❌ sendSignupOtp error:', err.response?.body || err.message);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

// ---------------- SEND OTP FOR PASSWORD RESET ----------------
exports.sendResetOtp = async (req, res) => {
  const { email } = req.body;
  if (!email)
    return res.status(400).json({ message: 'Email is required' });

  try {
    const user = await User.findOne({ email });
    if (!user)
      return res.status(400).json({ message: 'User not found' });

    const otp = generateOtp();
    user.otp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000;
    await user.save();

    const msg = {
      to: email,
      from: process.env.EMAIL_FROM,
      subject: 'Password Reset OTP',
      text: `Your OTP is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your OTP is <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
    };

    await sgMail.send(msg);
    console.log(`✅ Password reset OTP sent to ${email}`);

    res.status(200).json({ success: true, message: 'OTP sent successfully' });
  } catch (err) {
    console.error('❌ sendResetOtp error:', err.response?.body || err.message);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

// ---------------- VERIFY OTP ----------------
exports.verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp)
    return res.status(400).json({ message: 'Email and OTP required' });

  try {
    const user = await User.findOne({ email });
    if (!user || user.otp !== otp || user.otpExpiry < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    res.status(200).json({ success: true, message: 'OTP verified successfully' });
  } catch (err) {
    console.error('verifyOtp error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ---------------- SET PASSWORD ----------------
exports.setPassword = async (req, res) => {
  const { email, newPassword } = req.body;
  if (!email || !newPassword)
    return res.status(400).json({ message: 'Email and new password required' });

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'User not found' });

    const salt = await bcrypt.genSalt(10);
    user.password = newPassword; // plain text
    await user.save();

    res.status(200).json({ success: true, message: 'Password set successfully' });
  } catch (err) {
    console.error('setPassword error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};
