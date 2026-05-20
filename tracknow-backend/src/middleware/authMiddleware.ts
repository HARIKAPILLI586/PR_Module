import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models';
import sequelize from '../config/database';
import logger from '../utils/logger';

/**
 * JWT Authentication Middleware
 * 
 * Verifies JWT tokens and adds user information to requests
 * Used to protect API endpoints that require authentication
 */

interface JWTPayload {
  userId: number;
  employeeId: string;
  email: string;
  role: string;
  department: string;
  iat: number;
  exp: number;
  name :string;
  isApprover?: boolean;
}

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number;
        employeeId: string;
        email: string;
        role: string;
        name :string;
        department?:string;
        userRecord?: any;
        isApprover?: boolean;
      }
    }
  }
}

export class AuthMiddleware {
  
  /**
   * Verify JWT Token and add user to request
   */
  public static async authenticate(
    req: Request, 
    res: Response, 
    next: NextFunction
  ): Promise<void> {
    try {
      console.log('🚪 Auth middleware hit for:', req.method, req.path);
      
      // Get token from Authorization header
      const authHeader = req.headers.authorization;
      console.log('🔐 Auth header:', authHeader ? authHeader.substring(0, 20) + '...' : 'MISSING');
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        console.log('❌ Auth header missing or invalid');
        res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
        return;
      }

      const token = authHeader.substring(7); // Remove 'Bearer ' prefix
      console.log('🔐 Verifying token:', token.substring(0, 30) + '...');

      // Verify JWT token
      const decoded = jwt.verify(
        token, 
        process.env.JWT_SECRET || 'your_jwt_secret'
      ) as JWTPayload;
      
      console.log('✅ Token decoded successfully:', { userId: decoded.userId, email: decoded.email, role: decoded.role });

    // Fetch user from database without depending on a specific column mapping.
    const [rows] = await sequelize.query(
      'SELECT * FROM users WHERE id = :id LIMIT 1',
      {
        replacements: { id: decoded.userId }
      }
    );

    const dbUser = (rows as Record<string, any>[])[0];

    if (!dbUser) {
      res.status(401).json({
        success: false,
        message: 'User not found'
      });
      return;
    }
      // SIMPLIFIED: Skip database check for now, just use JWT data
      req.user = {
        userId: decoded.userId,
        employeeId: decoded.employeeId,
        email: decoded.email,
        role: decoded.role,
        department:decoded.department,
        userRecord: dbUser,
        name:  dbUser.name || `${dbUser.firstName || dbUser.first_name || ''} ${dbUser.lastName || dbUser.last_name || ''}`.trim(),
        isApprover: dbUser.isApprover ?? dbUser.is_approver ?? false
      };

      console.log('✅ Auth successful for user:', decoded.email);
      next();

    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        logger.warn('Invalid JWT token', {
          error: error.message,
          endpoint: req.path
        });

        res.status(401).json({
          success: false,
          message: 'Invalid access token'
        });
        return;
      }

      if (error.name === 'TokenExpiredError') {
        logger.warn('Expired JWT token', {
          endpoint: req.path
        });

        res.status(401).json({
          success: false,
          message: 'Access token expired'
        });
        return;
      }

      logger.error('Authentication middleware error', {
        error: error.message,
        stack: error.stack,
        endpoint: req.path
      });

      res.status(500).json({
        success: false,
        message: 'Authentication error'
      });
    }
  }

  /**
   * Role-based authorization middleware
   */
  public static requireRole(allowedRoles: string[]) {
    return (req: Request, res: Response, next: NextFunction): void => {
      try {
        const userRole = req.user?.role;

        if (!userRole) {
          res.status(401).json({
            success: false,
            message: 'Authentication required'
          });
          return;
        }

        if (!allowedRoles.includes(userRole)) {
          logger.warn('Insufficient permissions', {
            userId: req.user?.userId,
            userRole: userRole,
            requiredRoles: allowedRoles,
            endpoint: req.path
          });

          res.status(403).json({
            success: false,
            message: 'Insufficient permissions'
          });
          return;
        }

        next();

      } catch (error) {
        logger.error('Role authorization error', {
          error: error.message,
          endpoint: req.path
        });

        res.status(500).json({
          success: false,
          message: 'Authorization error'
        });
      }
    };
  }

  /**
   * Approver role requirement
   */
  public static requireApprover = AuthMiddleware.requireRole(['Department Head','BUYER','Financial Manager','CFO','CEO']);

  /**
   * Admin role requirement
   */
  public static requireAdmin = AuthMiddleware.requireRole(['ADMIN']);
}
