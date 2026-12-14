import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { serializeCategory } from '../services/inventoryHelpers.js';

export const categoryRoutes = Router();

categoryRoutes.use(requireAuth);

categoryRoutes.get('/', async (_req, res) => {
  try {
    const list = await Category.find().sort({ categoryName: 1 }).lean();
    return res.json(list.map(serializeCategory));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

categoryRoutes.post('/', requireAdmin, async (req, res) => {
  try {
    const categoryName = String(req.body?.categoryName ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    if (!categoryName) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const existing = await Category.findOne({
      categoryName: { $regex: new RegExp(`^${categoryName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (existing) {
      return res.status(409).json({ error: 'A category with this name already exists.' });
    }

    const created = await Category.create({ categoryName, description });
    return res.status(201).json(serializeCategory(created));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

categoryRoutes.put('/:id', requireAdmin, async (req, res) => {
  try {
    const categoryName = String(req.body?.categoryName ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    if (!categoryName) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const duplicate = await Category.findOne({
      _id: { $ne: req.params.id },
      categoryName: { $regex: new RegExp(`^${categoryName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (duplicate) {
      return res.status(409).json({ error: 'Another category already uses this name.' });
    }

    const updated = await Category.findByIdAndUpdate(
      req.params.id,
      { categoryName, description },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(404).json({ error: 'Category not found.' });
    return res.json(serializeCategory(updated));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

categoryRoutes.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const linked = await Product.exists({ categoryId: req.params.id });
    if (linked) {
      return res.status(409).json({
        error: 'Cannot delete a category that still has products assigned to it.',
      });
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Category not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
