import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { Sale } from '../models/Sale.js';

export const reportRoutes = Router();

reportRoutes.use(requireAuth, requireAdmin);

reportRoutes.get('/sales-summary', async (req, res) => {
  try {
    const match = {};
    if (req.query.from || req.query.to) {
      match.saleDate = {};
      if (req.query.from) match.saleDate.$gte = new Date(`${req.query.from}T00:00:00.000Z`);
      if (req.query.to) match.saleDate.$lte = new Date(`${req.query.to}T23:59:59.999Z`);
    }

    const pipeline = [
      ...(Object.keys(match).length ? [{ $match: match }] : []),
      {
        $addFields: {
          saleDay: { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } },
          saleCogs: {
            $sum: {
              $map: {
                input: '$items',
                as: 'item',
                in: { $multiply: ['$$item.quantity', { $ifNull: ['$$item.costPriceSnapshot', 0] }] },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: '$saleDay',
          transactions: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
          estimatedCost: { $sum: '$saleCogs' },
        },
      },
      {
        $project: {
          _id: 0,
          saleDay: '$_id',
          transactions: 1,
          revenue: { $round: ['$revenue', 2] },
          estimatedCost: { $round: ['$estimatedCost', 2] },
          estimatedProfit: { $round: [{ $subtract: ['$revenue', '$estimatedCost'] }, 2] },
        },
      },
      { $sort: { saleDay: 1 } },
    ];

    const summary = await Sale.aggregate(pipeline);
    return res.json(summary);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
