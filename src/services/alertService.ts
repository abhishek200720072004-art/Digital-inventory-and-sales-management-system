import { getSupabaseClient } from '../lib/supabaseClient';
import { DbNotification, ReorderSuggestion } from '../types';
import { mapNotificationRow, mapReorderRow } from './mappers';

export async function listActiveNotifications(): Promise<DbNotification[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('notifications')
    .select('*, products(product_name)')
    .eq('is_resolved', false)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapNotificationRow(r as Record<string, unknown>));
}

export async function markNotificationReadRpc(notificationId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('mark_notification_read', {
    p_notification_id: notificationId,
  });
  if (error) throw new Error(error.message);
}

export async function getReorderSuggestionsRpc(): Promise<ReorderSuggestion[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_reorder_suggestions');
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Record<string, unknown>) => mapReorderRow(r));
}
