import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Product } from '../models/Product.js';
import { ProductBatch } from '../models/ProductBatch.js';
import { Sale } from '../models/Sale.js';
import { StockMovement } from '../models/StockMovement.js';
import {
  nextInvoiceNumber,
  refreshInventoryNotifications,
  roundMoney,
  serializeSale,
  syncProductExpiryFromBatches,
} from '../services/inventoryHelpers.js';

export const salesRoutes = Router();

salesRoutes.use(requireAuth);

salesRoutes.get('/', async (req, res) => {
  try {
    const filter = req.authUser.role === 'admin' ? {} : { userId: req.authUser.userId };
    const list = await Sale.find(filter).sort({ saleDate: -1 }).lean();
    return res.json(list.map(serializeSale));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

salesRoutes.post('/', async (req, res) => {
  const decremented = [];
  try {
    const {
      items,
      discount = 0,
      taxPercent = 0,
      customerName,
      customerPhone,
      paymentStatus = 'Paid',
    } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty. Add at least one product.' });
    }
    if (Number(discount) < 0 || Number(taxPercent) < 0) {
      return res.status(400).json({ error: 'Discount and tax cannot be negative.' });
    }
    if (!['Paid', 'Pending', 'Partial'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }

    // Group duplicate product IDs cleanly
    const groupedMap = new Map();
    for (const raw of items) {
      const qty = Number(raw.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        return res.status(400).json({ error: 'Sale quantity must be a positive whole number.' });
      }
      const key = String(raw.productId);
      groupedMap.set(key, (groupedMap.get(key) ?? 0) + qty);
    }

    const lockedLines = [];
    for (const [productId, quantity] of groupedMap.entries()) {
      const updatedProd = await Product.findOneAndUpdate(
        { _id: productId, stockQty: { $gte: quantity } },
        { $inc: { stockQty: -quantity } },
        { new: true },
      ).lean();

      if (!updatedProd) {
        // Compensate any previously decremented items so failed sales never partially alter stock
        for (const prev of decremented) {
          await Product.findByIdAndUpdate(prev.productId, {
            $inc: { stockQty: prev.quantity },
          });
        }
        const current = await Product.findById(productId).lean();
        if (!current) {
          return res.status(404).json({ error: 'Selected product no longer exists.' });
        }
        return res.status(409).json({
          error: `Insufficient stock for ${current.productName}. Available: ${current.stockQty}.`,
        });
      }

      decremented.push({ productId, quantity });
      lockedLines.push({ product: updatedProd, quantity });
    }

    const subtotal = roundMoney(
      lockedLines.reduce((sum, l) => sum + l.quantity * l.product.price, 0),
    );
    const clampedDiscount = roundMoney(Math.min(subtotal, Math.max(0, Number(discount) || 0)));
    const taxAmount = roundMoney(
      (((subtotal - clampedDiscount) * Math.max(0, Number(taxPercent) || 0)) / 100),
    );
    const totalAmount = roundMoney(subtotal - clampedDiscount + taxAmount);

    const billNumber = await nextInvoiceNumber();
    const created = await Sale.create({
      userId: req.authUser.userId,
      staffName: req.authUser.name,
      billNumber,
      saleDate: new Date(),
      customerName: String(customerName ?? '').trim() || 'Walk-in Customer',
      customerPhone: String(customerPhone ?? '').trim() || undefined,
      paymentStatus,
      subtotal,
      discount: clampedDiscount,
      tax: taxAmount,
      totalAmount,
      items: lockedLines.map((l) => ({
        productId: l.product._id,
        productName: l.product.productName,
        quantity: l.quantity,
        unitPrice: l.product.price,
        costPriceSnapshot: l.product.costPrice ?? 0,
      })),
    });

    // Deduct active batches in FEFO order and log stock movements
    for (const line of lockedLines) {
      let remainingToConsume = line.quantity;
      const batches = await ProductBatch.find({
        productId: line.product._id,
        remainingQty: { $gt: 0 },
      }).sort({ expiryDate: 1, receivedAt: 1 });

      for (const batch of batches) {
        if (remainingToConsume <= 0) break;
        const take = Math.min(batch.remainingQty, remainingToConsume);
        batch.remainingQty -= take;
        await batch.save();
        remainingToConsume -= take;
      }

      await syncProductExpiryFromBatches(line.product._id);

      await StockMovement.create({
        productId: line.product._id,
        productName: line.product.productName,
        movementType: 'Sale',
        reference: billNumber,
        quantityChange: -line.quantity,
        createdBy: req.authUser.userId,
      });
    }

    await refreshInventoryNotifications();
    return res.status(201).json(serializeSale(created));
  } catch (err) {
    for (const prev of decremented) {
      await Product.findByIdAndUpdate(prev.productId, {
        $inc: { stockQty: prev.quantity },
      }).catch(() => {});
    }
    return res.status(400).json({ error: err.message });
  }
});
