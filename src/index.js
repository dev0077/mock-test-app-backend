const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/database');
const authRoutes = require('./modules/auth/routes/authRoutes');
const userRoutes = require('./modules/user/routes/userRoutes');
const subjectRoutes = require('./modules/subjects/routes/subjectRoutes');
const examRoutes = require('./modules/exams/routes/examRoutes');
const paymentRoutes = require('./modules/payment/routes/paymentRoutes');
const adminRoutes = require('./modules/admin/routes/adminRoutes');
const { authenticateToken } = require('./middleware/auth');

const app = express();

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '10mb' })); // Increased limit for bulk question upload

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', authenticateToken, userRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/exams', examRoutes); // Added exams module
app.use('/api/payment', paymentRoutes);
app.use('/api/admin', adminRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 4000;

// Connect to database and start server
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}).catch(err => console.error('Database connection failed:', err));
