const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

// @desc   Register user
// @route  POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }

  const user = await User.create({ name, email, password, phone });
  const token = user.generateToken();

  logger.info('New user registered', { userId: user._id, email: user.email });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token,
    user: user.toJSON(),
  });
});

// @desc   Login user
// @route  POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    logger.warn('Failed login attempt', { email, ip: req.ip });
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'Account is deactivated' });
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = user.generateToken();

  logger.info('User logged in', { userId: user._id, email: user.email });

  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: user.toJSON(),
  });
});

// @desc   Get current user
// @route  GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('watchlist', 'title status currentPrice endTime');

  res.json({
    success: true,
    user,
  });
});

// @desc   Update profile
// @route  PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, phone },
    { new: true, runValidators: true }
  );

  logger.info('User profile updated', { userId: user._id });

  res.json({
    success: true,
    message: 'Profile updated',
    user,
  });
});

// @desc   Change password
// @route  PUT /api/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }

  user.password = newPassword;
  await user.save();

  logger.info('User password changed', { userId: user._id });

  res.json({ success: true, message: 'Password updated successfully' });
});

module.exports = { register, login, getMe, updateProfile, changePassword };
