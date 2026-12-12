import { getSupabaseClient } from '../lib/supabaseClient';
import { Category } from '../types';
import { mapCategoryRow } from './mappers';

export async function listCategories(): Promise<Category[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('category_name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapCategoryRow(r as Record<string, unknown>));
}

export async function createCategory(
  input: Omit<Category, 'categoryId'>,
): Promise<Category> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .insert({
      category_name: input.categoryName.trim(),
      description: input.description?.trim() ?? '',
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') throw new Error('A category with this name already exists.');
    throw new Error(error.message);
  }
  return mapCategoryRow(data as Record<string, unknown>);
}

export async function updateCategory(
  categoryId: string,
  input: Omit<Category, 'categoryId'>,
): Promise<Category> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .update({
      category_name: input.categoryName.trim(),
      description: input.description?.trim() ?? '',
    })
    .eq('category_id', categoryId)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') throw new Error('Another category already uses this name.');
    throw new Error(error.message);
  }
  return mapCategoryRow(data as Record<string, unknown>);
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('categories').delete().eq('category_id', categoryId);
  if (error) {
    if (error.code === '23503') {
      throw new Error('Cannot delete a category that still has products assigned to it.');
    }
    throw new Error(error.message);
  }
}
