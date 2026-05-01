const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');

const router = express.Router();

// Input validation helpers
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePassword = (password) => {
  return password && password.length >= 6;
};

// SIGNUP ROUTE
if (process.env.ALLOW_SIGN_UPS === 'true') {
  router.post('/signup', async (req, res) => {
    const { name, email, password, course, college, university, learningStyle } = req.body;

    // Enhanced validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        msg: 'Please enter all required fields (name, email, password)'
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        msg: 'Please enter a valid email address'
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        msg: 'Password must be at least 6 characters long'
      });
    }

    try {
      // Check for existing user
      const userExists = await User.findOne({ email: email.toLowerCase() });
      if (userExists) {
        return res.status(400).json({
          success: false,
          msg: 'User with that email already exists'
        });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = new User({
        id: uuidv4(),
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        course: course ? course.trim() : '',
        college: college ? college.trim() : '',
        university: university ? university.trim() : '',
        learningStyle: learningStyle || 'visual',
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      });

      await newUser.save();

      const payload = { user: { id: newUser.id } }; // Use our custom UUID 'id'
      jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' }, (err, token) => {
        if (err) {
          console.error('JWT Sign Error:', err);
          return res.status(500).json({ success: false, msg: 'Server error' });
        }

        // Convert Mongoose doc to object and remove password/internal fields
        const userObj = newUser.toObject();
        delete userObj.password;
        delete userObj._id;
        delete userObj.__v;

        res.status(201).json({
          success: true,
          token,
          user: userObj,
          msg: 'Account created successfully'
        });
      });
    } catch (err) {
      console.error('Signup error:', err.message);
      res.status(500).json({ success: false, msg: 'Server error' });
    }
  });
}

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      msg: 'Please enter both email and password'
    });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid credentials'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid credentials'
      });
    }

    // Update last login
    user.lastLogin = new Date().toISOString();
    await user.save();

    const payload = { user: { id: user.id } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' }, (err, token) => {
      if (err) {
        console.error('JWT Sign Error:', err);
        return res.status(500).json({ success: false, msg: 'Server error' });
      }

      const userObj = user.toObject();
      delete userObj.password;
      delete userObj._id;
      delete userObj.__v;

      res.json({
        success: true,
        token,
        user: userObj,
        msg: 'Login successful'
      });
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
});

// PUT /api/auth/password
// Body: { currentPassword, newPassword }
router.put('/password', authMiddleware, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, msg: 'Both currentPassword and newPassword are required.' });
  }
  if (!validatePassword(newPassword)) {
    return res.status(400).json({ success: false, msg: 'New password must be at least 6 characters.' });
  }
  try {
    const user = await User.findOne({ id: req.user.id });
    if (!user) return res.status(404).json({ success: false, msg: 'User not found' });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(400).json({ success: false, msg: 'Current password is incorrect.' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();
    res.json({ success: true, msg: 'Password updated.' });
  } catch (err) {
    console.error('Password change error:', err.message);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
});

// GET /api/auth/user
router.get('/user', authMiddleware, async (req, res) => {
  try {
    // Find by custom 'id' (UUID) which is in the token
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        msg: 'User not found'
      });
    }

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj._id;
    delete userObj.__v;

    res.json({
      success: true,
      data: userObj
    });
  } catch (err) {
    console.error('Get user error:', err.message);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
});

module.exports = router;