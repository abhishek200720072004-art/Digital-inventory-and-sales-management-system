import { getSupabaseClient } from '../lib/supabaseClient';
import { Purchase } from '../types';
import { mapPurchaseRow } from './mappers';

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

export async function listPurchases(): Promise<Purchase[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('purchases')
    .select('*, suppliers(supplier_name), purchase_items(*, products(product_name))')
    .order('purchase_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapPurchaseRow(r as Record<string, unknown>));
}

export async function recordPurchaseRpc(payload: RecordPurchaseInput): Promise<Purchase> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('record_purchase', {
    p_supplier_id: payload.supplierId,
    p_purchase_date: payload.purchaseDate,
    p_items: payload.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
      cost_price: item.costPrice,
      expiry_date: item.expiryDate,
    })),
  });

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to record purchase.');
  }

  return mapPurchaseRow(data as Record<string, unknown>);
}
