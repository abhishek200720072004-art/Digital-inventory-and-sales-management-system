import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { StoreSettings } from '../models/StoreSettings.js';
import {
  refreshInventoryNotifications,
  serializeSettings,
} from '../services/inventoryHelpers.js';

export const settingsRoutes = Router();

settingsRoutes.use(requireAuth);

settingsRoutes.get('/', async (_req, res) => {
  try {
    const doc = await StoreSettings.findOneAndUpdate(
      { singletonKey: 1 },
      { $setOnInsert: { singletonKey: 1 } },
      { upsert: true, new: true },
    ).lean();
    return res.json(serializeSettings(doc));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

settingsRoutes.put('/', requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    if (!String(body.shopName ?? '').trim()) {
      return res.status(400).json({ error: 'Shop name is required.' });
    }
    if (Number(body.nearExpiryDays) < 0 || Number(body.defaultTaxPercent) < 0) {
      return res.status(400).json({ error: 'Threshold and tax values cannot be negative.' });
    }

    const updated = await StoreSettings.findOneAndUpdate(
      { singletonKey: 1 },
      {
        singletonKey: 1,
        shopName: String(body.shopName).trim(),
        branchName: String(body.branchName ?? '').trim(),
        shopAddress: String(body.shopAddress ?? '').trim(),
        shopPhone: String(body.shopPhone ?? '').trim(),
        nearExpiryDays: Number(body.nearExpiryDays ?? 15),
        defaultTaxPercent: Number(body.defaultTaxPercent ?? 5),
        currencySymbol: String(body.currencySymbol ?? '₹').trim() || '₹',
      },
      { upsert: true, new: true, runValidators: true },
    ).lean();

    await refreshInventoryNotifications();
    return res.json(serializeSettings(updated));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
