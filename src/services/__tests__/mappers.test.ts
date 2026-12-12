import { describe, expect, it } from 'vitest';
import {
  mapCategoryRow,
  mapNotificationRow,
  mapProductRow,
  mapPurchaseRow,
  mapReorderRow,
  mapSaleRow,
  mapUserRow,
} from '../mappers';

describe('Supabase row mappers', () => {
  it('maps user, category, and product rows cleanly', () => {
    const user = mapUserRow({
      user_id: 'u-1',
      name: 'Rajesh Sharma',
      username: 'admin',
      email: 'admin@stockflow.in',
      role: 'admin',
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
    });
    expect(user.role).toBe('admin');
    expect(user.isActive).toBe(true);

    const cat = mapCategoryRow({
      category_id: 'c-1',
      category_name: 'Grocery',
      description: 'Staples',
    });
    expect(cat.categoryName).toBe('Grocery');

    const prod = mapProductRow({
      product_id: 'p-1',
      sku: 'SKU-1001',
      category_id: 'c-1',
      product_name: 'Atta 5kg',
      price: '245.00',
      cost_price: '205.00',
      stock_qty: 48,
      min_stock_level: 20,
      reorder_qty: 40,
      expiry_date: '2027-04-18',
    });
    expect(prod.price).toBe(245);
    expect(prod.expiryDate).toBe('2027-04-18');
  });

  it('maps sale, purchase, reorder, and notification rows', () => {
    const sale = mapSaleRow({
      sale_id: 's-1',
      user_id: 'u-1',
      staff_name: 'Priya Nair',
      bill_number: 'INV-20261212-0001',
      sale_date: '2026-12-12T10:00:00Z',
      customer_name: 'Anil',
      payment_status: 'Paid',
      subtotal: 100,
      discount: 10,
      tax: 4.5,
      total_amount: 94.5,
      sale_items: [
        {
          product_id: 'p-1',
          product_name: 'Salt',
          quantity: 2,
          unit_price: 50,
          cost_price_snapshot: 40,
        },
      ],
    });
    expect(sale.items).toHaveLength(1);
    expect(sale.totalAmount).toBe(94.5);

    const purchase = mapPurchaseRow({
      purchase_id: 'pur-1',
      supplier_id: 'sup-1',
      suppliers: { supplier_name: 'Mahalaxmi' },
      purchase_date: '2026-12-12',
      total_cost: 1000,
      purchase_items: [
        {
          purchase_item_id: 'pi-1',
          product_id: 'p-1',
          products: { product_name: 'Salt' },
          quantity: 50,
          cost_price: 20,
          expiry_date: null,
        },
      ],
    });
    expect(purchase.supplierName).toBe('Mahalaxmi');
    expect(purchase.items[0].productName).toBe('Salt');

    const reorder = mapReorderRow({
      product_id: 'p-2',
      product_name: 'Tata Salt',
      category_name: 'Grocery',
      current_stock: 6,
      min_stock_level: 25,
      configured_reorder_qty: 50,
      recent_units_sold: 14,
      suggested_reorder_qty: 69,
      last_cost_price: 22,
    });
    expect(reorder.suggestedReorderQty).toBe(69);

    const notif = mapNotificationRow({
      notification_id: 'n-1',
      product_id: 'p-2',
      products: { product_name: 'Tata Salt' },
      alert_type: 'Low Stock',
      severity: 'warning',
      message: 'Low stock',
      is_read: false,
      is_resolved: false,
      created_at: '2026-12-12T10:00:00Z',
    });
    expect(notif.alertType).toBe('Low Stock');
    expect(notif.isRead).toBe(false);
  });
});
