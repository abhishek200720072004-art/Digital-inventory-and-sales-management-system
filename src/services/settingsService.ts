import { getSupabaseClient } from '../lib/supabaseClient';
import { StoreSettings } from '../types';
import { mapSettingsRow } from './mappers';

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .single();

  if (error) throw new Error(error.message);
  return mapSettingsRow(data as Record<string, unknown>);
}

export async function saveStoreSettings(next: StoreSettings): Promise<StoreSettings> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('store_settings')
    .upsert({
      id: 1,
      shop_name: next.shopName.trim(),
      branch_name: next.branchName.trim(),
      shop_address: next.shopAddress.trim(),
      shop_phone: next.shopPhone.trim(),
      near_expiry_days: next.nearExpiryDays,
      default_tax_percent: next.defaultTaxPercent,
      currency_symbol: next.currencySymbol.trim() || '₹',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return mapSettingsRow(data as Record<string, unknown>);
}
