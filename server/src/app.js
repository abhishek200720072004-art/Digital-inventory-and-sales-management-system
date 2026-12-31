import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { alertRoutes } from './routes/alertRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { categoryRoutes } from './routes/categoryRoutes.js';
import { inventoryRoutes } from './routes/inventoryRoutes.js';
import { productRoutes } from './routes/productRoutes.js';
import { purchaseRoutes } from './routes/purchaseRoutes.js';
import { reportRoutes } from './routes/reportRoutes.js';
import { salesRoutes } from './routes/salesRoutes.js';
import { settingsRoutes } from './routes/settingsRoutes.js';
import { supplierRoutes } from './routes/supplierRoutes.js';
import { userRoutes } from './routes/userRoutes.js';

function parseAllowedOrigins() {
  const raw = process.env.CLIENT_ORIGIN?.trim();
  if (!raw) return null;
  return raw
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = parseAllowedOrigins();
  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        if (!requestOrigin) {
          return callback(null, true);
        }
        const normalized = requestOrigin.replace(/\/+$/, '');
        if (!allowedOrigins || allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${requestOrigin} not allowed by CORS policy.`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: 'mongodb',
      dbState: mongoose.connection.readyState,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/suppliers', supplierRoutes);
  app.use('/api/purchases', purchaseRoutes);
  app.use('/api/sales', salesRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/settings', settingsRoutes);

  return app;
}
