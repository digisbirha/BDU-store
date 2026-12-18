import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { initSocket } from './socket.js';
import connectDB from './src/config/db.js';
import authRoutes from './src/routes/authRoutes.js';
import dashboardRoutes from './src/routes/dashboardRoutes.js';
import reportRoutes from './src/routes/reportRoutes.js';
import userRoutes from './src/routes/userRoutes.js';
import requestRoutes from './src/routes/requestRoutes.js';
import supportRoutes from './src/routes/supportRoutes.js';
import newsletterRoutes from './src/routes/newsletterRoutes.js';
import aiRoutes from './src/routes/aiRoutes.js';
import smartOperationsRoutes from './src/routes/smartOperationsRoutes.js';
import { scheduleLowStockAlerts } from './src/services/schedulerService.js';
import inventoryRoutes from './src/routes/inventoryRoutes.js';
import transactionRoutes from './src/routes/transactionRoutes.js';
import documentRoutes from './src/routes/documentRoutes.js';
import assetRoutes from './src/routes/assetRoutes.js';
import materialReturnRoutes from './src/routes/materialReturnRoutes.js';
import consumableLossRoutes from './src/routes/consumableLossRoutes.js';
import notificationRoutes from './src/routes/notificationRoutes.js';
import settingsRoutes from './src/routes/settingsRoutes.js';
import masterDataRoutes from './src/routes/masterDataRoutes.js';
import backupRoutes from './src/routes/backupRoutes.js';
import errorMiddleware from './src/middleware/errorMiddleware.js';
import localeMiddleware from './src/middleware/localeMiddleware.js';
import { createCorsOriginCallback } from './src/middleware/corsOrigin.js';
import publicRoutes from './src/routes/publicRoutes.js';
import smsRoutes from './src/routes/smsRoutes.js';
import emailRoutes from './src/routes/emailRoutes.js';
import telegramRoutes from './src/routes/telegramRoutes.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.CLIENT_ORIGIN,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean);

app.use(cors({
  origin: createCorsOriginCallback({ allowedOrigins, nodeEnv: process.env.NODE_ENV }),
  credentials: true,
}));
app.use(express.json({ limit: '3mb' }));
app.use(localeMiddleware);
app.get('/api/health', (_req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  const status = database === 'connected' ? 'ok' : 'degraded';
  res.status(status === 'ok' ? 200 : 503).json({ status, database, service: 'bdu-smart-store-api', timestamp: new Date().toISOString() });
});
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/returns', materialReturnRoutes);
app.use('/api/loss-reports', consumableLossRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/master-data', masterDataRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/sms', smsRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/telegram', telegramRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/smart-operations', smartOperationsRoutes);

// Initialize Socket.IO
const io = initSocket(server);

// Attach io to request object for use in REST controllers
app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use((req, _res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
});
app.use(errorMiddleware);

// App listener
const PORT = process.env.PORT || 5000;

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[BDU Smart Store] Port ${PORT} is already in use. Stop the existing server or set a different PORT in .env.`);
    process.exitCode = 1;
    return;
  }

  throw error;
});

connectDB().then(() => {
  scheduleLowStockAlerts();
  server.listen(PORT, () => {
    console.log(`[BDU Smart Store] Server & Socket.IO running on port ${PORT}`);
  });
});