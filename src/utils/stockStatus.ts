import { AlertItem, Category, Product, ReorderSuggestion, Sale, StockStatus } from '../types';
import { parseDateValue } from './formatters';

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function isExpiredDate(expiryDate: string | null, referenceDate = new Date()): boolean {
  if (!expiryDate) return false;
  const exp = startOfDay(parseDateValue(expiryDate));
  if (Number.isNaN(exp.getTime())) return false;
  return exp.getTime() < startOfDay(referenceDate).getTime();
}

export function isNearExpiryDate(
  expiryDate: string | null,
  nearExpiryDays = 15,
  referenceDate = new Date(),
): boolean {
  if (!expiryDate) return false;
  const exp = startOfDay(parseDateValue(expiryDate));
  if (Number.isNaN(exp.getTime())) return false;
  const today = startOfDay(referenceDate);
  const threshold = new Date(today);
  threshold.setDate(threshold.getDate() + Math.max(0, nearExpiryDays));
  return exp.getTime() >= today.getTime() && exp.getTime() <= threshold.getTime();
}

export function getProductStockStatus(
  product: Pick<Product, 'stockQty' | 'minStockLevel' | 'expiryDate'>,
  nearExpiryDays = 15,
  referenceDate = new Date(),
): StockStatus {
  if (product.stockQty <= 0) return 'Out of Stock';
  if (isExpiredDate(product.expiryDate, referenceDate)) return 'Expired';
  if (isNearExpiryDate(product.expiryDate, nearExpiryDays, referenceDate)) return 'Near Expiry';
  if (product.stockQty <= product.minStockLevel) return 'Low Stock';
  return 'In Stock';
}

export function buildAlertsList(
  products: Product[],
  categories: Category[],
  nearExpiryDays = 15,
  referenceDate = new Date(),
): AlertItem[] {
  const categoryMap = new Map(categories.map((c) => [c.categoryId, c.categoryName]));
  const alerts: AlertItem[] = [];

  for (const product of products) {
    const categoryName = categoryMap.get(product.categoryId) ?? 'Uncategorized';

    if (product.stockQty <= 0) {
      alerts.push({
        id: `out-${product.productId}`,
        type: 'Out of Stock',
        severity: 'danger',
        productId: product.productId,
        productName: product.productName,
        categoryName,
        currentQty: product.stockQty,
        minStockLevel: product.minStockLevel,
        expiryDate: product.expiryDate,
        recommendedAction: `Order ${product.reorderQty} units immediately`,
      });
    } else if (product.stockQty <= product.minStockLevel) {
      alerts.push({
        id: `low-${product.productId}`,
        type: 'Low Stock',
        severity: 'warning',
        productId: product.productId,
        productName: product.productName,
        categoryName,
        currentQty: product.stockQty,
        minStockLevel: product.minStockLevel,
        expiryDate: product.expiryDate,
        recommendedAction: `Restock ${product.reorderQty} units (below min ${product.minStockLevel})`,
      });
    }

    if (product.stockQty > 0 && isExpiredDate(product.expiryDate, referenceDate)) {
      alerts.push({
        id: `exp-${product.productId}`,
        type: 'Expired',
        severity: 'danger',
        productId: product.productId,
        productName: product.productName,
        categoryName,
        currentQty: product.stockQty,
        minStockLevel: product.minStockLevel,
        expiryDate: product.expiryDate,
        recommendedAction: 'Remove expired batch from shelves immediately',
      });
    } else if (
      product.stockQty > 0 &&
      isNearExpiryDate(product.expiryDate, nearExpiryDays, referenceDate)
    ) {
      alerts.push({
        id: `near-${product.productId}`,
        type: 'Near Expiry',
        severity: 'warning',
        productId: product.productId,
        productName: product.productName,
        categoryName,
        currentQty: product.stockQty,
        minStockLevel: product.minStockLevel,
        expiryDate: product.expiryDate,
        recommendedAction: 'Prioritize clearance or apply promotional discount',
      });
    }
  }

  return alerts;
}

export function buildReorderSuggestions(
  products: Product[],
  categories: Category[],
  sales: Sale[],
  referenceDate = new Date(),
): ReorderSuggestion[] {
  const categoryMap = new Map(categories.map((c) => [c.categoryId, c.categoryName]));
  const thirtyDaysAgo = new Date(referenceDate);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const soldByProduct = new Map<string, number>();
  for (const sale of sales) {
    const saleTime = new Date(sale.saleDate).getTime();
    if (Number.isNaN(saleTime) || saleTime < thirtyDaysAgo.getTime()) continue;
    for (const item of sale.items) {
      soldByProduct.set(
        item.productId,
        (soldByProduct.get(item.productId) ?? 0) + item.quantity,
      );
    }
  }

  return products
    .filter((p) => p.stockQty <= p.minStockLevel)
    .map((p) => {
      const recentUnitsSold = soldByProduct.get(p.productId) ?? 0;
      const deficit = Math.max(0, p.minStockLevel - p.stockQty);
      const suggestedReorderQty = Math.max(p.reorderQty, deficit + p.reorderQty);
      return {
        productId: p.productId,
        productName: p.productName,
        categoryName: categoryMap.get(p.categoryId) ?? 'Uncategorized',
        currentStock: p.stockQty,
        minStockLevel: p.minStockLevel,
        configuredReorderQty: p.reorderQty,
        recentUnitsSold,
        suggestedReorderQty,
        lastCostPrice: p.costPrice,
      };
    })
    .sort((a, b) => a.currentStock - b.currentStock);
}
