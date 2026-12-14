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

export function createApp() {
  const app = express();
  const origin = process.env.CLIENT_ORIGIN || '*';

  app.use(cors({ origin, credentials: false }));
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
