// ─── Moon Knight Backend ─────────────────
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { testConnection } from './db';
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';

import authRoutes from './routes/auth';
import tribeRoutes from './routes/tribe';
import routeRoutes from './routes/routes';
import checkinRoutes from './routes/checkins';
import memoryRoutes from './routes/memories';
import expenseRoutes from './routes/expenses';
import recoveryRoutes from './routes/recovery';
import summaryRoutes from './routes/summary';
import nightsRoutes from './routes/nights';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 3001;

// ─── Middlewares globales ─────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(rateLimiter);

// ─── Health check ─────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', moon: 'rising', app: 'moon-knight' });
});

// ─── Rutas API ─────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tribe', tribeRoutes);
app.use('/api/v1/routes', routeRoutes);
app.use('/api/v1/checkins', checkinRoutes);
app.use('/api/v1/memories', memoryRoutes);
app.use('/api/v1/expenses', expenseRoutes);
app.use('/api/v1/recovery', recoveryRoutes);
app.use('/api/v1/summary', summaryRoutes);
app.use('/api/v1/nights', nightsRoutes);

// ─── Error handler ─────────────────
app.use(errorHandler);

// ─── WebSocket: ubicación en tiempo real y check-ins ─────────────────
io.on('connection', (socket) => {
  console.log('guardian conectado:', socket.id);

  socket.on('location_update', (data) => {
    socket.broadcast.emit('location_broadcast', data);
  });

  socket.on('checkin', (data) => {
    socket.broadcast.emit('checkin_broadcast', data);
  });

  socket.on('sos_triggered', (data) => {
    socket.broadcast.emit('sos_alert', data);
  });

  socket.on('disconnect', () => {
    console.log('guardian desconectado:', socket.id);
  });
});

// ─── Start ─────────────────
async function start() {
  await testConnection();
  httpServer.listen(PORT, () => {
    console.log(`🌙 Moon Knight API escuchando en http://localhost:${PORT}`);
  });
}

start();
