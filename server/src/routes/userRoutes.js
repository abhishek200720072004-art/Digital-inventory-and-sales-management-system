import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { serializeUser } from '../services/inventoryHelpers.js';

export const userRoutes = Router();

userRoutes.use(requireAuth, requireAdmin);

userRoutes.get('/', async (_req, res) => {
  try {
    const list = await User.find().sort({ createdAt: 1 }).lean();
    return res.json(list.map(serializeUser));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

userRoutes.post('/', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const role = req.body?.role === 'admin' ? 'admin' : 'staff';

    if (!name || !username || !email) {
      return res.status(400).json({ error: 'Name, username, and email are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) {
      return res.status(409).json({ error: 'Username or email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create({
      name,
      username,
      email,
      passwordHash,
      role,
      isActive: true,
    });
    return res.status(201).json(serializeUser(created));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

userRoutes.put('/:id', async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const role = req.body?.role === 'admin' ? 'admin' : 'staff';

    if (!name || !username || !email) {
      return res.status(400).json({ error: 'Name, username, and email are required.' });
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { name, username, email, role },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    return res.json(serializeUser(updated));
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Username or email already belongs to another user.' });
    }
    return res.status(400).json({ error: err.message });
  }
});

userRoutes.patch('/:id/toggle-status', async (req, res) => {
  try {
    if (req.params.id === req.authUser.userId) {
      return res.status(400).json({ error: 'You cannot disable your own active admin account.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !user.isActive;
    user.isActive = nextActive;
    await user.save();

    return res.json(serializeUser(user));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
