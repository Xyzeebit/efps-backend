import { Request, Response, NextFunction } from 'express';
import { getAllFlights, saveFlight, deleteFlightDb, genId } from '../services/dataStore.js';
import { broadcast } from '../services/websocketService.js';
import { FlightStripData, FlightSector, FlightStatus } from '../types/index.js';
import { createError } from '../middleware/errorHandler.js';

export const getFlights = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let result = await getAllFlights();
    const { sector, type, status } = req.query;

    if (sector) result = result.filter((f) => f.sector === sector);
    if (type) result = result.filter((f) => f.type === type);
    if (status) result = result.filter((f) => f.status === status);

    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const createFlight = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const {
      type, sector, callsign, aircraft, regmarking, squawk,
      from, fromName, destination, destName, flightlevel,
      runway, passengers, crew, endurance, etd, remark,
    } = req.body;

    if (!callsign || !type || !aircraft) {
      return next(createError('callsign, type, and aircraft are required', 400));
    }

    const newFlight: FlightStripData = {
      id: genId('dep'),
      type: type || 'DEPARTURE',
      sector: sector || 'CLEARANCE',
      status: 'PENDING',
      callsign,
      aircraft,
      regmarking: regmarking || '',
      squawk: squawk || '0000',
      from: from || '',
      fromName: fromName || '',
      destination: destination || '',
      destName: destName || '',
      flightlevel: Number(flightlevel) || 0,
      runway: runway || '',
      passengers: Number(passengers) || 0,
      crew: Number(crew) || 0,
      endurance: endurance || '',
      etd: etd || '',
      remark,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveFlight(newFlight);
    broadcast('FLIGHT_STRIP_UPDATED', { id: newFlight.id, action: 'CREATED', strip: newFlight });

    res.status(201).json(newFlight);
  } catch (err) {
    next(err);
  }
};

export const updateFlightStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body as { status: FlightStatus };

    const flightsList = await getAllFlights();
    const flight = flightsList.find((f) => f.id === id);
    if (!flight) return next(createError('Flight strip not found', 404));

    const updated = { ...flight, status, updatedAt: new Date().toISOString() };
    await saveFlight(updated);
    broadcast('FLIGHT_STRIP_UPDATED', { id, status, sector: updated.sector, strip: updated });

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const updateFlightSector = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { sector } = req.body as { sector: FlightSector };

    const flightsList = await getAllFlights();
    const flight = flightsList.find((f) => f.id === id);
    if (!flight) return next(createError('Flight strip not found', 404));

    const updated = { ...flight, sector, updatedAt: new Date().toISOString() };
    await saveFlight(updated);
    broadcast('FLIGHT_STRIP_UPDATED', { id, status: updated.status, sector, strip: updated });

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteFlight = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const success = await deleteFlightDb(id);
    if (!success) return next(createError('Flight strip not found', 404));

    broadcast('FLIGHT_STRIP_UPDATED', { id, action: 'DELETED' });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
