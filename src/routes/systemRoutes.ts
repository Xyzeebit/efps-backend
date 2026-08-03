import { Router } from 'express';
import {
  getAlerts, createAlert, markAlertRead,
  getLogs, createLog,
} from '../controllers/systemController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/alerts', getAlerts);
router.post('/alerts', createAlert);
router.patch('/alerts/:id/read', markAlertRead);

router.get('/logs', getLogs);
router.post('/logs', createLog);

export default router;
