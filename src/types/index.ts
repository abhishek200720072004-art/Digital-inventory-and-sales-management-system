export type UserRole = 'admin' | 'staff';

export interface User {
  userId: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  categoryId: string;
  categoryName: string;
  description?: string;
}

export interface Product {
  productId: string;
  sku: string;
  categoryId: string;
  productName: string;
  price: number;
  costPrice: number;
  stockQty: number;
  minStockLevel: number;
  reorderQty: number;
  expiryDate: string | null;
}

export interface SaleItem {
  saleItemId: string;
  saleId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  costPriceSnapshot: number;
}

export type PaymentStatus = 'Paid' | 'Pending' | 'Partial';

export interface Sale {
  saleId: string;
  userId: string;
  staffName: string;
  billNumber: string;
  saleDate: string;
  customerName?: string;
  customerPhone?: string;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  items: SaleItem[];
}

export interface Supplier {
  supplierId: string;
  supplierName: string;
  phone: string;
  address: string;
  email?: string;
}

export interface PurchaseItem {
  purchaseItemId: string;
  purchaseId: string;
  productId: string;
  productName: string;
  quantity: number;
  costPrice: number;
  expiryDate: string | null;
}

export interface Purchase {
  purchaseId: string;
  supplierId: string;
  supplierName: string;
  purchaseDate: string;
  totalCost: number;
  items: PurchaseItem[];
}

export interface StoreSettings {
  shopName: string;
  branchName: string;
  shopAddress: string;
  shopPhone: string;
  nearExpiryDays: number;
  defaultTaxPercent: number;
  currencySymbol: string;
}

export type StockStatus =
  | 'In Stock'
  | 'Low Stock'
  | 'Out of Stock'
  | 'Near Expiry'
  | 'Expired';

export type AlertSeverity = 'danger' | 'warning';

export interface AlertItem {
  id: string;
  type: 'Out of Stock' | 'Low Stock' | 'Near Expiry' | 'Expired';
  severity: AlertSeverity;
  productId: string;
  productName: string;
  categoryName: string;
  currentQty: number;
  minStockLevel: number;
  expiryDate: string | null;
  recommendedAction: string;
}

export interface ReorderSuggestion {
  productId: string;
  productName: string;
  categoryName: string;
  currentStock: number;
  minStockLevel: number;
  configuredReorderQty: number;
  recentUnitsSold: number;
  suggestedReorderQty: number;
  lastCostPrice: number;
}

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  type: 'Sale' | 'Purchase' | 'Adjustment';
  reference: string;
  quantityChange: number;
}

export interface ProductBatch {
  batchId: string;
  productId: string;
  purchaseItemId: string | null;
  initialQty: number;
  remainingQty: number;
  costPrice: number;
  expiryDate: string | null;
  receivedAt: string;
}

export interface DbNotification {
  notificationId: string;
  productId: string;
  productName?: string;
  alertType: 'Out of Stock' | 'Low Stock' | 'Near Expiry' | 'Expired';
  severity: AlertSeverity;
  message: string;
  isRead: boolean;
  isResolved: boolean;
  createdAt: string;
}
