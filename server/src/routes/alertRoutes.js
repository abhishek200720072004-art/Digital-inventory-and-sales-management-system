import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';
import {
  computeReorderSuggestions,
  serializeNotification,
} from '../services/inventoryHelpers.js';

export const alertRoutes = Router();

alertRoutes.use(requireAuth);

alertRoutes.get('/notifications', async (_req, res) => {
  try {
    const list = await Notification.find({ isResolved: false })
      .sort({ createdAt: -1 })
      .lean();
    return res.json(list.map(serializeNotification));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

alertRoutes.patch('/notifications/:id/read', async (req, res) => {
  try {
    const updated = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true },
    );
    if (!updated) return res.status(404).json({ error: 'Notification not found.' });
    return res.json(serializeNotification(updated));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

alertRoutes.get('/reorder-suggestions', async (_req, res) => {
  try {
    const suggestions = await computeReorderSuggestions();
    return res.json(suggestions);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
