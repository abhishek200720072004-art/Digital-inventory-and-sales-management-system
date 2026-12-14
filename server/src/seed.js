import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import 'dotenv/config';
import { connectDatabase } from './config/db.js';
import { Category } from './models/Category.js';
import { Counter } from './models/Counter.js';
import { Product } from './models/Product.js';
import { ProductBatch } from './models/ProductBatch.js';
import { Purchase } from './models/Purchase.js';
import { Sale } from './models/Sale.js';
import { StockMovement } from './models/StockMovement.js';
import { StoreSettings } from './models/StoreSettings.js';
import { Supplier } from './models/Supplier.js';
import { User } from './models/User.js';
import { refreshInventoryNotifications } from './services/inventoryHelpers.js';

export async function seedDatabaseIfEmpty() {
  await StoreSettings.findOneAndUpdate(
    { singletonKey: 1 },
    {
      $setOnInsert: {
        singletonKey: 1,
        shopName: 'Sharma Supermart',
        branchName: 'Pune Main Branch',
        shopAddress: 'Shop 12, MG Road, Camp, Pune 411001',
        shopPhone: '+91 98230 45120',
        nearExpiryDays: 15,
        defaultTaxPercent: 5,
        currencySymbol: '₹',
      },
    },
    { upsert: true, new: true },
  );

  const userCount = await User.countDocuments();
  let adminUser;
  let staffUser;
  if (userCount === 0) {
    const hash = await bcrypt.hash('password123', 10);
    const createdUsers = await User.insertMany([
      {
        name: 'Rajesh Sharma',
        username: 'admin',
        email: 'admin@stockflow.in',
        passwordHash: hash,
        role: 'admin',
        isActive: true,
      },
      {
        name: 'Priya Nair',
        username: 'staff',
        email: 'staff@stockflow.in',
        passwordHash: hash,
        role: 'staff',
        isActive: true,
      },
      {
        name: 'Amit Kulkarni',
        username: 'amit.k',
        email: 'amit@stockflow.in',
        passwordHash: hash,
        role: 'staff',
        isActive: true,
      },
      {
        name: 'Neha Joshi',
        username: 'neha.j',
        email: 'neha@stockflow.in',
        passwordHash: hash,
        role: 'staff',
        isActive: false,
      },
    ]);
    [adminUser, staffUser] = createdUsers;
  } else {
    adminUser = await User.findOne({ role: 'admin' });
    staffUser = await User.findOne({ role: 'staff' });
  }

  if ((await Category.countDocuments()) === 0) {
    const cats = await Category.insertMany([
      { categoryName: 'Grocery & Staples', description: 'Flour, rice, pulses, salt, and daily staples' },
      { categoryName: 'Dairy & Chilled', description: 'Milk, curd, butter, paneer, and chilled beverages' },
      { categoryName: 'Cooking Oils', description: 'Refined, mustard, groundnut, and cold-pressed oils' },
      { categoryName: 'Snacks & Bakery', description: 'Biscuits, namkeen, bread, and bakery packs' },
      { categoryName: 'Beverages', description: 'Tea, coffee, juices, and health drinks' },
      { categoryName: 'Personal Care', description: 'Soaps, toothpaste, shampoo, and hygiene' },
    ]);
    const catByName = new Map(cats.map((c) => [c.categoryName, c._id]));

    const prods = await Product.insertMany([
      { sku: 'SKU-1001', categoryId: catByName.get('Grocery & Staples'), productName: 'Aashirvaad Shudh Chakki Atta 5kg', price: 245, costPrice: 205, stockQty: 48, minStockLevel: 20, reorderQty: 40, expiryDate: '2027-04-18' },
      { sku: 'SKU-1002', categoryId: catByName.get('Grocery & Staples'), productName: 'Tata Salt Iodized 1kg', price: 28, costPrice: 22, stockQty: 6, minStockLevel: 25, reorderQty: 50, expiryDate: '2027-09-12' },
      { sku: 'SKU-1003', categoryId: catByName.get('Dairy & Chilled'), productName: 'Amul Taaza Toned Milk 1L', price: 54, costPrice: 46, stockQty: 18, minStockLevel: 15, reorderQty: 30, expiryDate: '2026-12-16' },
      { sku: 'SKU-1004', categoryId: catByName.get('Cooking Oils'), productName: 'Fortune Sunlite Refined Oil 1L', price: 142, costPrice: 121, stockQty: 12, minStockLevel: 20, reorderQty: 36, expiryDate: '2027-06-22' },
      { sku: 'SKU-1005', categoryId: catByName.get('Snacks & Bakery'), productName: 'Britannia Good Day Cashew 200g', price: 40, costPrice: 32, stockQty: 0, minStockLevel: 30, reorderQty: 60, expiryDate: '2027-03-10' },
      { sku: 'SKU-1006', categoryId: catByName.get('Dairy & Chilled'), productName: 'Mother Dairy Classic Curd 400g', price: 45, costPrice: 36, stockQty: 9, minStockLevel: 10, reorderQty: 20, expiryDate: '2026-12-09' },
      { sku: 'SKU-1007', categoryId: catByName.get('Beverages'), productName: 'Red Label Natural Care Tea 500g', price: 285, costPrice: 240, stockQty: 34, minStockLevel: 12, reorderQty: 25, expiryDate: '2027-11-30' },
      { sku: 'SKU-1008', categoryId: catByName.get('Grocery & Staples'), productName: 'India Gate Basmati Rice Classic 5kg', price: 620, costPrice: 530, stockQty: 22, minStockLevel: 10, reorderQty: 20, expiryDate: '2028-01-15' },
      { sku: 'SKU-1009', categoryId: catByName.get('Personal Care'), productName: 'Colgate Strong Teeth 200g', price: 112, costPrice: 91, stockQty: 8, minStockLevel: 15, reorderQty: 30, expiryDate: '2027-08-05' },
      { sku: 'SKU-1010', categoryId: catByName.get('Snacks & Bakery'), productName: 'Haldiram Aloo Bhujia 400g', price: 98, costPrice: 78, stockQty: 27, minStockLevel: 12, reorderQty: 24, expiryDate: '2026-12-20' },
    ]);

    await ProductBatch.insertMany(
      prods
        .filter((p) => p.stockQty > 0)
        .map((p) => ({
          productId: p._id,
          initialQty: p.stockQty,
          remainingQty: p.stockQty,
          costPrice: p.costPrice,
          expiryDate: p.expiryDate,
        })),
    );

    const sups = await Supplier.insertMany([
      { supplierName: 'Mahalaxmi Wholesale Traders', phone: '+91 98220 11234', address: 'Plot 44, Market Yard, Gultekdi, Pune 411037', email: 'orders@mahalaxmitraders.in' },
      { supplierName: 'Sahyadri Dairy & Cold Chain', phone: '+91 97654 88321', address: 'Survey 18, Katraj Dairy Road, Pune 411046', email: 'dispatch@sahyadridairy.in' },
      { supplierName: 'Deccan FMCG Distributors', phone: '+91 99231 55410', address: 'Gate 7, Wagholi Logistics Park, Pune 412207', email: 'sales@deccanfmcg.com' },
    ]);

    if (adminUser && staffUser && sups.length > 0) {
      await Purchase.create({
        supplierId: sups[0]._id,
        supplierName: sups[0].supplierName,
        createdBy: adminUser._id,
        purchaseDate: '2026-12-02',
        totalCost: 14740,
        items: [
          { productId: prods[0]._id, productName: prods[0].productName, quantity: 40, costPrice: 205, expiryDate: '2027-04-18' },
          { productId: prods[7]._id, productName: prods[7].productName, quantity: 12, costPrice: 545, expiryDate: '2028-01-15' },
        ],
      });

      await Sale.create({
        userId: staffUser._id,
        staffName: staffUser.name,
        billNumber: 'INV-20261212-0001',
        saleDate: new Date(),
        customerName: 'Anil Deshmukh',
        paymentStatus: 'Paid',
        subtotal: 1399,
        discount: 49,
        tax: 67.5,
        totalAmount: 1417.5,
        items: [
          { productId: prods[0]._id, productName: prods[0].productName, quantity: 2, unitPrice: 245, costPriceSnapshot: 205 },
          { productId: prods[7]._id, productName: prods[7].productName, quantity: 1, unitPrice: 620, costPriceSnapshot: 530 },
          { productId: prods[3]._id, productName: prods[3].productName, quantity: 2, unitPrice: 142, costPriceSnapshot: 121 },
        ],
      });

      await Counter.findByIdAndUpdate('sale_bill_seq', { $set: { seq: 1 } }, { upsert: true });

      await StockMovement.insertMany([
        { productId: prods[0]._id, productName: prods[0].productName, movementType: 'Purchase', reference: sups[0].supplierName, quantityChange: 40, createdBy: adminUser._id },
        { productId: prods[0]._id, productName: prods[0].productName, movementType: 'Sale', reference: 'INV-20261212-0001', quantityChange: -2, createdBy: staffUser._id },
      ]);
    }
  }

  await refreshInventoryNotifications();
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stockflow_db';
  connectDatabase(uri)
    .then(async () => {
      await seedDatabaseIfEmpty();
      console.log('MongoDB seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
