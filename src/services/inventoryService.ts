import { getSupabaseClient } from '../lib/supabaseClient';
import { ProductBatch, StockMovement } from '../types';
import { mapBatchRow, mapMovementRow } from './mappers';

export async function listActiveBatches(): Promise<ProductBatch[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('product_batches')
    .select('*')
    .gt('remaining_qty', 0)
    .order('expiry_date', { ascending: true, nullsFirst: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapBatchRow(r as Record<string, unknown>));
}

export async function listStockMovements(limit = 100): Promise<StockMovement[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('stock_movements')
    .select('*, products(product_name)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapMovementRow(r as Record<string, unknown>));
}
