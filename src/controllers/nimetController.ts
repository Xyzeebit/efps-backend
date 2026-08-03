import { Request, Response, NextFunction } from 'express';
import * as store from '../services/dataStore.js';
import { broadcast } from '../services/websocketService.js';
import { SigmetData, MetarData, WeatherData } from '../types/index.js';

export const updateWeather = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { windDirection, windSpeed, temperature, dewPoint, qnh, visibility, cloudBase } = req.body;

    const updated: WeatherData = {
      windDirection: Number(windDirection ?? store.currentWeather.windDirection),
      windSpeed: Number(windSpeed ?? store.currentWeather.windSpeed),
      temperature: Number(temperature ?? store.currentWeather.temperature),
      dewPoint: Number(dewPoint ?? store.currentWeather.dewPoint),
      qnh: Number(qnh ?? store.currentWeather.qnh),
      visibility: visibility || store.currentWeather.visibility,
      cloudBase: cloudBase || store.currentWeather.cloudBase,
      updatedAt: new Date().toISOString(),
    };

    store.setCurrentWeather(updated);

    broadcast('WEATHER_UPDATED', updated);
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const getWeather = (_req: Request, res: Response): void => {
  res.json(store.currentWeather);
};

export const publishMetar = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { metar } = req.body;
    if (!metar) { res.status(400).json({ error: 'metar string is required' }); return; }

    const updated: MetarData = { metar, publishedAt: new Date().toISOString() };
    store.setCurrentMetar(updated);

    broadcast('WEATHER_UPDATED', { type: 'METAR', ...updated });
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const getMetar = (_req: Request, res: Response): void => {
  res.json(store.currentMetar);
};

export const issueSigmet = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { phenomenon, severity, details } = req.body;
    if (!phenomenon || !severity || !details) {
      res.status(400).json({ error: 'phenomenon, severity, and details are required' });
      return;
    }

    const sigmet: SigmetData = {
      id: store.genId('sigmet'),
      phenomenon,
      severity,
      details,
      issuedAt: new Date().toISOString(),
    };

    store.sigmets.push(sigmet);

    broadcast('WEATHER_SIGMET', { severity: sigmet.severity, phenomenon: sigmet.phenomenon, details: sigmet.details });
    res.status(201).json(sigmet);
  } catch (err) {
    next(err);
  }
};

export const getSigmets = (_req: Request, res: Response): void => {
  res.json(store.sigmets);
};
