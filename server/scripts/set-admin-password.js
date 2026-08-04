/**
 * Safely set/reset an admin password. Does NOT delete users, quizzes, or results.
 *
 * Usage (from /server):
 *   ADMIN_EMAIL=admin@quiz.com ADMIN_PASSWORD='your-strong-pass' node scripts/set-admin-password.js
 *
 * If the email does not exist, creates an admin user with that email.
 */
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const dns = require('dns');
const mongoose = require('mongoose');
const User = require('../models/User');

dotenv.config();

try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
} catch (_) {
  /* ignore */
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'Admin';

  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD env vars');
    process.exit(1);
  }
  if (password.length < 6) {
    console.error('ADMIN_PASSWORD must be at least 6 characters');
    process.exit(1);
  }
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI missing');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const hash = await bcrypt.hash(password, 10);
  let user = await User.findOne({ email });

  if (user) {
    user.password = hash;
    user.role = 'admin';
    user.isActive = true;
    await user.save();
    console.log('Updated existing admin password for', email);
  } else {
    user = await User.create({ name, email, password: hash, role: 'admin', isActive: true });
    console.log('Created admin user', email, 'id=', user._id.toString());
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err.message || err);
  try {
    await mongoose.disconnect();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
