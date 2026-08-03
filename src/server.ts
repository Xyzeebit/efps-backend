import 'dotenv/config';
import express from 'express';
import http from 'http';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config/env.js';
import { initWebSocket } from './services/websocketService.js';
import { initDb } from './db/schema.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import flightRoutes from './routes/flightRoutes.js';
import atisRoutes from './routes/atisRoutes.js';
import nimetRoutes from './routes/nimetRoutes.js';
import commsRoutes from './routes/commsRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import systemRoutes from './routes/systemRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

// ─── App Setup ────────────────────────────────────────────────────────────────
const app = express();

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: config.corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Request Logging (dev) ────────────────────────────────────────────────────
if (config.isDev) {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'EFPS Backend',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/flights', flightRoutes);
app.use('/api/v1/atis', atisRoutes);
app.use('/api/v1/nimet', nimetRoutes);
app.use('/api/v1/comms', commsRoutes);
app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1', systemRoutes);

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ─── HTTP + WebSocket Server ──────────────────────────────────────────────────
const server = http.createServer(app);
initWebSocket(server);

server.listen(config.port, async () => {
  // Initialize PostgreSQL database schemas
  await initDb();

  console.log(`\n╔══════════════════════════════════════════════════╗`);
  console.log(`║   EFPS Backend Service                           ║`);
  console.log(`║   REST API: http://localhost:${config.port}                ║`);
  console.log(`║   WebSocket: ws://localhost:${config.port}/ws/v1           ║`);
  console.log(`║   Environment: ${config.nodeEnv.padEnd(33)} ║`);
  console.log(`╚══════════════════════════════════════════════════╝\n`);
});

export default app;
