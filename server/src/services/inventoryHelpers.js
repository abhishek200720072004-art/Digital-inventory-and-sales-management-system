import { Category } from '../models/Category.js';
import { Counter } from '../models/Counter.js';
import { Notification } from '../models/Notification.js';
import { Product } from '../models/Product.js';
import { ProductBatch } from '../models/ProductBatch.js';
import { Sale } from '../models/Sale.js';
import { StoreSettings } from '../models/StoreSettings.js';

export function serializeUser(doc) {
  return {
    userId: String(doc._id),
    name: doc.name,
    username: doc.username,
    email: doc.email,
    role: doc.role,
    isActive: doc.isActive,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeCategory(doc) {
  return {
    categoryId: String(doc._id),
    categoryName: doc.categoryName,
    description: doc.description ?? '',
  };
}

export function serializeProduct(doc) {
  return {
    productId: String(doc._id),
    sku: doc.sku,
    categoryId: String(doc.categoryId),
    productName: doc.productName,
    price: Number(doc.price),
    costPrice: Number(doc.costPrice ?? 0),
    stockQty: Number(doc.stockQty),
    minStockLevel: Number(doc.minStockLevel),
    reorderQty: Number(doc.reorderQty),
    expiryDate: doc.expiryDate || null,
  };
}

export function serializeSupplier(doc) {
  return {
    supplierId: String(doc._id),
    supplierName: doc.supplierName,
    phone: doc.phone,
    address: doc.address,
    email: doc.email || undefined,
  };
}

export function serializeSale(doc) {
  const saleId = String(doc._id);
  return {
    saleId,
    userId: String(doc.userId),
    staffName: doc.staffName,
    billNumber: doc.billNumber,
    saleDate: doc.saleDate ? new Date(doc.saleDate).toISOString() : new Date().toISOString(),
    customerName: doc.customerName || 'Walk-in Customer',
    customerPhone: doc.customerPhone || undefined,
    paymentStatus: doc.paymentStatus,
    subtotal: Number(doc.subtotal),
    discount: Number(doc.discount),
    tax: Number(doc.tax),
    totalAmount: Number(doc.totalAmount),
    items: (doc.items || []).map((item) => ({
      saleItemId: String(item._id),
      saleId,
      productId: String(item.productId),
      productName: item.productName,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      costPriceSnapshot: Number(item.costPriceSnapshot ?? 0),
    })),
  };
}

export function serializePurchase(doc) {
  const purchaseId = String(doc._id);
  return {
    purchaseId,
    supplierId: String(doc.supplierId),
    supplierName: doc.supplierName,
    purchaseDate: doc.purchaseDate,
    totalCost: Number(doc.totalCost),
    items: (doc.items || []).map((item) => ({
      purchaseItemId: String(item._id),
      purchaseId,
      productId: String(item.productId),
      productName: item.productName,
      quantity: Number(item.quantity),
      costPrice: Number(item.costPrice),
      expiryDate: item.expiryDate || null,
    })),
  };
}

export function serializeBatch(doc) {
  return {
    batchId: String(doc._id),
    productId: String(doc.productId),
    purchaseItemId: doc.purchaseItemId || null,
    initialQty: Number(doc.initialQty),
    remainingQty: Number(doc.remainingQty),
    costPrice: Number(doc.costPrice ?? 0),
    expiryDate: doc.expiryDate || null,
    receivedAt: doc.receivedAt ? new Date(doc.receivedAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeMovement(doc) {
  return {
    id: String(doc._id),
    date: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    productId: String(doc.productId),
    productName: doc.productName,
    type: doc.movementType,
    reference: doc.reference,
    quantityChange: Number(doc.quantityChange),
  };
}

export function serializeNotification(doc) {
  return {
    notificationId: String(doc._id),
    productId: String(doc.productId),
    productName: doc.productName,
    alertType: doc.alertType,
    severity: doc.severity,
    message: doc.message,
    isRead: Boolean(doc.isRead),
    isResolved: Boolean(doc.isResolved),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeSettings(doc) {
  return {
    shopName: doc.shopName,
    branchName: doc.branchName,
    shopAddress: doc.shopAddress,
    shopPhone: doc.shopPhone,
    nearExpiryDays: Number(doc.nearExpiryDays),
    defaultTaxPercent: Number(doc.defaultTaxPercent),
    currencySymbol: doc.currencySymbol,
  };
}

export function roundMoney(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export async function nextInvoiceNumber(now = new Date()) {
  const counter = await Counter.findByIdAndUpdate(
    'sale_bill_seq',
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  );
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(counter.seq).padStart(4, '0');
  return `INV-${y}${m}${d}-${seq}`;
}

export async function syncProductExpiryFromBatches(productId) {
  const activeWithExpiry = await ProductBatch.find({
    productId,
    remainingQty: { $gt: 0 },
    expiryDate: { $ne: null },
  })
    .sort({ expiryDate: 1 })
    .limit(1)
    .lean();

  if (activeWithExpiry.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      expiryDate: activeWithExpiry[0].expiryDate,
    });
  }
}

function toIsoDateOnly(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export async function refreshInventoryNotifications() {
  const settings = await StoreSettings.findOne({ singletonKey: 1 }).lean();
  const nearDays = settings?.nearExpiryDays ?? 15;

  const today = new Date();
  const todayStr = toIsoDateOnly(today);
  const thresholdDate = new Date(today);
  thresholdDate.setDate(thresholdDate.getDate() + nearDays);
  const thresholdStr = toIsoDateOnly(thresholdDate);

  const products = await Product.find().lean();
  const activePairs = new Set();
  const desired = [];

  for (const p of products) {
    const pid = String(p._id);
    if (p.stockQty <= 0) {
      activePairs.add(`${pid}:Out of Stock`);
      desired.push({
        productId: p._id,
        productName: p.productName,
        alertType: 'Out of Stock',
        severity: 'danger',
        message: `${p.productName} is out of stock (0 remaining). Reorder ${p.reorderQty} units.`,
      });
    } else if (p.stockQty <= p.minStockLevel) {
      activePairs.add(`${pid}:Low Stock`);
      desired.push({
        productId: p._id,
        productName: p.productName,
        alertType: 'Low Stock',
        severity: 'warning',
        message: `${p.productName} is low on stock (${p.stockQty} remaining, min ${p.minStockLevel}).`,
      });
    }

    if (p.stockQty > 0 && p.expiryDate) {
      if (p.expiryDate < todayStr) {
        activePairs.add(`${pid}:Expired`);
        desired.push({
          productId: p._id,
          productName: p.productName,
          alertType: 'Expired',
          severity: 'danger',
          message: `${p.productName} expired on ${p.expiryDate} (${p.stockQty} units in hand).`,
        });
      } else if (p.expiryDate >= todayStr && p.expiryDate <= thresholdStr) {
        activePairs.add(`${pid}:Near Expiry`);
        desired.push({
          productId: p._id,
          productName: p.productName,
          alertType: 'Near Expiry',
          severity: 'warning',
          message: `${p.productName} expires on ${p.expiryDate} (${p.stockQty} units in hand).`,
        });
      }
    }
  }

  const openNotifs = await Notification.find({ isResolved: false }).lean();
  const existingKeys = new Set();
  const resolveIds = [];

  for (const n of openNotifs) {
    const key = `${String(n.productId)}:${n.alertType}`;
    if (!activePairs.has(key)) {
      resolveIds.push(n._id);
    } else {
      existingKeys.add(key);
    }
  }

  if (resolveIds.length > 0) {
    await Notification.updateMany(
      { _id: { $in: resolveIds } },
      { $set: { isResolved: true, resolvedAt: new Date() } },
    );
  }

  const toInsert = desired.filter(
    (d) => !existingKeys.has(`${String(d.productId)}:${d.alertType}`),
  );
  if (toInsert.length > 0) {
    await Notification.insertMany(toInsert);
  }
}

export async function computeReorderSuggestions() {
  const categories = await Category.find().lean();
  const categoryMap = new Map(categories.map((c) => [String(c._id), c.categoryName]));
  const lowProducts = await Product.find({
    $expr: { $lte: ['$stockQty', '$minStockLevel'] },
  })
    .sort({ stockQty: 1, productName: 1 })
    .lean();

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentSalesAgg = await Sale.aggregate([
    { $match: { saleDate: { $gte: thirtyDaysAgo } } },
    { $unwind: '$items' },
    { $group: { _id: '$items.productId', units: { $sum: '$items.quantity' } } },
  ]);
  const soldMap = new Map(recentSalesAgg.map((r) => [String(r._id), Number(r.units)]));

  return lowProducts.map((p) => {
    const pid = String(p._id);
    const deficit = Math.max(0, p.minStockLevel - p.stockQty);
    return {
      productId: pid,
      productName: p.productName,
      categoryName: categoryMap.get(String(p.categoryId)) ?? 'Uncategorized',
      currentStock: p.stockQty,
      minStockLevel: p.minStockLevel,
      configuredReorderQty: p.reorderQty,
      recentUnitsSold: soldMap.get(pid) ?? 0,
      suggestedReorderQty: Math.max(p.reorderQty, deficit + p.reorderQty),
      lastCostPrice: Number(p.costPrice ?? 0),
    };
  });
}
