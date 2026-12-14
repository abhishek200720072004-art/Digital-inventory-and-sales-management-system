import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { Product } from '../models/Product.js';
import { Purchase } from '../models/Purchase.js';
import { Sale } from '../models/Sale.js';
import {
  refreshInventoryNotifications,
  serializeProduct,
} from '../services/inventoryHelpers.js';

export const productRoutes = Router();

productRoutes.use(requireAuth);

productRoutes.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.categoryId && req.query.categoryId !== 'all') {
      filter.categoryId = req.query.categoryId;
    }
    if (req.query.q) {
      const q = String(req.query.q).trim();
      filter.$or = [
        { productName: { $regex: q, $options: 'i' } },
        { sku: { $regex: q, $options: 'i' } },
      ];
    }
    const list = await Product.find(filter).sort({ productName: 1 }).lean();
    return res.json(list.map(serializeProduct));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

productRoutes.post('/', requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const productName = String(body.productName ?? '').trim();
    const categoryId = body.categoryId;
    const price = Number(body.price);
    const costPrice = Number(body.costPrice ?? 0);
    const stockQty = Number(body.stockQty ?? 0);
    const minStockLevel = Number(body.minStockLevel ?? 10);
    const reorderQty = Number(body.reorderQty ?? 25);

    if (!productName) return res.status(400).json({ error: 'Product name is required.' });
    if (!categoryId) return res.status(400).json({ error: 'Category is required.' });
    if (price < 0 || costPrice < 0) {
      return res.status(400).json({ error: 'Prices cannot be negative.' });
    }
    if (stockQty < 0 || minStockLevel < 0 || reorderQty < 0) {
      return res.status(400).json({ error: 'Quantities cannot be negative.' });
    }

    const sku =
      String(body.sku ?? '').trim() || `SKU-${Math.floor(1000 + Math.random() * 9000)}`;

    const created = await Product.create({
      sku,
      categoryId,
      productName,
      price,
      costPrice,
      stockQty,
      minStockLevel,
      reorderQty,
      expiryDate: body.expiryDate || null,
    });

    await refreshInventoryNotifications();
    return res.status(201).json(serializeProduct(created));
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'A product with this SKU already exists.' });
    }
    return res.status(400).json({ error: err.message });
  }
});

productRoutes.put('/:id', requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const productName = String(body.productName ?? '').trim();
    if (!productName) return res.status(400).json({ error: 'Product name is required.' });
    if (Number(body.price) < 0 || Number(body.costPrice ?? 0) < 0 || Number(body.stockQty) < 0) {
      return res.status(400).json({ error: 'Values cannot be negative.' });
    }

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      {
        sku: String(body.sku ?? '').trim(),
        categoryId: body.categoryId,
        productName,
        price: Number(body.price),
        costPrice: Number(body.costPrice ?? 0),
        stockQty: Number(body.stockQty),
        minStockLevel: Number(body.minStockLevel ?? 0),
        reorderQty: Number(body.reorderQty ?? 0),
        expiryDate: body.expiryDate || null,
      },
      { new: true, runValidators: true },
    );

    if (!updated) return res.status(404).json({ error: 'Product not found.' });
    await refreshInventoryNotifications();
    return res.json(serializeProduct(updated));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

productRoutes.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const [usedInSale, usedInPurchase] = await Promise.all([
      Sale.exists({ 'items.productId': req.params.id }),
      Purchase.exists({ 'items.productId': req.params.id }),
    ]);

    if (usedInSale || usedInPurchase) {
      return res.status(409).json({
        error: 'Cannot delete a product linked to existing sales or purchase records.',
      });
    }

    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Product not found.' });
    await refreshInventoryNotifications();
    return res.json({ ok: true });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
