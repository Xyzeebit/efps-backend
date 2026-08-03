import { Router } from 'express';
import {
  getFrequencies, createFrequency, updateFrequency,
  logIncident, getIncidents,
} from '../controllers/commsController.js';
import { authenticate, requireDepartment } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/frequencies', getFrequencies);
router.post('/frequencies', requireDepartment('AEROCOMMS'), createFrequency);
router.patch('/frequencies/:id', requireDepartment('AEROCOMMS'), updateFrequency);
router.get('/incidents', getIncidents);
router.post('/incidents', requireDepartment('AEROCOMMS'), logIncident);

export default router;
