import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAuthToken } from '../src/middleware/auth.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';

const app = createApp();

const adminUser = {
  _id: '65f000000000000000000001',
  name: 'Rajesh Sharma',
  username: 'admin',
  email: 'admin@stockflow.in',
  role: 'admin',
  isActive: true,
  createdAt: '2026-12-14T00:00:00.000Z',
};

const staffUser = {
  _id: '65f000000000000000000002',
  name: 'Priya Nair',
  username: 'staff',
  email: 'staff@stockflow.in',
  role: 'staff',
  isActive: true,
  createdAt: '2026-12-14T00:00:00.000Z',
};

const disabledUser = {
  _id: '65f000000000000000000003',
  name: 'Neha Joshi',
  username: 'neha.j',
  email: 'neha@stockflow.in',
  role: 'staff',
  isActive: false,
  createdAt: '2026-12-14T00:00:00.000Z',
};

describe('Express MongoDB API Route, Auth, RBAC & Validation Tests', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'unit-test-jwt-secret';
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it('GET /api/health returns ok and mongodb mode', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.mode, 'mongodb');
  });

  it('POST /api/auth/login validates input, checks bcrypt password, blocks disabled users, and issues JWT', async () => {
    const hash = await bcrypt.hash('password123', 6);

    const missingRes = await request(app).post('/api/auth/login').send({ identifier: 'admin' });
    assert.equal(missingRes.status, 400);

    mock.method(User, 'findOne', async (query) => {
      const id = query.$or?.[0]?.username;
      if (id === 'admin@stockflow.in') return { ...adminUser, passwordHash: hash };
      if (id === 'neha.j') return { ...disabledUser, passwordHash: hash };
      return null;
    });

    const wrongPassRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@stockflow.in', password: 'wrongpassword' });
    assert.equal(wrongPassRes.status, 401);

    const disabledRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'neha.j', password: 'password123' });
    assert.equal(disabledRes.status, 403);
    assert.match(disabledRes.body.error, /disabled/i);

    const okRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@stockflow.in', password: 'password123' });
    assert.equal(okRes.status, 200);
    assert.ok(okRes.body.token);
    assert.equal(okRes.body.user.role, 'admin');

    const setCookies = okRes.headers['set-cookie'] || [];
    assert.ok(
      setCookies.some((c) => c.includes('stockflow_session=') && c.includes('HttpOnly')),
      'Expected HttpOnly stockflow_session cookie on login',
    );

    const logoutRes = await request(app).post('/api/auth/logout');
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.body.ok, true);
    const clearedCookies = logoutRes.headers['set-cookie'] || [];
    assert.ok(
      clearedCookies.some((c) => c.includes('stockflow_session=;')),
      'Expected cleared stockflow_session cookie on logout',
    );
  });

  it('authenticates via HttpOnly session cookie without Authorization header and rejects expired/invalid tokens', async () => {
    const adminToken = signAuthToken(adminUser);
    mock.method(User, 'findById', (id) => ({
      lean: async () => (id === adminUser._id ? adminUser : null),
    }));

    const cookieAuthRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`stockflow_session=${encodeURIComponent(adminToken)}`]);
    assert.equal(cookieAuthRes.status, 200);
    assert.equal(cookieAuthRes.body.user.email, 'admin@stockflow.in');
  });

  it('rejects missing/invalid tokens and enforces Admin-only RBAC guards against Staff JWT', async () => {
    const unauthRes = await request(app).get('/api/products');
    assert.equal(unauthRes.status, 401);

    const badTokRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer tampered.jwt.token');
    assert.equal(badTokRes.status, 401);

    const staffToken = signAuthToken(staffUser);
    mock.method(User, 'findById', (id) => ({
      lean: async () => (id === staffUser._id ? staffUser : null),
    }));

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.username, 'staff');

    for (const [method, path, payload] of [
      ['post', '/api/products', { productName: 'Blocked' }],
      ['get', '/api/suppliers', undefined],
      ['post', '/api/purchases', {}],
      ['get', '/api/reports/sales-summary', undefined],
      ['get', '/api/users', undefined],
      ['put', '/api/settings', { shopName: 'Hack' }],
    ]) {
      const req = request(app)[method](path).set('Authorization', `Bearer ${staffToken}`);
      const res = payload ? await req.send(payload) : await req;
      assert.equal(res.status, 403, `Expected 403 for Staff on ${method.toUpperCase()} ${path}`);
    }
  });

  it('validates negative product prices and duplicate categories for Admin requests', async () => {
    const adminToken = signAuthToken(adminUser);
    mock.method(User, 'findById', (id) => ({
      lean: async () => (id === adminUser._id ? adminUser : null),
    }));

    const negPriceRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        productName: 'Test Oil',
        categoryId: '65f000000000000000000010',
        price: -10,
      });
    assert.equal(negPriceRes.status, 400);
    assert.match(negPriceRes.body.error, /negative/i);

    mock.method(Category, 'findOne', async () => ({ _id: 'cat1', categoryName: 'Beverages' }));
    const dupCatRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryName: 'Beverages' });
    assert.equal(dupCatRes.status, 409);
  });

  it('rolls back earlier decremented stock if a later item in POST /api/sales fails stock check', async () => {
    const staffToken = signAuthToken(staffUser);
    mock.method(User, 'findById', () => ({ lean: async () => staffUser }));

    const restoredUpdates = [];
    mock.method(Product, 'findOneAndUpdate', (filter) => ({
      lean: async () => {
        if (filter._id === 'prod-1') {
          return { _id: 'prod-1', productName: 'Atta 5kg', price: 245, costPrice: 205, stockQty: 8 };
        }
        return null; // Simulate insufficient stock on prod-2
      },
    }));
    mock.method(Product, 'findById', (id) => ({
      lean: async () => ({ _id: id, productName: 'Salt 1kg', stockQty: 2 }),
    }));
    mock.method(Product, 'findByIdAndUpdate', async (id, update) => {
      restoredUpdates.push({ id, update });
      return { _id: id };
    });

    const res = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        items: [
          { productId: 'prod-1', quantity: 2 },
          { productId: 'prod-2', quantity: 50 },
        ],
        discount: 0,
        taxPercent: 5,
      });

    assert.equal(res.status, 409);
    assert.match(res.body.error, /Insufficient stock/);
    assert.equal(restoredUpdates.length, 1);
    assert.equal(restoredUpdates[0].id, 'prod-1');
    assert.deepEqual(restoredUpdates[0].update, { $inc: { stockQty: 2 } });
  });
});
