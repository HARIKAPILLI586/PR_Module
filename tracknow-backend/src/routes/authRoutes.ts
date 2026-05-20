import express from 'express';
import { AuthController } from '../controllers/authController';
import { AuthMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Authentication routes
router.post('/login', AuthController.login);
router.get('/profile', AuthMiddleware.authenticate, AuthController.getProfile);
router.post('/logout', AuthMiddleware.authenticate, AuthController.logout);

export default router;
