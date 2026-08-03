import { Request, Response, NextFunction } from 'express';
import * as store from '../services/dataStore.js';
import { SystemAlert, AuditLog, AlertLevel, LogCategory, LogLevel } from '../types/index.js';
import { createError } from '../middleware/errorHandler.js';

// ─── Alerts ───────────────────────────────────────────────────────────────────
export const getAlerts = (_req: Request, res: Response): void => {
  res.json(store.systemAlerts);
};

export const createAlert = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { level, title, message, department } = req.body;
    if (!level || !title || !message) {
      return next(createError('level, title, and message are required', 400));
    }

    const alert: SystemAlert = {
      id: store.genId('alert'),
      level: level as AlertLevel,
      title,
      message,
      department,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    store.systemAlerts.unshift(alert);
    res.status(201).json(alert);
  } catch (err) {
    next(err);
  }
};

export const markAlertRead = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { id } = req.params;
    const idx = store.systemAlerts.findIndex((a) => a.id === id);
    if (idx === -1) return next(createError('Alert not found', 404));

    store.systemAlerts[idx].isRead = true;
    res.json(store.systemAlerts[idx]);
  } catch (err) {
    next(err);
  }
};

// ─── Logs ─────────────────────────────────────────────────────────────────────
export const getLogs = (req: Request, res: Response): void => {
  const { category, level, startDate, endDate } = req.query;
  let logs = [...store.auditLogs];

  if (category) logs = logs.filter((l) => l.category === category);
  if (level) logs = logs.filter((l) => l.level === level);
  if (startDate) logs = logs.filter((l) => l.timestamp >= (startDate as string));
  if (endDate) logs = logs.filter((l) => l.timestamp <= (endDate as string));

  res.json(logs);
};

export const createLog = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { category, level, action, details } = req.body;
    if (!category || !level || !action) {
      return next(createError('category, level, and action are required', 400));
    }

    const log: AuditLog = {
      id: store.genId('log'),
      category: category as LogCategory,
      level: level as LogLevel,
      action,
      actor: req.user?.userId || 'SYSTEM',
      department: req.user?.department,
      details,
      timestamp: new Date().toISOString(),
    };

    store.auditLogs.unshift(log);
    res.status(201).json(log);
  } catch (err) {
    next(err);
  }
};
