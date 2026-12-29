import 'dotenv/config';
import { createApp } from './app.js';
import { connectMongoDB } from './config/mongodb.js';
import { seedDatabaseIfEmpty } from './seed.js';

const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stockflow_db';

async function start() {
  await connectMongoDB(MONGODB_URI);
  await seedDatabaseIfEmpty();

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`StockFlow MongoDB API running on http://localhost:${PORT}/api`);
  });
}

start().catch((err) => {
  console.error('Failed to start StockFlow MongoDB server:', err);
  process.exit(1);
});
