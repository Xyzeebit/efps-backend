import { Request, Response, NextFunction } from 'express';
import * as store from '../services/dataStore.js';
import { broadcast } from '../services/websocketService.js';
import { AtisBroadcast } from '../types/index.js';

export const publishAtis = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { atisCode, runway, windDirection, windSpeed, temperature, qnh, visibility, remarks } = req.body;

    if (!atisCode || !qnh) {
      res.status(400).json({ error: 'atisCode and qnh are required' });
      return;
    }

    const newAtis: AtisBroadcast = {
      id: store.genId('atis'),
      atisCode,
      runway: runway || store.latestAtis.runway,
      windDirection: Number(windDirection),
      windSpeed: Number(windSpeed),
      temperature: Number(temperature),
      qnh: Number(qnh),
      visibility: visibility || '10 KM',
      remarks: remarks || '',
      issuedAt: new Date().toISOString(),
    };

    store.setLatestAtis(newAtis);

    broadcast('ATIS_BROADCAST', {
      atisCode: newAtis.atisCode,
      qnh: newAtis.qnh,
      windDirection: newAtis.windDirection,
      windSpeed: newAtis.windSpeed,
      runway: newAtis.runway,
      issuedAt: newAtis.issuedAt,
    });

    res.json(newAtis);
  } catch (err) {
    next(err);
  }
};

export const getLatestAtis = (_req: Request, res: Response): void => {
  res.json(store.latestAtis);
};
