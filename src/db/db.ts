import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;

const connectionString =
  process.env.DATABASE_URL ||
  `postgres://${process.env.PGUSER || 'postgres'}:${process.env.PGPASSWORD || 'postgres'}@${process.env.PGHOST || 'localhost'}:${process.env.PGPORT || '5432'}/${process.env.PGDATABASE || 'efps'}`;

export const pool = new Pool({
  connectionString,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.warn('[DB] Unexpected error on idle PostgreSQL client:', err.message);
});

export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (config.isDev) {
    // console.log(`[DB Query] executed query in ${duration}ms:`, { text, rows: res.rowCount });
  }
  return res;
};

export const checkConnection = async (): Promise<boolean> => {
  try {
    const client = await pool.connect();
    client.release();
    return true;
  } catch (err: any) {
    console.warn('[DB] Could not connect to PostgreSQL database:', err.message);
    return false;
  }
};
