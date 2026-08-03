import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { JwtPayload } from '../types/index.js';

let wss: WebSocketServer;

export const initWebSocket = (server: Server): void => {
  wss = new WebSocketServer({ server, path: '/ws/v1' });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    const token = url.searchParams.get('token');

    if (!token) {
      ws.close(1008, 'Missing authentication token');
      return;
    }

    try {
      const decoded = jwt.verify(token, config.jwtSecret) as JwtPayload;
      console.log(`[WS] Client connected: ${decoded.userId} (${decoded.department})`);

      ws.on('message', (message: Buffer) => {
        // Clients can send pings or department-specific subscriptions
        try {
          const parsed = JSON.parse(message.toString());
          console.log(`[WS] Message from ${decoded.userId}:`, parsed);
        } catch {
          // ignore non-JSON messages
        }
      });

      ws.on('close', () => {
        console.log(`[WS] Client disconnected: ${decoded.userId}`);
      });

      // Send initial welcome event
      ws.send(JSON.stringify({ event: 'CONNECTED', data: { userId: decoded.userId, department: decoded.department } }));
    } catch {
      ws.close(1008, 'Invalid or expired token');
    }
  });

  console.log(`[WS] WebSocket server active on path /ws/v1`);
};

export const broadcast = (event: string, data: unknown): void => {
  if (!wss) return;
  const payload = JSON.stringify({ event, data });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
  console.log(`[WS] Broadcast: ${event}`);
};
