import express from 'express';
import { PRController } from '../controllers/prController';
import { AuthMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// All PR routes require authentication
router.use(AuthMiddleware.authenticate);

// PR management routes
router.post('/create', PRController.createPR);
router.get('/list', PRController.listPRs);

// Approver routes (must come before /:id)
router.get('/pending', PRController.getPendingPRs);
router.get('/approved', PRController.getApprovedPRs);
router.get('/stats/approver', PRController.getApproverStats);

// Employee routes
router.get('/employee/:employeeId', PRController.getEmployeePRs);
router.get('/stats/employee/:employeeId', PRController.getEmployeeStats);
router.post('/:id/update', PRController.updatePR);

// Generic routes (must come last)
router.get('/:id', PRController.getPR);
router.post('/:id/approve', PRController.approvePR);
router.post('/:id/reject', PRController.rejectPR);

export default router;
