import bcrypt from 'bcryptjs';
import { Router } from 'express';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { User } from '../models/User.js';
import { serializeUser } from '../services/inventoryHelpers.js';

export const authRoutes = Router();

authRoutes.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body?.identifier ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Username/email and password are required.' });
    }

    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        error: 'This account has been disabled. Please contact your store administrator.',
      });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    return res.json({ token, user: serializeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Authentication failed.' });
  }
});

authRoutes.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

authRoutes.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.authUser });
});
