// ============================================
// routes/auth.js
// ============================================
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Helper: send token response
const sendToken = (user, statusCode, res) => {
  const token = user.getSignedToken();
  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id:    user._id,
      name:  user.name,
      email: user.email,
      phone: user.phone,
      role:  user.role,
      addresses: user.addresses
    }
  });
};

// ===================================================
// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
// ===================================================
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, phone and password' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    // Check if email/phone already exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      const field = existingUser.email === email ? 'Email' : 'Phone number';
      return res.status(400).json({ success: false, message: `${field} is already registered` });
    }

    const user = await User.create({ name, email, phone, password });
    sendToken(user, 201, res);
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
// ===================================================
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account deactivated. Contact support.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   GET /api/auth/me
// @desc    Get logged in user's profile
// @access  Private
// ===================================================
router.get('/me', protect, async (req, res) => {
  const user = await User.findById(req.user.id).populate('wishlist', 'name price images');
  res.json({ success: true, user });
});

// ===================================================
// @route   PUT /api/auth/update-profile
// @desc    Update name / phone / avatar
// @access  Private
// ===================================================
router.put('/update-profile', protect, async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body;
    const updateFields = {};
    if (name)   updateFields.name = name;
    if (phone)  updateFields.phone = phone;
    if (avatar) updateFields.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.user.id, updateFields, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   PUT /api/auth/change-password
// @desc    Change password
// @access  Private
// ===================================================
router.put('/change-password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide current and new password' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   POST /api/auth/add-address
// @desc    Add a new delivery address
// @access  Private
// ===================================================
router.post('/add-address', protect, async (req, res, next) => {
  try {
    const { label, fullName, phone, line1, line2, city, state, pincode, isDefault } = req.body;
    const user = await User.findById(req.user.id);

    // If new address is default, remove default from others
    if (isDefault) {
      user.addresses.forEach(addr => { addr.isDefault = false; });
    }

    user.addresses.push({ label, fullName, phone, line1, line2, city, state, pincode, isDefault });
    await user.save();

    res.json({ success: true, addresses: user.addresses });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   DELETE /api/auth/address/:addressId
// @desc    Delete an address
// @access  Private
// ===================================================
router.delete('/address/:addressId', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    user.addresses = user.addresses.filter(a => a._id.toString() !== req.params.addressId);
    await user.save();
    res.json({ success: true, addresses: user.addresses });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   POST /api/auth/register-admin
// @desc    Register admin (needs ADMIN_SECRET in body)
// @access  Public (but secret protected)
// ===================================================
router.post('/register-admin', async (req, res, next) => {
  try {
    const { name, email, phone, password, adminSecret } = req.body;

    if (adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({ success: false, message: 'Invalid admin secret' });
    }

    const user = await User.create({ name, email, phone, password, role: 'admin' });
    sendToken(user, 201, res);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
