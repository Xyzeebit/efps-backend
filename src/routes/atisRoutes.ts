import { Router } from 'express';
import { publishAtis, getLatestAtis } from '../controllers/atisController.js';
import { authenticate, requireDepartment } from '../middleware/auth.js';

const router = Router();

router.get('/latest', authenticate, getLatestAtis);
router.post('/broadcast', authenticate, requireDepartment('ATIS'), publishAtis);

export default router;
