const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Register User
const registerUser = async (req, res) => {
  const { user_name, user_email, user_password } = req.body;

  try {
    if (!user_name || !user_email || !user_password) {
      return res.status(400).json({ message: 'Please fill all fields' });
    }

    const [existing] = await db.query('SELECT * FROM users WHERE user_email = ?', [user_email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(user_password, salt);

    const [result] = await db.query(
      'INSERT INTO users (user_name, user_email, user_password) VALUES (?, ?, ?)',
      [user_name, user_email, hashedPassword]
    );

    const token = jwt.sign(
      { user_id: result.insertId, user_email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      user_id: result.insertId,
      user_name,
      user_email,
      token,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login User
const loginUser = async (req, res) => {
  const { user_email, user_password } = req.body;

  try {
    const [users] = await db.query('SELECT * FROM users WHERE user_email = ?', [user_email]);
    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(user_password, user.user_password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { user_id: user.user_id, user_email: user.user_email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      user_id: user.user_id,
      user_name: user.user_name,
      user_email: user.user_email,
      token,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get All Users (Project mein member add karne ke liye)
const getAllUsers = async (req, res) => {
  try {
    const [users] = await db.query('SELECT user_id, user_name, user_email FROM users');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerUser, loginUser, getAllUsers };
