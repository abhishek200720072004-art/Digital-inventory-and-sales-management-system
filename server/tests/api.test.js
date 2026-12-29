import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { seedDatabaseIfEmpty } from '../src/seed.js';

let mongod;
let app;
let adminToken;
let staffToken;
let adminUserId;

before(async () => {
  process.env.JWT_SECRET = 'test-jwt-secret-for-node-test';
  const uri = process.env.TEST_MONGODB_URI;
  if (uri) {
    await mongoose.connect(uri);
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }
  await seedDatabaseIfEmpty();
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

describe('MongoDB Express API Integration', () => {
  it('health endpoint reports mongodb mode and connected dbState', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.mode, 'mongodb');
    assert.equal(res.body.dbState, 1);
  });

  it('authenticates Admin and Staff, rejects wrong password and disabled user', async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@stockflow.in', password: 'password123' });
    assert.equal(adminRes.status, 200);
    assert.ok(adminRes.body.token);
    assert.equal(adminRes.body.user.role, 'admin');
    adminToken = adminRes.body.token;
    adminUserId = adminRes.body.user.userId;

    const staffRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'staff', password: 'password123' });
    assert.equal(staffRes.status, 200);
    assert.ok(staffRes.body.token);
    assert.equal(staffRes.body.user.role, 'staff');
    staffToken = staffRes.body.token;

    const badPassRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin', password: 'wrong' });
    assert.equal(badPassRes.status, 401);

    const disabledRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'neha.j', password: 'password123' });
    assert.equal(disabledRes.status, 403);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'admin@stockflow.in');
  });

  it('enforces RBAC: blocks Staff from admin-only endpoints', async () => {
    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ productName: 'Blocked', categoryId: '123', price: 10 });
    assert.equal(prodRes.status, 403);

    const supRes = await request(app)
      .get('/api/suppliers')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(supRes.status, 403);

    const purRes = await request(app)
      .post('/api/purchases')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({});
    assert.equal(purRes.status, 403);

    const repRes = await request(app)
      .get('/api/reports/sales-summary')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(repRes.status, 403);

    const usrRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(usrRes.status, 403);

    const setRes = await request(app)
      .put('/api/settings')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ shopName: 'Hack' });
    assert.equal(setRes.status, 403);
  });

  it('supports fresh-start Category, Product, and Supplier CRUD and blocks deleting linked entities', async () => {
    const initialProdsRes = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(initialProdsRes.status, 200);
    assert.equal(initialProdsRes.body.length, 0);

    const catRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryName: 'Organic Staples', description: 'Organic pulses and grains' });
    assert.equal(catRes.status, 201);
    const createdCategoryId = catRes.body.categoryId;

    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: 'SKU-TEST-9001',
        categoryId: createdCategoryId,
        productName: 'Organic Toor Dal 1kg',
        price: 185,
        costPrice: 150,
        stockQty: 15,
        minStockLevel: 10,
        reorderQty: 20,
        expiryDate: '2027-12-31',
      });
    assert.equal(prodRes.status, 201);
    const createdProductId = prodRes.body.productId;

    // Also add a low-stock product to exercise rollback & alerts/reorder endpoints
    const lowStockProdRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: 'SKU-TEST-9002',
        categoryId: createdCategoryId,
        productName: 'Rock Salt 1kg',
        price: 30,
        costPrice: 20,
        stockQty: 4,
        minStockLevel: 15,
        reorderQty: 30,
        expiryDate: '2027-09-12',
      });
    assert.equal(lowStockProdRes.status, 201);

    const blockCatDel = await request(app)
      .delete(`/api/categories/${createdCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(blockCatDel.status, 409);

    const supRes = await request(app)
      .post('/api/suppliers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplierName: 'Deccan Organic Supply',
        phone: '+91 90000 12345',
        address: 'Market Yard, Pune',
      });
    assert.equal(supRes.status, 201);
    const createdSupplierId = supRes.body.supplierId;

    const purRes = await request(app)
      .post('/api/purchases')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplierId: createdSupplierId,
        purchaseDate: '2026-12-14',
        items: [
          {
            productId: createdProductId,
            quantity: 10,
            costPrice: 145,
            expiryDate: '2027-06-30',
          },
        ],
      });
    assert.equal(purRes.status, 201);
    assert.equal(purRes.body.totalCost, 1450);

    const prodListAfterPurchase = await request(app)
      .get('/api/products?q=SKU-TEST-9001')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(prodListAfterPurchase.status, 200);
    assert.equal(prodListAfterPurchase.body[0].stockQty, 25);
    assert.equal(prodListAfterPurchase.body[0].expiryDate, '2027-06-30');

    const blockSupDel = await request(app)
      .delete(`/api/suppliers/${createdSupplierId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(blockSupDel.status, 409);

    const blockProdDel = await request(app)
      .delete(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(blockProdDel.status, 409);
  });

  it('processes atomic sales, rolls back multi-item cart on over-stock, and prevents selling more than available stock', async () => {
    const prodsRes = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${staffToken}`);
    const lowStockProd = prodsRes.body.find((p) => p.sku === 'SKU-TEST-9002');
    const mainProd = prodsRes.body.find((p) => p.sku === 'SKU-TEST-9001');
    assert.ok(lowStockProd);
    assert.ok(mainProd);

    const initialMainStock = mainProd.stockQty;
    const initialLowStock = lowStockProd.stockQty;

    const failedSaleRes = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        items: [
          { productId: mainProd.productId, quantity: 2 },
          { productId: lowStockProd.productId, quantity: initialLowStock + 50 },
        ],
        discount: 0,
        taxPercent: 5,
      });
    assert.equal(failedSaleRes.status, 409);

    const verifyRes = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${staffToken}`);
    const mainAfterFail = verifyRes.body.find((p) => p.sku === 'SKU-TEST-9001');
    const lowAfterFail = verifyRes.body.find((p) => p.sku === 'SKU-TEST-9002');
    assert.equal(mainAfterFail.stockQty, initialMainStock);
    assert.equal(lowAfterFail.stockQty, initialLowStock);

    // Price is 185 * 3 = 555; discount 15 -> taxable 540; 5% tax -> 27; total -> 567
    const validSaleRes = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        items: [{ productId: mainProd.productId, quantity: 3 }],
        discount: 15,
        taxPercent: 5,
        customerName: 'Test Buyer',
        paymentStatus: 'Paid',
      });
    assert.equal(validSaleRes.status, 201);
    assert.match(validSaleRes.body.billNumber, /^INV-\d{4}-\d{4}$/);
    assert.equal(validSaleRes.body.subtotal, 555);
    assert.equal(validSaleRes.body.discount, 15);
    assert.equal(validSaleRes.body.tax, 27);
    assert.equal(validSaleRes.body.totalAmount, 567);

    const verifyAfterSale = await request(app)
      .get('/api/products?q=SKU-TEST-9001')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(verifyAfterSale.body[0].stockQty, initialMainStock - 3);
  });

  it('serves alerts, reorder suggestions, reports, users, and settings correctly', async () => {
    const alertsRes = await request(app)
      .get('/api/alerts/notifications')
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(alertsRes.status, 200);
    assert.ok(alertsRes.body.length > 0);

    const markReadRes = await request(app)
      .patch(`/api/alerts/notifications/${alertsRes.body[0].notificationId}/read`)
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(markReadRes.status, 200);
    assert.equal(markReadRes.body.isRead, true);

    const reorderRes = await request(app)
      .get('/api/alerts/reorder-suggestions')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(reorderRes.status, 200);
    assert.ok(reorderRes.body.length > 0);

    const reportRes = await request(app)
      .get('/api/reports/sales-summary')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(reportRes.status, 200);
    assert.ok(reportRes.body.length > 0);

    const selfDisableRes = await request(app)
      .patch(`/api/users/${adminUserId}/toggle-status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(selfDisableRes.status, 400);

    const createUserRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Rohan Deshmukh',
        username: 'rohan.d',
        email: 'rohan@stockflow.in',
        password: 'password123',
        role: 'staff',
      });
    assert.equal(createUserRes.status, 201);
    assert.equal(createUserRes.body.username, 'rohan.d');

    const settingsRes = await request(app)
      .put('/api/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        shopName: 'Sharma Supermart Updated',
        branchName: 'Pune Main Branch',
        shopAddress: 'Shop 12, MG Road, Pune',
        shopPhone: '+91 98230 45120',
        nearExpiryDays: 20,
        defaultTaxPercent: 5,
        currencySymbol: '₹',
      });
    assert.equal(settingsRes.status, 200);
    assert.equal(settingsRes.body.shopName, 'Sharma Supermart Updated');
  });
});
