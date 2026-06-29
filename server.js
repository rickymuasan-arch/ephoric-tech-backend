const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

// ⚠️ IMPORTANT: Replace this with your REAL MongoDB connection string
// Your password must be inside the string, not <db_password>
const MONGODB_URI = 'mongodb+srv://rickymuasan_db_user:4gf7ehcX@aviora.bqkwlzz.mongodb.net/?retryWrites=true&w=majority&appName=Aviora';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  projects: { type: Array, default: [] },
  invoices: { type: Array, default: [] },
  tickets: { type: Array, default: [] },
  consents: { type: Object, default: {} }
});

const User = mongoose.model('User', userSchema);

// ========== API ROUTES ==========

// Signup
app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, phone, password, consents } = req.body;
    
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      consents,
      projects: [],
      invoices: [],
      tickets: []
    });
    
    await user.save();
    res.json({ success: true, message: 'Account created successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ userId: user._id }, 'aviora_secret_key', { expiresIn: '7d' });
    
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        createdAt: user.createdAt,
        projects: user.projects,
        invoices: user.invoices,
        tickets: user.tickets
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user data
app.get('/api/user/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user profile
app.put('/api/user/:userId', async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    const updateData = { name, phone };
    
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }
    
    const user = await User.findByIdAndUpdate(req.params.userId, updateData, { new: true });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add project
app.post('/api/user/:userId/projects', async (req, res) => {
  try {
    const { name, status, description } = req.body;
    const user = await User.findById(req.params.userId);
    
    user.projects.push({
      id: 'PROJ-' + Date.now(),
      name,
      status,
      description,
      createdAt: new Date()
    });
    
    await user.save();
    res.json({ success: true, projects: user.projects });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete project
app.delete('/api/user/:userId/projects/:projectId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    user.projects = user.projects.filter(p => p.id !== req.params.projectId);
    await user.save();
    res.json({ success: true, projects: user.projects });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add support ticket
app.post('/api/user/:userId/tickets', async (req, res) => {
  try {
    const { subject, message } = req.body;
    const user = await User.findById(req.params.userId);
    
    user.tickets.push({
      id: 'TKT-' + Date.now(),
      subject,
      message,
      status: 'open',
      createdAt: new Date()
    });
    
    await user.save();
    res.json({ success: true, tickets: user.tickets });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Aviora backend running on port ${PORT}`);
  console.log(`📍 API available at http://localhost:${PORT}`);
});