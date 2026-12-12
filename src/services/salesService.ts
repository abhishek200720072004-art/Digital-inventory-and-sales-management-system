import { getSupabaseClient } from '../lib/supabaseClient';
import { PaymentStatus, Sale } from '../types';
import { mapSaleRow } from './mappers';

export interface ProcessSaleInput {
  items: { productId: string; quantity: number }[];
  discount: number;
  taxPercent: number;
  customerName?: string;
  customerPhone?: string;
  paymentStatus: PaymentStatus;
}

export async function listSales(): Promise<Sale[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('sales')
    .select('*, users(name), sale_items(*, products(product_name))')
    .order('sale_date', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapSaleRow(r as Record<string, unknown>));
}

export async function processSaleRpc(payload: ProcessSaleInput): Promise<Sale> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('process_sale', {
    p_items: payload.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    })),
    p_discount: payload.discount,
    p_tax_percent: payload.taxPercent,
    p_customer_name: payload.customerName?.trim() || 'Walk-in Customer',
    p_customer_phone: payload.customerPhone?.trim() || null,
    p_payment_status: payload.paymentStatus,
  });

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to process sale.');
  }

  return mapSaleRow(data as Record<string, unknown>);
}
