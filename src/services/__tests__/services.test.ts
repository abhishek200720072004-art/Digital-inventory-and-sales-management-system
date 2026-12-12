import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRpc = vi.fn();
const mockInvoke = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
const mockFrom = vi.fn();

vi.mock('../../lib/supabaseClient', () => ({
  isSupabaseConfigured: true,
  getSupabaseClient: () => ({
    rpc: mockRpc,
    from: mockFrom,
    functions: { invoke: mockInvoke },
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signOut: mockSignOut,
    },
  }),
}));

import { getReorderSuggestionsRpc, markNotificationReadRpc } from '../alertService';
import { signInWithIdentifier } from '../authService';
import { deleteCategory } from '../categoryService';
import { deleteProduct } from '../productService';
import { recordPurchaseRpc } from '../purchaseService';
import { getSalesSummaryRpc } from '../reportService';
import { processSaleRpc } from '../salesService';
import { saveStoreSettings } from '../settingsService';
import { deleteSupplier } from '../supplierService';
import { createUserViaEdge } from '../userService';

describe('Supabase frontend services integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects disabled accounts during signInWithIdentifier', async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'ACCOUNT_DISABLED' },
    });
    const res = await signInWithIdentifier('neha.j', 'password123');
    expect(res.error).toContain('disabled');
    expect(mockSignInWithPassword).not.toHaveBeenCalled();
  });

  it('signs in active user via resolve_login_email and auth profile fetch', async () => {
    mockRpc.mockResolvedValueOnce({ data: 'admin@stockflow.in', error: null });
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'u-1' } },
      error: null,
    });
    mockFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: {
              user_id: 'u-1',
              name: 'Rajesh Sharma',
              username: 'admin',
              email: 'admin@stockflow.in',
              role: 'admin',
              is_active: true,
              created_at: '2026-12-01T00:00:00Z',
            },
            error: null,
          }),
        }),
      }),
    });

    const res = await signInWithIdentifier('admin', 'password123');
    expect(res.user?.role).toBe('admin');
    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: 'admin@stockflow.in',
      password: 'password123',
    });
  });

  it('translates FK delete restrictions for categories, products, and suppliers', async () => {
    const fkError = { error: { code: '23503', message: 'violates foreign key constraint' } };
    mockFrom.mockReturnValue({
      delete: () => ({
        eq: async () => fkError,
      }),
    });

    await expect(deleteCategory('cat-1')).rejects.toThrow(/products assigned/i);
    await expect(deleteProduct('prod-1')).rejects.toThrow(/existing sales or purchase/i);
    await expect(deleteSupplier('sup-1')).rejects.toThrow(/recorded purchase history/i);
  });

  it('calls atomic process_sale and record_purchase RPCs and propagates stock errors', async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'Insufficient stock for Tata Salt (available: 2, requested: 5).' },
    });

    await expect(
      processSaleRpc({
        items: [{ productId: 'p-1', quantity: 5 }],
        discount: 0,
        taxPercent: 5,
        paymentStatus: 'Paid',
      }),
    ).rejects.toThrow(/Insufficient stock/i);

    mockRpc.mockResolvedValueOnce({
      data: {
        purchase_id: 'pur-99',
        supplier_id: 'sup-1',
        supplier_name: 'Mahalaxmi',
        purchase_date: '2026-12-12',
        total_cost: 500,
        items: [],
      },
      error: null,
    });

    const purchase = await recordPurchaseRpc({
      supplierId: 'sup-1',
      purchaseDate: '2026-12-12',
      items: [{ productId: 'p-1', quantity: 10, costPrice: 50, expiryDate: null }],
    });
    expect(purchase.purchaseId).toBe('pur-99');
    expect(purchase.totalCost).toBe(500);
  });

  it('calls alerts, reports, settings, and admin-manage-user Edge Function', async () => {
    mockRpc
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({
        data: [
          {
            product_id: 'p-2',
            product_name: 'Tata Salt',
            category_name: 'Grocery',
            current_stock: 6,
            min_stock_level: 25,
            configured_reorder_qty: 50,
            recent_units_sold: 10,
            suggested_reorder_qty: 69,
            last_cost_price: 22,
          },
        ],
        error: null,
      })
      .mockResolvedValueOnce({
        data: [
          {
            sale_day: '2026-12-12',
            transactions: 2,
            revenue: 2190.3,
            estimated_cost: 1650,
            estimated_profit: 540.3,
          },
        ],
        error: null,
      });

    await markNotificationReadRpc('n-1');
    const reorders = await getReorderSuggestionsRpc();
    expect(reorders[0].suggestedReorderQty).toBe(69);

    const summary = await getSalesSummaryRpc('2026-12-01', '2026-12-12');
    expect(summary[0].estimatedProfit).toBe(540.3);

    mockInvoke.mockResolvedValueOnce({
      data: {
        user: {
          user_id: 'u-2',
          name: 'Karan',
          username: 'karan.v',
          email: 'karan@stockflow.in',
          role: 'staff',
          is_active: true,
          created_at: '2026-12-12T00:00:00Z',
        },
      },
      error: null,
    });
    const createdUser = await createUserViaEdge({
      name: 'Karan',
      username: 'karan.v',
      email: 'karan@stockflow.in',
      password: 'password123',
      role: 'staff',
    });
    expect(createdUser.username).toBe('karan.v');

    mockFrom.mockReturnValueOnce({
      upsert: () => ({
        select: () => ({
          single: async () => ({
            data: {
              shop_name: 'Sharma Supermart',
              branch_name: 'Pune Main Branch',
              shop_address: 'MG Road',
              shop_phone: '+91 98230 45120',
              near_expiry_days: 15,
              default_tax_percent: 5,
              currency_symbol: '₹',
            },
            error: null,
          }),
        }),
      }),
    });
    const savedCfg = await saveStoreSettings({
      shopName: 'Sharma Supermart',
      branchName: 'Pune Main Branch',
      shopAddress: 'MG Road',
      shopPhone: '+91 98230 45120',
      nearExpiryDays: 15,
      defaultTaxPercent: 5,
      currencySymbol: '₹',
    });
    expect(savedCfg.shopName).toBe('Sharma Supermart');
  });
});
