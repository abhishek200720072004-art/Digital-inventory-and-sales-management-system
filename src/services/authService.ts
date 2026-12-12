import { getSupabaseClient } from '../lib/supabaseClient';
import { User } from '../types';
import { mapUserRow } from './mappers';

export async function signInWithIdentifier(
  identifier: string,
  password: string,
): Promise<{ user?: User; error?: string }> {
  const supabase = getSupabaseClient();
  const trimmed = identifier.trim();

  // Resolve username or email via security-definer RPC
  const { data: resolvedEmail, error: resolveErr } = await supabase.rpc('resolve_login_email', {
    p_identifier: trimmed,
  });

  if (resolveErr) {
    if (resolveErr.message.includes('ACCOUNT_DISABLED')) {
      return { error: 'This account has been disabled. Please contact your store administrator.' };
    }
    return { error: resolveErr.message };
  }

  const emailToUse = resolvedEmail || (trimmed.includes('@') ? trimmed : '');
  if (!emailToUse) {
    return { error: 'Invalid username/email or password.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailToUse,
    password,
  });

  if (error || !data.user) {
    return { error: 'Invalid username/email or password.' };
  }

  const profile = await fetchCurrentProfile(data.user.id);
  if (!profile) {
    await supabase.auth.signOut();
    return { error: 'User profile is missing or inactive. Contact your administrator.' };
  }
  if (!profile.isActive) {
    await supabase.auth.signOut();
    return { error: 'This account has been disabled. Please contact your store administrator.' };
  }

  return { user: profile };
}

export async function fetchCurrentProfile(userId: string): Promise<User | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;
  return mapUserRow(data as Record<string, unknown>);
}

export async function signOutSession(): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase.auth.signOut();
}
