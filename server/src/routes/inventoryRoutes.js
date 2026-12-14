import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { ProductBatch } from '../models/ProductBatch.js';
import { StockMovement } from '../models/StockMovement.js';
import { serializeBatch, serializeMovement } from '../services/inventoryHelpers.js';

export const inventoryRoutes = Router();

inventoryRoutes.use(requireAuth);

inventoryRoutes.get('/batches', async (_req, res) => {
  try {
    const batches = await ProductBatch.find({ remainingQty: { $gt: 0 } })
      .sort({ expiryDate: 1, receivedAt: 1 })
      .lean();
    return res.json(batches.map(serializeBatch));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

inventoryRoutes.get('/movements', async (_req, res) => {
  try {
    const movements = await StockMovement.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json(movements.map(serializeMovement));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
