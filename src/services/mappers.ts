import {
  Category,
  DbNotification,
  PaymentStatus,
  Product,
  ProductBatch,
  Purchase,
  PurchaseItem,
  ReorderSuggestion,
  Sale,
  SaleItem,
  StockMovement,
  StoreSettings,
  Supplier,
  User,
  UserRole,
} from '../types';

export function mapUserRow(row: Record<string, unknown>): User {
  return {
    userId: String(row.user_id),
    name: String(row.name ?? ''),
    username: String(row.username ?? ''),
    email: String(row.email ?? ''),
    role: (row.role === 'admin' ? 'admin' : 'staff') as UserRole,
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at ?? ''),
  };
}

export function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    categoryId: String(row.category_id),
    categoryName: String(row.category_name ?? ''),
    description: String(row.description ?? ''),
  };
}

export function mapProductRow(row: Record<string, unknown>): Product {
  return {
    productId: String(row.product_id),
    sku: String(row.sku ?? ''),
    categoryId: String(row.category_id),
    productName: String(row.product_name ?? ''),
    price: Number(row.price ?? 0),
    costPrice: Number(row.cost_price ?? 0),
    stockQty: Number(row.stock_qty ?? 0),
    minStockLevel: Number(row.min_stock_level ?? 0),
    reorderQty: Number(row.reorder_qty ?? 0),
    expiryDate: row.expiry_date ? String(row.expiry_date) : null,
  };
}

export function mapSupplierRow(row: Record<string, unknown>): Supplier {
  return {
    supplierId: String(row.supplier_id),
    supplierName: String(row.supplier_name ?? ''),
    phone: String(row.phone ?? ''),
    address: String(row.address ?? ''),
    email: row.email ? String(row.email) : undefined,
  };
}

export function mapPurchaseRow(row: Record<string, unknown>): Purchase {
  const supplierObj = row.suppliers as Record<string, unknown> | null | undefined;
  const rawItems = (row.purchase_items as Record<string, unknown>[] | null | undefined) ?? [];

  const items: PurchaseItem[] = rawItems.map((item) => {
    const prod = item.products as Record<string, unknown> | null | undefined;
    return {
      purchaseItemId: String(item.purchase_item_id),
      purchaseId: String(item.purchase_id ?? row.purchase_id),
      productId: String(item.product_id),
      productName: String(item.product_name ?? prod?.product_name ?? 'Product'),
      quantity: Number(item.quantity ?? 0),
      costPrice: Number(item.cost_price ?? 0),
      expiryDate: item.expiry_date ? String(item.expiry_date) : null,
    };
  });

  return {
    purchaseId: String(row.purchase_id),
    supplierId: String(row.supplier_id),
    supplierName: String(row.supplier_name ?? supplierObj?.supplier_name ?? 'Supplier'),
    purchaseDate: String(row.purchase_date ?? ''),
    totalCost: Number(row.total_cost ?? 0),
    items,
  };
}

export function mapSaleRow(row: Record<string, unknown>): Sale {
  const userObj = row.users as Record<string, unknown> | null | undefined;
  const rawItems = (row.sale_items as Record<string, unknown>[] | null | undefined) ?? [];
  const items: SaleItem[] = rawItems.map((item, idx) => {
    const prod = item.products as Record<string, unknown> | null | undefined;
    return {
      saleItemId: String(item.sale_item_id ?? `${row.sale_id}-${idx}`),
      saleId: String(item.sale_id ?? row.sale_id),
      productId: String(item.product_id),
      productName: String(item.product_name ?? prod?.product_name ?? 'Product'),
      quantity: Number(item.quantity ?? 0),
      unitPrice: Number(item.unit_price ?? 0),
      costPriceSnapshot: Number(item.cost_price_snapshot ?? 0),
    };
  });

  return {
    saleId: String(row.sale_id),
    userId: String(row.user_id),
    staffName: String(row.staff_name ?? userObj?.name ?? 'Staff'),
    billNumber: String(row.bill_number ?? ''),
    saleDate: String(row.sale_date ?? ''),
    customerName: row.customer_name ? String(row.customer_name) : 'Walk-in Customer',
    customerPhone: row.customer_phone ? String(row.customer_phone) : undefined,
    paymentStatus: (row.payment_status as PaymentStatus) ?? 'Paid',
    subtotal: Number(row.subtotal ?? 0),
    discount: Number(row.discount ?? 0),
    tax: Number(row.tax ?? 0),
    totalAmount: Number(row.total_amount ?? 0),
    items,
  };
}

export function mapSettingsRow(row: Record<string, unknown>): StoreSettings {
  return {
    shopName: String(row.shop_name ?? 'Sharma Supermart'),
    branchName: String(row.branch_name ?? 'Main Branch'),
    shopAddress: String(row.shop_address ?? ''),
    shopPhone: String(row.shop_phone ?? ''),
    nearExpiryDays: Number(row.near_expiry_days ?? 15),
    defaultTaxPercent: Number(row.default_tax_percent ?? 5),
    currencySymbol: String(row.currency_symbol ?? '₹'),
  };
}

export function mapMovementRow(row: Record<string, unknown>): StockMovement {
  const prod = row.products as Record<string, unknown> | null | undefined;
  return {
    id: String(row.movement_id),
    date: String(row.created_at ?? ''),
    productId: String(row.product_id),
    productName: String(prod?.product_name ?? 'Product'),
    type: (row.movement_type as StockMovement['type']) ?? 'Adjustment',
    reference: String(row.reference ?? ''),
    quantityChange: Number(row.quantity_change ?? 0),
  };
}

export function mapBatchRow(row: Record<string, unknown>): ProductBatch {
  return {
    batchId: String(row.batch_id),
    productId: String(row.product_id),
    purchaseItemId: row.purchase_item_id ? String(row.purchase_item_id) : null,
    initialQty: Number(row.initial_qty ?? 0),
    remainingQty: Number(row.remaining_qty ?? 0),
    costPrice: Number(row.cost_price ?? 0),
    expiryDate: row.expiry_date ? String(row.expiry_date) : null,
    receivedAt: String(row.received_at ?? ''),
  };
}

export function mapNotificationRow(row: Record<string, unknown>): DbNotification {
  const prod = row.products as Record<string, unknown> | null | undefined;
  return {
    notificationId: String(row.notification_id),
    productId: String(row.product_id),
    productName: prod?.product_name ? String(prod.product_name) : undefined,
    alertType: row.alert_type as DbNotification['alertType'],
    severity: row.severity === 'danger' ? 'danger' : 'warning',
    message: String(row.message ?? ''),
    isRead: Boolean(row.is_read),
    isResolved: Boolean(row.is_resolved),
    createdAt: String(row.created_at ?? ''),
  };
}

export function mapReorderRow(row: Record<string, unknown>): ReorderSuggestion {
  return {
    productId: String(row.product_id),
    productName: String(row.product_name ?? ''),
    categoryName: String(row.category_name ?? 'Uncategorized'),
    currentStock: Number(row.current_stock ?? 0),
    minStockLevel: Number(row.min_stock_level ?? 0),
    configuredReorderQty: Number(row.configured_reorder_qty ?? 0),
    recentUnitsSold: Number(row.recent_units_sold ?? 0),
    suggestedReorderQty: Number(row.suggested_reorder_qty ?? 0),
    lastCostPrice: Number(row.last_cost_price ?? 0),
  };
}
