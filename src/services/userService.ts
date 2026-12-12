import { getSupabaseClient } from '../lib/supabaseClient';
import { User, UserRole } from '../types';
import { mapUserRow } from './mappers';

export async function listUsers(): Promise<User[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapUserRow(r as Record<string, unknown>));
}

export async function createUserViaEdge(input: {
  name: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<User> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.functions.invoke('admin-manage-user', {
    body: {
      action: 'create_user',
      ...input,
    },
  });

  if (error) throw new Error(error.message);
  const payload = data as { user?: Record<string, unknown>; error?: string };
  if (payload?.error || !payload?.user) {
    throw new Error(payload?.error ?? 'Failed to create user.');
  }
  return mapUserRow(payload.user);
}

export async function updateUserViaEdge(
  userId: string,
  input: { name: string; username: string; email: string; role: UserRole },
): Promise<User> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.functions.invoke('admin-manage-user', {
    body: {
      action: 'update_user',
      userId,
      ...input,
    },
  });

  if (error) throw new Error(error.message);
  const payload = data as { user?: Record<string, unknown>; error?: string };
  if (payload?.error || !payload?.user) {
    throw new Error(payload?.error ?? 'Failed to update user.');
  }
  return mapUserRow(payload.user);
}

export async function toggleUserStatusViaEdge(
  userId: string,
  isActive: boolean,
): Promise<User> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.functions.invoke('admin-manage-user', {
    body: {
      action: 'toggle_status',
      userId,
      isActive,
    },
  });

  if (error) throw new Error(error.message);
  const payload = data as { user?: Record<string, unknown>; error?: string };
  if (payload?.error || !payload?.user) {
    throw new Error(payload?.error ?? 'Failed to update user status.');
  }
  return mapUserRow(payload.user);
}
