import { query, checkConnection } from './db.js';
import { users as initialUsers, flights as initialFlights, frequencies as initialFrequencies, messageThreads as initialThreads } from '../services/dataStore.js';

export async function initDb(): Promise<boolean> {
  const isConnected = await checkConnection();
  if (!isConnected) {
    console.warn('[DB] PostgreSQL instance unavailable. In-memory data store active.');
    return false;
  }

  try {
    console.log('[DB] Initializing PostgreSQL database tables...');

    // 1. Users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        role VARCHAR(100) NOT NULL,
        department VARCHAR(50) NOT NULL,
        initials VARCHAR(10) NOT NULL,
        pin VARCHAR(100) NOT NULL,
        status VARCHAR(20) DEFAULT 'ACTIVE',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 2. Flights table
    await query(`
      CREATE TABLE IF NOT EXISTS flights (
        id VARCHAR(50) PRIMARY KEY,
        type VARCHAR(20) NOT NULL,
        sector VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        callsign VARCHAR(20) NOT NULL,
        aircraft VARCHAR(20) NOT NULL,
        regmarking VARCHAR(20) NOT NULL,
        squawk VARCHAR(10) NOT NULL,
        from_code VARCHAR(10) NOT NULL,
        from_name VARCHAR(100) NOT NULL,
        destination VARCHAR(10) NOT NULL,
        dest_name VARCHAR(100) NOT NULL,
        flightlevel INT NOT NULL,
        runway VARCHAR(20) NOT NULL,
        passengers INT DEFAULT 0,
        crew INT DEFAULT 0,
        endurance VARCHAR(20),
        etd VARCHAR(20),
        remark TEXT,
        date VARCHAR(30),
        rlce INT,
        est_points VARCHAR(50),
        est_freq VARCHAR(50),
        estdct VARCHAR(50),
        eta VARCHAR(20),
        cleared_altitude VARCHAR(20),
        approach_type VARCHAR(20),
        cleared_descent VARCHAR(20),
        release_time VARCHAR(20),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 3. ATIS table
    await query(`
      CREATE TABLE IF NOT EXISTS atis (
        id VARCHAR(50) PRIMARY KEY,
        atis_code VARCHAR(5) NOT NULL,
        runway VARCHAR(50) NOT NULL,
        wind_direction INT NOT NULL,
        wind_speed INT NOT NULL,
        temperature INT NOT NULL,
        qnh INT NOT NULL,
        visibility VARCHAR(50) NOT NULL,
        remarks TEXT,
        issued_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 4. Weather table
    await query(`
      CREATE TABLE IF NOT EXISTS weather (
        id SERIAL PRIMARY KEY,
        wind_direction INT NOT NULL,
        wind_speed INT NOT NULL,
        temperature INT NOT NULL,
        dew_point INT NOT NULL,
        qnh INT NOT NULL,
        visibility VARCHAR(50) NOT NULL,
        cloud_base VARCHAR(100) NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 5. METAR table
    await query(`
      CREATE TABLE IF NOT EXISTS metar (
        id SERIAL PRIMARY KEY,
        metar TEXT NOT NULL,
        published_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 6. SIGMETs table
    await query(`
      CREATE TABLE IF NOT EXISTS sigmets (
        id VARCHAR(50) PRIMARY KEY,
        phenomenon VARCHAR(100) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        details TEXT NOT NULL,
        issued_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 7. Frequencies table
    await query(`
      CREATE TABLE IF NOT EXISTS frequencies (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        frequency VARCHAR(20) NOT NULL,
        type VARCHAR(10) NOT NULL,
        status VARCHAR(20) NOT NULL,
        department VARCHAR(50) NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 8. Comm Incidents table
    await query(`
      CREATE TABLE IF NOT EXISTS comm_incidents (
        id VARCHAR(50) PRIMARY KEY,
        frequency_id VARCHAR(50),
        description TEXT NOT NULL,
        severity VARCHAR(20) NOT NULL,
        logged_by VARCHAR(50) NOT NULL,
        logged_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 9. Message Threads table
    await query(`
      CREATE TABLE IF NOT EXISTS message_threads (
        id VARCHAR(50) PRIMARY KEY,
        sender_dept VARCHAR(50) NOT NULL,
        sender_id VARCHAR(50) NOT NULL,
        recipient_dept VARCHAR(50) NOT NULL,
        subject VARCHAR(200) NOT NULL,
        content TEXT NOT NULL,
        replies JSONB DEFAULT '[]'::jsonb,
        is_archived BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 10. System Alerts table
    await query(`
      CREATE TABLE IF NOT EXISTS system_alerts (
        id VARCHAR(50) PRIMARY KEY,
        level VARCHAR(20) NOT NULL,
        title VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        department VARCHAR(50),
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 11. Audit Logs table
    await query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(50) PRIMARY KEY,
        category VARCHAR(50) NOT NULL,
        level VARCHAR(20) NOT NULL,
        action VARCHAR(100) NOT NULL,
        actor VARCHAR(50) NOT NULL,
        department VARCHAR(50),
        details TEXT,
        timestamp TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Seed initial users if table is empty
    const userCheck = await query(`SELECT COUNT(*) FROM users;`);
    if (parseInt(userCheck.rows[0].count, 10) === 0) {
      console.log('[DB] Seeding users table in PostgreSQL...');
      for (const u of initialUsers) {
        await query(
          `INSERT INTO users (id, name, role, department, initials, pin, status) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING;`,
          [u.id, u.name, u.role, u.department, u.initials, u.pin, u.status || 'ACTIVE']
        );
      }
      // Seed Admin user
      await query(
        `INSERT INTO users (id, name, role, department, initials, pin, status) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING;`,
        ['ADMIN01', 'System Administrator', 'System Admin', 'ADMIN', 'SA', '1234', 'ACTIVE']
      );
    }

    // Seed flights if table is empty
    const flightCheck = await query(`SELECT COUNT(*) FROM flights;`);
    if (parseInt(flightCheck.rows[0].count, 10) === 0) {
      console.log('[DB] Seeding flights table in PostgreSQL...');
      for (const f of initialFlights) {
        await query(
          `INSERT INTO flights (id, type, sector, status, callsign, aircraft, regmarking, squawk, from_code, from_name, destination, dest_name, flightlevel, runway, passengers, crew, endurance, etd, remark)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19) ON CONFLICT (id) DO NOTHING;`,
          [
            f.id, f.type, f.sector, f.status, f.callsign, f.aircraft, f.regmarking, f.squawk,
            f.from, f.fromName, f.destination, f.destName, f.flightlevel, f.runway,
            f.passengers, f.crew, f.endurance, f.etd, f.remark || ''
          ]
        );
      }
    }

    // Seed frequencies if table is empty
    const freqCheck = await query(`SELECT COUNT(*) FROM frequencies;`);
    if (parseInt(freqCheck.rows[0].count, 10) === 0) {
      console.log('[DB] Seeding frequencies table in PostgreSQL...');
      for (const f of initialFrequencies) {
        await query(
          `INSERT INTO frequencies (id, name, frequency, type, status, department) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING;`,
          [f.id, f.name, f.frequency, f.type, f.status, f.department]
        );
      }
    }

    console.log('[DB] PostgreSQL schema initialized successfully.');
    return true;
  } catch (err: any) {
    console.error('[DB] Failed to initialize PostgreSQL tables:', err.message);
    return false;
  }
}
