// ─── Auth ────────────────────────────────────────────────────────────────────
export type Department = 'TWR' | 'ATIS' | 'NIMET' | 'AEROCOMMS' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export interface AuthUser {
  id: string;
  name: string;
  role: string;
  department: Department;
  initials: string;
  pin: string;
  status?: UserStatus;
  createdAt?: string;
}

export interface JwtPayload {
  userId: string;
  department: Department;
  iat?: number;
  exp?: number;
}

// ─── Flights ─────────────────────────────────────────────────────────────────
export type FlightType = 'DEPARTURE' | 'ARRIVAL';
export type FlightSector = 'CLEARANCE' | 'GROUND' | 'TOWER' | 'APPROACH';
export type FlightStatus =
  | 'PENDING'
  | 'PUSH'
  | 'TAXI'
  | 'DEPARTED'
  | 'ESTABLISH'
  | 'LANDED'
  | 'PARKED';

export interface FlightStripData {
  id: string;
  type: FlightType;
  sector: FlightSector;
  status: FlightStatus;
  callsign: string;
  aircraft: string;
  regmarking: string;
  squawk: string;
  from: string;
  fromName: string;
  destination: string;
  destName: string;
  flightlevel: number;
  runway: string;
  passengers: number;
  crew: number;
  endurance: string;
  etd: string;
  remark?: string;
  date?: string;
  rlce?: number;
  estPoints?: string;
  estFreq?: string;
  estdct?: string;
  eta?: string;
  clearedAltitude?: string;
  approachType?: string;
  clearedDescent?: string;
  releaseTime?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── ATIS ─────────────────────────────────────────────────────────────────────
export interface AtisBroadcast {
  id: string;
  atisCode: string;
  runway: string;
  windDirection: number;
  windSpeed: number;
  temperature: number;
  qnh: number;
  visibility: string;
  remarks: string;
  issuedAt: string;
}

// ─── NIMET / Weather ──────────────────────────────────────────────────────────
export interface WeatherData {
  windDirection: number;
  windSpeed: number;
  temperature: number;
  dewPoint: number;
  qnh: number;
  visibility: string;
  cloudBase: string;
  updatedAt: string;
}

export interface MetarData {
  metar: string;
  publishedAt: string;
}

export interface SigmetData {
  id: string;
  phenomenon: string;
  severity: 'WARNING' | 'CRITICAL';
  details: string;
  issuedAt: string;
}

// ─── AERO COMMS ──────────────────────────────────────────────────────────────
export type FrequencyStatus = 'ACTIVE' | 'BACKUP' | 'MAINTENANCE' | 'INTERFERENCE';

export interface RadioFrequency {
  id: string;
  name: string;
  frequency: string;
  type: 'VHF' | 'UHF';
  status: FrequencyStatus;
  department: Department;
  updatedAt: string;
}

export interface CommIncident {
  id: string;
  frequencyId?: string;
  description: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  loggedBy: string;
  loggedAt: string;
}

// ─── Messages ────────────────────────────────────────────────────────────────
export interface MessageReply {
  id: string;
  senderDept: Department;
  senderId: string;
  content: string;
  sentAt: string;
}

export interface MessageThread {
  id: string;
  senderDept: Department;
  senderId: string;
  recipientDept: Department;
  subject: string;
  content: string;
  replies: MessageReply[];
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── System Alerts & Logs ────────────────────────────────────────────────────
export type AlertLevel = 'INFO' | 'WARNING' | 'CRITICAL';

export interface SystemAlert {
  id: string;
  level: AlertLevel;
  title: string;
  message: string;
  department?: Department;
  isRead: boolean;
  createdAt: string;
}

export type LogCategory = 'AUTH' | 'FLIGHT' | 'WEATHER' | 'COMMS' | 'MESSAGE' | 'SYSTEM' | 'ADMIN';
export type LogLevel = 'INFO' | 'WARNING' | 'ERROR';

export interface AuditLog {
  id: string;
  category: LogCategory;
  level: LogLevel;
  action: string;
  actor: string;
  department?: Department;
  details?: string;
  timestamp: string;
}
