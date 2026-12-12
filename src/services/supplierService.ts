import { getSupabaseClient } from '../lib/supabaseClient';
import { Supplier } from '../types';
import { mapSupplierRow } from './mappers';

export async function listSuppliers(): Promise<Supplier[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .order('supplier_name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapSupplierRow(r as Record<string, unknown>));
}

export async function createSupplier(
  input: Omit<Supplier, 'supplierId'>,
): Promise<Supplier> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('suppliers')
    .insert({
      supplier_name: input.supplierName.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      email: input.email?.trim() || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return mapSupplierRow(data as Record<string, unknown>);
}

export async function updateSupplier(
  supplierId: string,
  input: Omit<Supplier, 'supplierId'>,
): Promise<Supplier> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('suppliers')
    .update({
      supplier_name: input.supplierName.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      email: input.email?.trim() || null,
    })
    .eq('supplier_id', supplierId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return mapSupplierRow(data as Record<string, unknown>);
}

export async function deleteSupplier(supplierId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('suppliers').delete().eq('supplier_id', supplierId);
  if (error) {
    if (error.code === '23503') {
      throw new Error('Cannot delete a supplier with recorded purchase history.');
    }
    throw new Error(error.message);
  }
}
