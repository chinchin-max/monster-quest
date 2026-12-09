const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// สมัครสมาชิก
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName } = req.body;

    if (!email || !password || !displayName) {
      return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบ' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'อีเมลนี้ถูกใช้แล้ว' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      email: email.toLowerCase(),
      password: hashed,
      displayName: displayName.trim().slice(0, 20)
    });

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'สมัครสำเร็จ',
      token,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        money: user.money
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการสมัคร' });
  }
});

// เข้าสู่ระบบ
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'กรุณากรอกอีเมลและรหัสผ่าน' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      message: 'เข้าสู่ระบบสำเร็จ',
      token,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        money: user.money,
        inventory: user.inventory,
        pets: user.pets,
        arenaWins: user.arenaWins,
        posR: user.posR,
        posC: user.posC,
        shortMenuSpeak: user.shortMenuSpeak
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' });
  }
});

// ตรวจสอบ token + ดึงข้อมูลผู้ใช้
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});


// บันทึกข้อมูลเกมขึ้นเซิร์ฟเวอร์
router.post('/save', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
    }

    const body = req.body || {};
    if (typeof body.money === 'number') user.money = body.money;
    if (body.inventory && typeof body.inventory === 'object') user.inventory = body.inventory;
    if (Array.isArray(body.pets)) user.pets = body.pets;
    if (typeof body.arenaWins === 'number') user.arenaWins = body.arenaWins;
    if (typeof body.posR === 'number') user.posR = body.posR;
    if (typeof body.posC === 'number') user.posC = body.posC;
    if (typeof body.shortMenuSpeak === 'boolean') user.shortMenuSpeak = body.shortMenuSpeak;

    await user.save();
    res.json({ message: 'บันทึกสำเร็จ', money: user.money, pets: user.pets.length });
  } catch (err) {
    console.error('Save error:', err);
    res.status(500).json({ message: 'บันทึกไม่สำเร็จ' });
  }
});

module.exports = router;
