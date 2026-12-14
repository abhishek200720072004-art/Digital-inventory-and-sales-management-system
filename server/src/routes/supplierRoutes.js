import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { Purchase } from '../models/Purchase.js';
import { Supplier } from '../models/Supplier.js';
import { serializeSupplier } from '../services/inventoryHelpers.js';

export const supplierRoutes = Router();

supplierRoutes.use(requireAuth, requireAdmin);

supplierRoutes.get('/', async (_req, res) => {
  try {
    const list = await Supplier.find().sort({ supplierName: 1 }).lean();
    return res.json(list.map(serializeSupplier));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

supplierRoutes.post('/', async (req, res) => {
  try {
    const supplierName = String(req.body?.supplierName ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const address = String(req.body?.address ?? '').trim();
    const email = req.body?.email ? String(req.body.email).trim() : undefined;

    if (!supplierName || !phone || !address) {
      return res.status(400).json({ error: 'Supplier name, phone, and address are required.' });
    }

    const created = await Supplier.create({ supplierName, phone, address, email });
    return res.status(201).json(serializeSupplier(created));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

supplierRoutes.put('/:id', async (req, res) => {
  try {
    const supplierName = String(req.body?.supplierName ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const address = String(req.body?.address ?? '').trim();
    const email = req.body?.email ? String(req.body.email).trim() : undefined;

    if (!supplierName || !phone || !address) {
      return res.status(400).json({ error: 'Supplier name, phone, and address are required.' });
    }

    const updated = await Supplier.findByIdAndUpdate(
      req.params.id,
      { supplierName, phone, address, email },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(404).json({ error: 'Supplier not found.' });
    return res.json(serializeSupplier(updated));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

supplierRoutes.delete('/:id', async (req, res) => {
  try {
    const linked = await Purchase.exists({ supplierId: req.params.id });
    if (linked) {
      return res.status(409).json({
        error: 'Cannot delete a supplier with recorded purchase history.',
      });
    }
    const deleted = await Supplier.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Supplier not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
