/**
 * Express Application Configuration
 * Phase 4B - Added question routes
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();

// =====================================================
// MIDDLEWARE CONFIGURATION
// =====================================================

// Security Headers
app.use(helmet());

// CORS Configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);


// =====================================================
// RATE LIMITING
// =====================================================

// Global limiter — applied to all routes
// Uses values from .env (RATE_LIMIT_WINDOW_MS=900000, RATE_LIMIT_MAX_REQUESTS=100)
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: true,  // Return rate limit info in RateLimit-* headers
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

// Strict limiter — only for login and register
// 10 attempts per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});

// Monitoring limiter — proctoring events / snapshots
// 60 events per minute per IP is generous for legitimate use,
// but blocks a candidate trying to flood the logs table
const monitoringLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many monitoring events. Please slow down.',
  },
});

app.use(globalLimiter);


// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP Request Logger (only in development)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Serve static files for snapshots
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// =====================================================
// ROUTES
// =====================================================

// Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'TalentProctor API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: '1.0.0',
  });
});

// Authentication Routes
// authLimiter applied specifically to login and register only
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/org',  require('./routes/orgRoutes'));

// User Management Routes (Admin only)
app.use('/api/users', require('./routes/userRoutes'));

// Test Management Routes (Admin, Recruiter)
app.use('/api/tests', require('./routes/testRoutes'));

// Question Management Routes (Admin, Recruiter)
app.use('/api/questions', require('./routes/questionRoutes'));

// Section Routes (nested under tests + standalone)
const sectionRoutes = require('./routes/sectionRoutes');
app.use('/api/tests', sectionRoutes.nested);
app.use('/api/sections', sectionRoutes.standalone);

// Candidate Routes
app.use('/api', require('./routes/candidateRoutes'));

// Exam Routes
app.use('/api/exam', require('./routes/examRoutes'));

// Monitoring Routes
app.use('/api/monitoring', monitoringLimiter, require('./routes/monitoringRoutes'));

// Report Routes
app.use('/api/reports', require('./routes/reportsRoutes'));

// Code Execution Routes
app.use('/api/execution', require('./routes/executionRoutes'));

// =====================================================
// ERROR HANDLING
// =====================================================

// 404 Handler - Route Not Found
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);

  // Default error status
  const statusCode = err.statusCode || 500;

  // Development vs Production error response
  const errorResponse = {
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      error: err,
    }),
  };

  res.status(statusCode).json(errorResponse);
});

module.exports = app;