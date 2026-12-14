import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { Product } from '../models/Product.js';
import { ProductBatch } from '../models/ProductBatch.js';
import { Purchase } from '../models/Purchase.js';
import { StockMovement } from '../models/StockMovement.js';
import { Supplier } from '../models/Supplier.js';
import {
  refreshInventoryNotifications,
  roundMoney,
  serializePurchase,
  syncProductExpiryFromBatches,
} from '../services/inventoryHelpers.js';

export const purchaseRoutes = Router();

purchaseRoutes.use(requireAuth, requireAdmin);

purchaseRoutes.get('/', async (_req, res) => {
  try {
    const list = await Purchase.find().sort({ purchaseDate: -1, createdAt: -1 }).lean();
    return res.json(list.map(serializePurchase));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

purchaseRoutes.post('/', async (req, res) => {
  try {
    const { supplierId, purchaseDate, items } = req.body ?? {};
    const supplier = await Supplier.findById(supplierId).lean();
    if (!supplier) {
      return res.status(400).json({ error: 'Selected supplier does not exist.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Add at least one product to record a purchase.' });
    }

    const builtItems = [];
    for (const raw of items) {
      const qty = Number(raw.quantity);
      const costPrice = Number(raw.costPrice);
      if (!Number.isInteger(qty) || qty <= 0) {
        return res.status(400).json({ error: 'Purchase quantity must be a positive integer.' });
      }
      if (!Number.isFinite(costPrice) || costPrice < 0) {
        return res.status(400).json({ error: 'Cost price cannot be negative.' });
      }
      const product = await Product.findById(raw.productId).lean();
      if (!product) {
        return res.status(404).json({ error: `Product ${raw.productId} not found.` });
      }
      builtItems.push({
        productId: product._id,
        productName: product.productName,
        quantity: qty,
        costPrice: roundMoney(costPrice),
        expiryDate: raw.expiryDate || null,
      });
    }

    const totalCost = roundMoney(
      builtItems.reduce((sum, item) => sum + item.quantity * item.costPrice, 0),
    );

    const created = await Purchase.create({
      supplierId: supplier._id,
      supplierName: supplier.supplierName,
      createdBy: req.authUser.userId,
      purchaseDate: purchaseDate || new Date().toISOString().slice(0, 10),
      totalCost,
      items: builtItems,
    });

    for (let i = 0; i < created.items.length; i += 1) {
      const item = created.items[i];
      await ProductBatch.create({
        productId: item.productId,
        purchaseItemId: String(item._id),
        initialQty: item.quantity,
        remainingQty: item.quantity,
        costPrice: item.costPrice,
        expiryDate: item.expiryDate || null,
      });

      const currentProd = await Product.findById(item.productId).lean();
      const nextExpiry =
        item.expiryDate &&
        (!currentProd?.expiryDate || item.expiryDate < currentProd.expiryDate)
          ? item.expiryDate
          : currentProd?.expiryDate ?? null;

      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stockQty: item.quantity },
        $set: { costPrice: item.costPrice, expiryDate: nextExpiry },
      });

      await syncProductExpiryFromBatches(item.productId);

      await StockMovement.create({
        productId: item.productId,
        productName: item.productName,
        movementType: 'Purchase',
        reference: supplier.supplierName,
        quantityChange: item.quantity,
        createdBy: req.authUser.userId,
      });
    }

    await refreshInventoryNotifications();
    return res.status(201).json(serializePurchase(created));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
