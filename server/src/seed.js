import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import 'dotenv/config';
import { connectMongoDB } from './config/mongodb.js';
import { StoreSettings } from './models/StoreSettings.js';
import { User } from './models/User.js';
import { refreshInventoryNotifications } from './services/inventoryHelpers.js';

/**
 * Initializes essential store settings and default Admin/Staff login accounts
 * on a fresh database without inserting any sample products, categories, suppliers,
 * purchases, or sales.
 */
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
  if (userCount === 0) {
    const hash = await bcrypt.hash('password123', 10);
    await User.insertMany([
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
  }

  await refreshInventoryNotifications();
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stockflow_db';
  connectMongoDB(uri)
    .then(async () => {
      await seedDatabaseIfEmpty();
      console.log('Fresh MongoDB initialized (settings and default accounts ready, 0 products seeded).');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
