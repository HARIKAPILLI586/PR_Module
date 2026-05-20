import express from 'express';
import { NetSuiteController } from '../controllers/netsuiteController';

const router = express.Router();

router.get('/departments', NetSuiteController.getDepartments);
router.post('/send-pr', NetSuiteController.sendPR);

export default router;