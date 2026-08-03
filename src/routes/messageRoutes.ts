import { Router } from 'express';
import { getThreads, createThread, replyToThread, archiveThread } from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/threads', getThreads);
router.post('/threads', createThread);
router.post('/threads/:id/reply', replyToThread);
router.patch('/threads/:id/archive', archiveThread);

export default router;
