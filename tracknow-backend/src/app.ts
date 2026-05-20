import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import departmentRoutes from './routes/departmentRoutes';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import prRoutes from './routes/prRoutes';
import itemRoutes from './routes/itemRoutes';
import User  from './models/User';
import bcryptjs from 'bcryptjs';
import dataRoutes from './routes/dataRoutes';
import sequelize from './config/database';


// Load environment variables
dotenv.config();

const app = express();

// Security middleware - Safari-friendly
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
}));

// Additional Safari-specific headers
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Origin', req.headers.origin);
  res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin,X-Requested-With,Content-Type,Accept,Authorization');
  
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// CORS configuration for the React app - Safari-friendly
app.use(cors({
  origin: [
    'http://localhost:4201',
    'http://127.0.0.1:4201',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With', 
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers'
  ],
  exposedHeaders: ['Content-Length', 'X-Foo', 'X-Bar'],
  optionsSuccessStatus: 200,
  preflightContinue: false
}));

// Rate limiting - disabled for development
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 1000, // increased limit for development
//   message: {
//     error: 'Too many requests from this IP, please try again later.'
//   }
// });
// app.use('/api/', limiter); // Disabled for development

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'TrackNow PR Smart Hub',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// API base route
app.get('/api/v1', (req, res) => {
  res.json({
    service: 'TrackNow PR Smart Hub API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      auth: '/api/v1/auth',
      pr: '/api/v1/pr',
      health: '/health'
    },
    timestamp: new Date().toISOString()
  });
});

// Debug route to test headers
app.get('/api/v1/debug/headers', (req, res) => {
  console.log('📋 Debug headers:', req.headers);
  res.json({
    headers: req.headers,
    authorization: req.headers.authorization
  });
});


// Debug route removed to fix server crash

// Temporary mock login endpoint
app.post('/api/v1/auth/login', async (req, res) => {
  console.log('🔐 Login attempt:', req.body);
  
  const { email, password } = req.body;
   try {
    // 1. Find user by email without assuming a specific legacy column layout
    const [rows] = await sequelize.query(
      'SELECT * FROM users WHERE email = :email LIMIT 1',
      {
        replacements: { email: email.toLowerCase() }
      }
    );

    const user = (rows as Record<string, any>[])[0];

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 2. Verify password
    let passwordValid = false;

    const passwordHash = user.passwordHash || user.password_hash;

    if (passwordHash) {
      // hashed password check
      passwordValid = await bcryptjs.compare(password, passwordHash);
      console.log('passwordValid',passwordValid);
    }

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 3. Create JWT
    const token = jwt.sign(
      {
        userId: user.id,
        employeeId: user.employeeId || user.employee_id,
        email: user.email,
        role: user.role,
        department: user.department,
        isApprover: user.isApprover ?? user.is_approver
      },
      process.env.JWT_SECRET || 'your_jwt_secret',
      { expiresIn: '24h' }
    );

    // 4. Respond with real user data
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        employeeId: user.employeeId || user.employee_id,
        name: user.name || `${user.firstName || user.first_name || ''} ${user.lastName || user.last_name || ''}`.trim(),
        email: user.email,
        role: user.role,
        department: user.department,
        location: user.locationName || user.location_name,
        subsidiary: user.subsidiaryName || user.subsidiary_name,
        isApprover: user.isApprover ?? user.is_approver

      }
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }

});

/**
 * Production API Routes
 * All mock data and test endpoints have been removed for production deployment
 */

// REAL API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/pr',  prRoutes);
app.use('/api/v1/departments', departmentRoutes);
app.use('/api/v1', itemRoutes); 
app.use('/api/v1/data', dataRoutes); 

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Global error handler:', err);
  
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
    timestamp: new Date().toISOString()
  });
});

export default app;
