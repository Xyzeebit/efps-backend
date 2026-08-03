import { Router } from 'express';
import { getUsers, createUser, updateUser, deleteUser } from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Staff administration endpoints
router.get('/users', getUsers);
router.post('/users', authenticate, createUser);
router.patch('/users/:id', authenticate, updateUser);
router.delete('/users/:id', authenticate, deleteUser);

export default router;
