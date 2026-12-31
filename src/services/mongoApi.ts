import { mongoRequest, setStoredMongoToken } from '../lib/mongoApiClient';
import {
  Category,
  DbNotification,
  PaymentStatus,
  Product,
  ProductBatch,
  Purchase,
  ReorderSuggestion,
  Sale,
  StockMovement,
  StoreSettings,
  Supplier,
  User,
  UserRole,
} from '../types';

export interface RecordPurchaseInput {
  supplierId: string;
  purchaseDate: string;
  items: {
    productId: string;
    quantity: number;
    costPrice: number;
    expiryDate: string | null;
  }[];
}

export interface ProcessSaleInput {
  items: { productId: string; quantity: number }[];
  discount: number;
  taxPercent: number;
  customerName?: string;
  customerPhone?: string;
  paymentStatus: PaymentStatus;
}

export interface SalesSummaryRow {
  saleDay: string;
  transactions: number;
  revenue: number;
  estimatedCost: number;
  estimatedProfit: number;
}

export async function mongoLogin(
  identifier: string,
  password: string,
): Promise<{ token: string; user: User }> {
  const res = await mongoRequest<{ token: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  setStoredMongoToken(res.token);
  return res;
}

export async function mongoGetMe(): Promise<User> {
  const res = await mongoRequest<{ user: User }>('/auth/me');
  return res.user;
}

export async function mongoLogout(): Promise<void> {
  try {
    await mongoRequest<{ ok: boolean }>('/auth/logout', { method: 'POST' });
  } finally {
    setStoredMongoToken(null);
  }
}

export const mongoListCategories = () => mongoRequest<Category[]>('/categories');
export const mongoCreateCategory = (input: Omit<Category, 'categoryId'>) =>
  mongoRequest<Category>('/categories', { method: 'POST', body: JSON.stringify(input) });
export const mongoUpdateCategory = (categoryId: string, input: Omit<Category, 'categoryId'>) =>
  mongoRequest<Category>(`/categories/${categoryId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
export const mongoDeleteCategory = (categoryId: string) =>
  mongoRequest<{ ok: boolean }>(`/categories/${categoryId}`, { method: 'DELETE' });

export const mongoListProducts = () => mongoRequest<Product[]>('/products');
export const mongoCreateProduct = (input: Omit<Product, 'productId'>) =>
  mongoRequest<Product>('/products', { method: 'POST', body: JSON.stringify(input) });
export const mongoUpdateProduct = (productId: string, input: Omit<Product, 'productId'>) =>
  mongoRequest<Product>(`/products/${productId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
export const mongoDeleteProduct = (productId: string) =>
  mongoRequest<{ ok: boolean }>(`/products/${productId}`, { method: 'DELETE' });

export const mongoListBatches = () => mongoRequest<ProductBatch[]>('/inventory/batches');
export const mongoListMovements = () => mongoRequest<StockMovement[]>('/inventory/movements');

export const mongoListSuppliers = () => mongoRequest<Supplier[]>('/suppliers');
export const mongoCreateSupplier = (input: Omit<Supplier, 'supplierId'>) =>
  mongoRequest<Supplier>('/suppliers', { method: 'POST', body: JSON.stringify(input) });
export const mongoUpdateSupplier = (supplierId: string, input: Omit<Supplier, 'supplierId'>) =>
  mongoRequest<Supplier>(`/suppliers/${supplierId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
export const mongoDeleteSupplier = (supplierId: string) =>
  mongoRequest<{ ok: boolean }>(`/suppliers/${supplierId}`, { method: 'DELETE' });

export const mongoListPurchases = () => mongoRequest<Purchase[]>('/purchases');
export const mongoRecordPurchase = (payload: RecordPurchaseInput) =>
  mongoRequest<Purchase>('/purchases', { method: 'POST', body: JSON.stringify(payload) });

export const mongoListSales = () => mongoRequest<Sale[]>('/sales');
export const mongoProcessSale = (payload: ProcessSaleInput) =>
  mongoRequest<Sale>('/sales', { method: 'POST', body: JSON.stringify(payload) });

export const mongoListNotifications = () => mongoRequest<DbNotification[]>('/alerts/notifications');
export const mongoMarkNotificationRead = (notificationId: string) =>
  mongoRequest<DbNotification>(`/alerts/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
export const mongoGetReorderSuggestions = () =>
  mongoRequest<ReorderSuggestion[]>('/alerts/reorder-suggestions');

export const mongoGetSalesSummary = (from?: string, to?: string) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  return mongoRequest<SalesSummaryRow[]>(`/reports/sales-summary${qs ? `?${qs}` : ''}`);
};

export const mongoListUsers = () => mongoRequest<User[]>('/users');
export const mongoCreateUser = (input: {
  name: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
}) => mongoRequest<User>('/users', { method: 'POST', body: JSON.stringify(input) });
export const mongoUpdateUser = (
  userId: string,
  input: { name: string; username: string; email: string; role: UserRole },
) => mongoRequest<User>(`/users/${userId}`, { method: 'PUT', body: JSON.stringify(input) });
export const mongoToggleUserStatus = (userId: string, isActive: boolean) =>
  mongoRequest<User>(`/users/${userId}/toggle-status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });

export const mongoGetSettings = () => mongoRequest<StoreSettings>('/settings');
export const mongoSaveSettings = (next: StoreSettings) =>
  mongoRequest<StoreSettings>('/settings', { method: 'PUT', body: JSON.stringify(next) });
