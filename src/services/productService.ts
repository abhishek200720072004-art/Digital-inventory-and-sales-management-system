import { getSupabaseClient } from '../lib/supabaseClient';
import { Product } from '../types';
import { mapProductRow } from './mappers';

export async function listProducts(): Promise<Product[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('product_name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapProductRow(r as Record<string, unknown>));
}

export async function createProduct(input: Omit<Product, 'productId'>): Promise<Product> {
  const supabase = getSupabaseClient();
  const sku = input.sku.trim() || `SKU-${Math.floor(1000 + Math.random() * 9000)}`;

  const { data, error } = await supabase
    .from('products')
    .insert({
      sku,
      category_id: input.categoryId,
      product_name: input.productName.trim(),
      price: input.price,
      cost_price: input.costPrice,
      stock_qty: input.stockQty,
      min_stock_level: input.minStockLevel,
      reorder_qty: input.reorderQty,
      expiry_date: input.expiryDate || null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') throw new Error('A product with this SKU already exists.');
    throw new Error(error.message);
  }
  return mapProductRow(data as Record<string, unknown>);
}

export async function updateProduct(
  productId: string,
  input: Omit<Product, 'productId'>,
): Promise<Product> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('products')
    .update({
      sku: input.sku.trim(),
      category_id: input.categoryId,
      product_name: input.productName.trim(),
      price: input.price,
      cost_price: input.costPrice,
      stock_qty: input.stockQty,
      min_stock_level: input.minStockLevel,
      reorder_qty: input.reorderQty,
      expiry_date: input.expiryDate || null,
    })
    .eq('product_id', productId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return mapProductRow(data as Record<string, unknown>);
}

export async function deleteProduct(productId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('products').delete().eq('product_id', productId);
  if (error) {
    if (error.code === '23503') {
      throw new Error('Cannot delete a product linked to existing sales or purchase records.');
    }
    throw new Error(error.message);
  }
}
