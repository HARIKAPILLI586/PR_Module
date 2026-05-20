import { Router } from 'express';
import { getItems } from '../controllers/prController';

const router = Router();
router.get('/items', getItems);

export default router;