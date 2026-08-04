const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/register', (_req, res) => {
  res.status(403).json({ message: 'Public registration is disabled' });
});

router.post('/login', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Database is not connected. Check MongoDB Atlas Network Access (allow this server IP) and MONGODB_URI.',
      });
    }

    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password?.trim();

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) return res.status(403).json({ message: 'Account deactivated' });

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is missing');
      return res.status(500).json({ message: 'Server auth is not configured' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: req.body.remember ? '30d' : '8h',
    });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    console.error('POST /api/auth/login failed:', error);
    const timedOut = /buffering timed out|Server selection timed out/i.test(error.message || '');
    res.status(timedOut ? 503 : 500).json({
      message: timedOut
        ? 'Cannot reach MongoDB. Allow this server IP in Atlas Network Access, then restart the API.'
        : error.message || 'Login failed',
    });
  }
});

router.get('/me', auth, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
