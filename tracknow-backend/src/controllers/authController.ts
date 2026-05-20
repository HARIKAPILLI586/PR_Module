import { Request, Response } from 'express';
import jwt ,{ Secret, SignOptions }from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import { User } from '../models';
import logger from '../utils/logger';

/**
 * Authentication Controller for TrackNow PR System
 * 
 * Handles user login and JWT token generation
 * Integrates with your frontend AuthContext
 */

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  success: boolean;
  message: string;
  user?: any;
  token?: string;
}

export class AuthController {
  
  /**
   * User Login Endpoint
   * POST /api/v1/auth/login
   */
  public static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password }: LoginRequest = req.body;
      
      // Input validation
      if (!email || !password) {
        res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
        return;
      }

      logger.info('Login attempt', { email });

      // Find user by email
      const user = await User.findOne({
        where: { 
          email: email.toLowerCase(),
          isActive: true 
        }
      });

      if (!user) {
        logger.warn('Login failed - user not found', { email });
        res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
        return;
      }

      // Check if account is locked
      if (user.isLocked) {
        logger.warn('Login attempt on locked account', { email });
        res.status(401).json({
          success: false,
          message: 'Account is temporarily locked. Please try again later.'
        });
        return;
      }

      // For development/demo - allow simple password or hash verification
      let passwordValid = false;
      
      if (user.passwordHash) {
        // Verify hashed password
        passwordValid = await bcryptjs.compare(password, user.passwordHash);
      } else {
        // For development - allow simple demo passwords
        const demoPasswords = {
          'john.doe@company.com': 'employee123',
          'jane.manager@company.com': 'approver123',
          'admin.user@company.com': 'admin123'
        };
        passwordValid = (demoPasswords as Record<string, string>)[email.toLowerCase()] === password;

      }

      if (!passwordValid) {
        // Record failed login attempt
        await user.recordFailedLogin();
        
        logger.warn('Login failed - invalid password', { email });
        res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
        return;
      }

      // Successful login - record it
      await user.recordLogin();

      const payload = {
          userId: user.id,
          employeeId: user.employeeId,
          email: user.email,
          role: user.role,
          isApprover: user.isApprover
      };

      const secret: Secret = process.env.JWT_SECRET || "your_jwt_secret";

      const expiresIn = (process.env.JWT_EXPIRES_IN as unknown as number) || "24h";
      // Generate JWT token
      const token = jwt.sign(payload, secret, { expiresIn });

      logger.info('Login successful', { 
        userId: user.id, 
        email: user.email,
        role: user.role 
      });

      const response: LoginResponse = {
        success: true,
        message: 'Login successful',
        user: user.toSafeJSON(),
        token: token
      };

      res.json(response);

    } catch (error) {
      logger.error('Login error', {
        error: error.message,
        stack: error.stack
      });

      res.status(500).json({
        success: false,
        message: 'Internal server error during login'
      });
    }
  }

  /**
   * Get Current User Profile
   * GET /api/v1/auth/profile
   * Requires authentication middleware
   */
  public static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      // User info comes from auth middleware
      const userId = (req as any).user?.userId;
      
      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      const user = await User.findByPk(userId);
      
      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found'
        });
        return;
      }

      res.json({
        success: true,
        user: user.toSafeJSON()
      });

    } catch (error) {
      logger.error('Get profile error', {
        error: error.message,
        userId: (req as any).user?.userId
      });

      res.status(500).json({
        success: false,
        message: 'Error retrieving user profile'
      });
    }
  }

  /**
   * Logout Endpoint (optional - mainly for logging)
   * POST /api/v1/auth/logout
   */
  public static async logout(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      
      if (userId) {
        logger.info('User logout', { userId });
      }

      res.json({
        success: true,
        message: 'Logged out successfully'
      });

    } catch (error) {
      logger.error('Logout error', {
        error: error.message
      });

      res.status(500).json({
        success: false,
        message: 'Error during logout'
      });
    }
  }
}
