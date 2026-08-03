import {
  AuthUser,
  FlightStripData,
  AtisBroadcast,
  WeatherData,
  MetarData,
  SigmetData,
  RadioFrequency,
  CommIncident,
  MessageThread,
  SystemAlert,
  AuditLog,
} from '../types/index.js';
import { query } from '../db/db.js';

// ─── Helper ───────────────────────────────────────────────────────────────────
const now = () => new Date().toISOString();
let _idCounter = 1000;
export const genId = (prefix = 'id') => `${prefix}-${++_idCounter}`;

// ─── Initial Users ─────────────────────────────────────────────────────────────
export const users: AuthUser[] = [
  { id: 'TWR01', name: 'Alice Tan', role: 'Tower Controller', department: 'TWR', initials: 'AT', pin: '1234', status: 'ACTIVE' },
  { id: 'TWR02', name: 'Ben Okoro', role: 'Ground Controller', department: 'TWR', initials: 'BO', pin: '1234', status: 'ACTIVE' },
  { id: 'ATIS01', name: 'Clara Osei', role: 'ATIS Officer', department: 'ATIS', initials: 'CO', pin: '5678', status: 'ACTIVE' },
  { id: 'ATIS02', name: 'David Musa', role: 'Flight Planner', department: 'ATIS', initials: 'DM', pin: '5678', status: 'ACTIVE' },
  { id: 'NIMET01', name: 'Emeka Eze', role: 'Met Officer', department: 'NIMET', initials: 'EE', pin: '9012', status: 'ACTIVE' },
  { id: 'NIMET02', name: 'Fatima Bello', role: 'Senior Meteorologist', department: 'NIMET', initials: 'FB', pin: '9012', status: 'ACTIVE' },
  { id: 'AERO01', name: 'Grace Adeyemi', role: 'Comms Engineer', department: 'AEROCOMMS', initials: 'GA', pin: '3456', status: 'ACTIVE' },
  { id: 'AERO02', name: 'Henry Nwosu', role: 'RF Technician', department: 'AEROCOMMS', initials: 'HN', pin: '3456', status: 'ACTIVE' },
  { id: 'ADMIN01', name: 'System Administrator', role: 'System Admin', department: 'ADMIN', initials: 'SA', pin: '1234', status: 'ACTIVE' },
];

export async function getAllUsers(): Promise<AuthUser[]> {
  try {
    const res = await query(`SELECT id, name, role, department, initials, pin, status, created_at as "createdAt" FROM users ORDER BY id ASC;`);
    if (res.rows.length > 0) return res.rows;
    return users;
  } catch {
    return users;
  }
}

export async function findUser(id: string, department?: string): Promise<AuthUser | undefined> {
  try {
    let sql = `SELECT id, name, role, department, initials, pin, status FROM users WHERE UPPER(id) = UPPER($1)`;
    const params: any[] = [id];
    if (department) {
      sql += ` AND department = $2`;
      params.push(department);
    }
    const res = await query(sql, params);
    if (res.rows.length > 0) return res.rows[0];
    return users.find((u) => u.id.toUpperCase() === id.toUpperCase() && (!department || u.department === department));
  } catch {
    return users.find((u) => u.id.toUpperCase() === id.toUpperCase() && (!department || u.department === department));
  }
}

export async function saveUser(user: AuthUser): Promise<AuthUser> {
  try {
    const res = await query(
      `INSERT INTO users (id, name, role, department, initials, pin, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE
       SET name = EXCLUDED.name, role = EXCLUDED.role, department = EXCLUDED.department,
           initials = EXCLUDED.initials, pin = EXCLUDED.pin, status = EXCLUDED.status, updated_at = NOW()
       RETURNING id, name, role, department, initials, pin, status;`,
      [user.id, user.name, user.role, user.department, user.initials, user.pin, user.status || 'ACTIVE']
    );
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) users[idx] = res.rows[0];
    else users.push(res.rows[0]);
    return res.rows[0];
  } catch {
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) users[idx] = user;
    else users.push(user);
    return user;
  }
}

export async function deleteUserDb(id: string): Promise<boolean> {
  try {
    await query(`DELETE FROM users WHERE id = $1;`, [id]);
    const idx = users.findIndex((u) => u.id === id);
    if (idx >= 0) users.splice(idx, 1);
    return true;
  } catch {
    const idx = users.findIndex((u) => u.id === id);
    if (idx >= 0) {
      users.splice(idx, 1);
      return true;
    }
    return false;
  }
}

// ─── Initial Flights ─────────────────────────────────────────────────────────
export const flights: FlightStripData[] = [
  {
    id: 'dep-1', type: 'DEPARTURE', sector: 'CLEARANCE', status: 'PENDING',
    callsign: 'AIW305', aircraft: 'B737', regmarking: '5N-BBA', squawk: '0412',
    from: 'DNMM', fromName: 'LAGOS', destination: 'DNAA', destName: 'ABUJA',
    flightlevel: 320, runway: '18R', passengers: 128, crew: 6,
    endurance: '03:15', etd: '08:30Z', remark: 'VIP ONBOARD',
    createdAt: now(), updatedAt: now(),
  },
  {
    id: 'dep-2', type: 'DEPARTURE', sector: 'GROUND', status: 'PUSH',
    callsign: 'DAN402', aircraft: 'A320', regmarking: '5N-MJP', squawk: '0513',
    from: 'DNMM', fromName: 'LAGOS', destination: 'DNKN', destName: 'KANO',
    flightlevel: 280, runway: '18L', passengers: 156, crew: 6,
    endurance: '04:00', etd: '09:00Z',
    createdAt: now(), updatedAt: now(),
  },
  {
    id: 'arr-1', type: 'ARRIVAL', sector: 'APPROACH', status: 'ESTABLISH',
    callsign: 'QTR741', aircraft: 'B777', regmarking: 'A7-BBH', squawk: '1234',
    from: 'OTBD', fromName: 'DOHA', destination: 'DNMM', destName: 'LAGOS',
    flightlevel: 110, runway: '36L', passengers: 287, crew: 14,
    endurance: '01:30', etd: '07:45Z',
    createdAt: now(), updatedAt: now(),
  },
  {
    id: 'arr-2', type: 'ARRIVAL', sector: 'TOWER', status: 'ESTABLISH',
    callsign: 'EAL131', aircraft: 'A330', regmarking: '5Y-KQZ', squawk: '5600',
    from: 'HKJK', fromName: 'NAIROBI', destination: 'DNMM', destName: 'LAGOS',
    flightlevel: 60, runway: '36R', passengers: 224, crew: 10,
    endurance: '02:00', etd: '08:10Z',
    createdAt: now(), updatedAt: now(),
  },
];

export async function getAllFlights(): Promise<FlightStripData[]> {
  try {
    const res = await query(`
      SELECT id, type, sector, status, callsign, aircraft, regmarking, squawk,
             from_code as "from", from_name as "fromName", destination, dest_name as "destName",
             flightlevel, runway, passengers, crew, endurance, etd, remark, date, rlce,
             est_points as "estPoints", est_freq as "estFreq", estdct, eta,
             cleared_altitude as "clearedAltitude", approach_type as "approachType",
             cleared_descent as "clearedDescent", release_time as "releaseTime",
             created_at as "createdAt", updated_at as "updatedAt"
      FROM flights ORDER BY updated_at DESC;
    `);
    if (res.rows.length > 0) return res.rows;
    return flights;
  } catch {
    return flights;
  }
}

export async function saveFlight(flight: FlightStripData): Promise<FlightStripData> {
  try {
    await query(
      `INSERT INTO flights (
        id, type, sector, status, callsign, aircraft, regmarking, squawk,
        from_code, from_name, destination, dest_name, flightlevel, runway,
        passengers, crew, endurance, etd, remark, date, rlce, est_points, est_freq, estdct,
        eta, cleared_altitude, approach_type, cleared_descent, release_time, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29, NOW())
      ON CONFLICT (id) DO UPDATE SET
        type=EXCLUDED.type, sector=EXCLUDED.sector, status=EXCLUDED.status,
        callsign=EXCLUDED.callsign, aircraft=EXCLUDED.aircraft, regmarking=EXCLUDED.regmarking,
        squawk=EXCLUDED.squawk, from_code=EXCLUDED.from_code, from_name=EXCLUDED.from_name,
        destination=EXCLUDED.destination, dest_name=EXCLUDED.dest_name, flightlevel=EXCLUDED.flightlevel,
        runway=EXCLUDED.runway, passengers=EXCLUDED.passengers, crew=EXCLUDED.crew,
        endurance=EXCLUDED.endurance, etd=EXCLUDED.etd, remark=EXCLUDED.remark,
        updated_at=NOW();`,
      [
        flight.id, flight.type, flight.sector, flight.status, flight.callsign, flight.aircraft,
        flight.regmarking, flight.squawk, flight.from, flight.fromName, flight.destination,
        flight.destName, flight.flightlevel, flight.runway, flight.passengers || 0, flight.crew || 0,
        flight.endurance || '', flight.etd || '', flight.remark || '', flight.date || null,
        flight.rlce || null, flight.estPoints || null, flight.estFreq || null, flight.estdct || null,
        flight.eta || null, flight.clearedAltitude || null, flight.approachType || null,
        flight.clearedDescent || null, flight.releaseTime || null
      ]
    );
  } catch {}
  const idx = flights.findIndex((f) => f.id === flight.id);
  if (idx >= 0) flights[idx] = flight;
  else flights.push(flight);
  return flight;
}

export async function deleteFlightDb(id: string): Promise<boolean> {
  try {
    await query(`DELETE FROM flights WHERE id = $1;`, [id]);
  } catch {}
  const idx = flights.findIndex((f) => f.id === id);
  if (idx >= 0) {
    flights.splice(idx, 1);
    return true;
  }
  return false;
}

// ─── ATIS ─────────────────────────────────────────────────────────────────────
export let latestAtis: AtisBroadcast = {
  id: 'atis-1',
  atisCode: 'G',
  runway: '18R / 18L',
  windDirection: 170,
  windSpeed: 18,
  temperature: 23,
  qnh: 1013,
  visibility: '10 KM',
  remarks: 'NOSIG. BIRD ACTIVITY REPORTED IN VICINITY OF RWY 18R.',
  issuedAt: now(),
};

export function setLatestAtis(data: AtisBroadcast) {
  latestAtis = data;
}

// ─── Weather ─────────────────────────────────────────────────────────────────
export let currentWeather: WeatherData = {
  windDirection: 170,
  windSpeed: 18,
  temperature: 23,
  dewPoint: 18,
  qnh: 1013,
  visibility: '10 KM',
  cloudBase: 'FEW020 CB AT FL350',
  updatedAt: now(),
};

export function setCurrentWeather(data: WeatherData) {
  currentWeather = data;
}

export let currentMetar: MetarData = {
  metar: 'METAR DNMM 231800Z 17018KT 9999 FEW020 23/18 Q1013 NOSIG=',
  publishedAt: now(),
};

export function setCurrentMetar(data: MetarData) {
  currentMetar = data;
}

export const sigmets: SigmetData[] = [];

// ─── Radio Frequencies ────────────────────────────────────────────────────────
export const frequencies: RadioFrequency[] = [
  { id: 'freq-1', name: 'TWR Primary', frequency: '118.700', type: 'VHF', status: 'ACTIVE', department: 'TWR', updatedAt: now() },
  { id: 'freq-2', name: 'TWR Backup', frequency: '119.100', type: 'VHF', status: 'BACKUP', department: 'TWR', updatedAt: now() },
  { id: 'freq-3', name: 'GND Control', frequency: '121.700', type: 'VHF', status: 'ACTIVE', department: 'TWR', updatedAt: now() },
  { id: 'freq-4', name: 'ATIS Info', frequency: '126.250', type: 'VHF', status: 'ACTIVE', department: 'ATIS', updatedAt: now() },
  { id: 'freq-5', name: 'Approach Control', frequency: '119.700', type: 'VHF', status: 'ACTIVE', department: 'TWR', updatedAt: now() },
  { id: 'freq-6', name: 'ACARS Data Link', frequency: '130.025', type: 'VHF', status: 'MAINTENANCE', department: 'AEROCOMMS', updatedAt: now() },
  { id: 'freq-7', name: 'Emergency Guard', frequency: '121.500', type: 'VHF', status: 'ACTIVE', department: 'AEROCOMMS', updatedAt: now() },
  { id: 'freq-8', name: 'Military Coord', frequency: '243.000', type: 'UHF', status: 'ACTIVE', department: 'AEROCOMMS', updatedAt: now() },
];

export const commIncidents: CommIncident[] = [
  {
    id: 'inc-1', frequencyId: 'freq-6',
    description: 'ACARS Data Link experiencing packet loss. Maintenance scheduled.',
    severity: 'MEDIUM', loggedBy: 'AERO01', loggedAt: now(),
  },
];

// ─── Messages ─────────────────────────────────────────────────────────────────
export const messageThreads: MessageThread[] = [
  {
    id: 'th-101',
    senderDept: 'NIMET', senderId: 'NIMET01',
    recipientDept: 'TWR',
    subject: 'Severe Weather Advisory',
    content: 'Thunderstorm cell developing 40NM SW of DNMM. Expect surface winds gusting to 35KT within the hour. Monitor ATIS information G.',
    replies: [
      { id: 'rpl-1', senderDept: 'TWR', senderId: 'TWR01', content: 'Acknowledged. Will issue AIREP to all inbound traffic. Holding pattern activated on 36L.', sentAt: now() },
    ],
    isArchived: false,
    createdAt: now(), updatedAt: now(),
  },
  {
    id: 'th-102',
    senderDept: 'AEROCOMMS', senderId: 'AERO01',
    recipientDept: 'TWR',
    subject: 'ACARS Maintenance Window',
    content: 'Scheduled maintenance on ACARS Data Link (130.025 MHz) tonight 0200Z–0400Z. Pilots should use SELCAL for datalink comms during window.',
    replies: [],
    isArchived: false,
    createdAt: now(), updatedAt: now(),
  },
];

// ─── System Alerts ────────────────────────────────────────────────────────────
export const systemAlerts: SystemAlert[] = [
  { id: 'alert-1', level: 'WARNING', title: 'ACARS Offline', message: 'ACARS Data Link showing degraded performance.', department: 'AEROCOMMS', isRead: false, createdAt: now() },
  { id: 'alert-2', level: 'INFO', title: 'ATIS Updated', message: 'ATIS information G issued. QNH 1013.', department: 'ATIS', isRead: false, createdAt: now() },
  { id: 'alert-3', level: 'INFO', title: 'New Flight Strip', message: 'QTR741 cleared for DNMM approach.', department: 'TWR', isRead: true, createdAt: now() },
];

// ─── Audit Logs ──────────────────────────────────────────────────────────────
export const auditLogs: AuditLog[] = [
  { id: 'log-1', category: 'AUTH', level: 'INFO', action: 'LOGIN', actor: 'TWR01', department: 'TWR', details: 'Successful login from TWR terminal', timestamp: now() },
  { id: 'log-2', category: 'FLIGHT', level: 'INFO', action: 'STATUS_CHANGED', actor: 'TWR01', department: 'TWR', details: 'Flight dep-2 status changed to PUSH', timestamp: now() },
  { id: 'log-3', category: 'WEATHER', level: 'INFO', action: 'METAR_PUBLISHED', actor: 'NIMET01', department: 'NIMET', details: 'METAR published for DNMM', timestamp: now() },
];
