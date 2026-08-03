import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { findUser, auditLogs, genId } from '../services/dataStore.js';
import { createError } from '../middleware/errorHandler.js';

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { department, userId, pin } = req.body;

    if (!department || !userId || !pin) {
      return next(createError('department, userId and pin are required', 400));
    }

    const user = await findUser(userId, department);

    if (!user || user.pin !== pin) {
      res.status(401).json({ error: 'Invalid Employee ID or Access PIN' });
      return;
    }

    if (user.status === 'SUSPENDED') {
      res.status(403).json({ error: 'Account is suspended. Please contact System Administrator.' });
      return;
    }

    const payload = { userId: user.id, department: user.department };
    const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '12h' });

    // Audit log
    auditLogs.unshift({
      id: genId('log'),
      category: 'AUTH',
      level: 'INFO',
      action: 'LOGIN',
      actor: user.id,
      department: user.department,
      details: `Successful login for ${user.name}`,
      timestamp: new Date().toISOString(),
    });

    const { pin: _pin, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user?.userId) return next(createError('Unauthorized', 401));
    const user = await findUser(req.user.userId);
    if (!user) return next(createError('User not found', 404));
    const { pin: _pin, ...safeUser } = user;
    res.json({ user: safeUser });
  } catch (err) {
    next(err);
  }
};

export const logout = (req: Request, res: Response): void => {
  // Audit log
  auditLogs.unshift({
    id: genId('log'),
    category: 'AUTH',
    level: 'INFO',
    action: 'LOGOUT',
    actor: req.user?.userId || 'unknown',
    department: req.user?.department,
    timestamp: new Date().toISOString(),
  });
  res.json({ message: 'Session terminated successfully' });
};
