import { Router } from 'express';
import {
  getFlights, createFlight, updateFlightStatus,
  updateFlightSector, deleteFlight,
} from '../controllers/flightController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', getFlights);
router.post('/', createFlight);
router.patch('/:id/status', updateFlightStatus);
router.patch('/:id/sector', updateFlightSector);
router.delete('/:id', deleteFlight);

export default router;
