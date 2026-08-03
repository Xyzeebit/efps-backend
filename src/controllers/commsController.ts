import { Request, Response, NextFunction } from 'express';
import * as store from '../services/dataStore.js';
import { broadcast } from '../services/websocketService.js';
import { RadioFrequency, CommIncident, FrequencyStatus } from '../types/index.js';
import { createError } from '../middleware/errorHandler.js';

export const getFrequencies = (_req: Request, res: Response): void => {
  res.json(store.frequencies);
};

export const createFrequency = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { name, frequency, type, department } = req.body;
    if (!name || !frequency || !type || !department) {
      return next(createError('name, frequency, type, and department are required', 400));
    }

    const newFreq: RadioFrequency = {
      id: store.genId('freq'),
      name,
      frequency,
      type,
      department,
      status: 'ACTIVE',
      updatedAt: new Date().toISOString(),
    };

    store.frequencies.push(newFreq);
    broadcast('AEROCOMMS_STATUS', { action: 'FREQUENCY_ADDED', frequency: newFreq });
    res.status(201).json(newFreq);
  } catch (err) {
    next(err);
  }
};

export const updateFrequency = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { id } = req.params;
    const { status } = req.body as { status: FrequencyStatus };

    const idx = store.frequencies.findIndex((f) => f.id === id);
    if (idx === -1) return next(createError('Frequency not found', 404));

    store.frequencies[idx] = { ...store.frequencies[idx], status, updatedAt: new Date().toISOString() };
    broadcast('AEROCOMMS_STATUS', { action: 'STATUS_CHANGED', id, status });

    res.json(store.frequencies[idx]);
  } catch (err) {
    next(err);
  }
};

export const logIncident = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { frequencyId, description, severity } = req.body;
    if (!description || !severity) {
      return next(createError('description and severity are required', 400));
    }

    const incident: CommIncident = {
      id: store.genId('inc'),
      frequencyId,
      description,
      severity: severity || 'LOW',
      loggedBy: req.user?.userId || 'UNKNOWN',
      loggedAt: new Date().toISOString(),
    };

    store.commIncidents.push(incident);
    res.status(201).json(incident);
  } catch (err) {
    next(err);
  }
};

export const getIncidents = (_req: Request, res: Response): void => {
  res.json(store.commIncidents);
};
