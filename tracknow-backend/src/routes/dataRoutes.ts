import express from 'express';
import { DataController } from '../controllers/dataController';

const router = express.Router();
router.get('/vendors', DataController.getVendors);
router.get('/locations', DataController.getLocations);
router.get('/subsidiaries', DataController.getSubsidiaries);
export default router;