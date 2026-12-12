import { getSupabaseClient } from '../lib/supabaseClient';

export interface SalesSummaryRow {
  saleDay: string;
  transactions: number;
  revenue: number;
  estimatedCost: number;
  estimatedProfit: number;
}

export async function getSalesSummaryRpc(
  fromDate?: string,
  toDate?: string,
): Promise<SalesSummaryRow[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_sales_summary', {
    p_from: fromDate || null,
    p_to: toDate || null,
  });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Record<string, unknown>) => ({
    saleDay: String(r.sale_day),
    transactions: Number(r.transactions ?? 0),
    revenue: Number(r.revenue ?? 0),
    estimatedCost: Number(r.estimated_cost ?? 0),
    estimatedProfit: Number(r.estimated_profit ?? 0),
  }));
}
