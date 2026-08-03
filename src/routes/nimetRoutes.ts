import { Router } from 'express';
import {
  updateWeather, getWeather, publishMetar,
  getMetar, issueSigmet, getSigmets,
} from '../controllers/nimetController.js';
import { authenticate, requireDepartment } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/weather', getWeather);
router.post('/weather', requireDepartment('NIMET'), updateWeather);
router.get('/metar', getMetar);
router.post('/metar', requireDepartment('NIMET'), publishMetar);
router.get('/sigmet', getSigmets);
router.post('/sigmet', requireDepartment('NIMET'), issueSigmet);

export default router;
