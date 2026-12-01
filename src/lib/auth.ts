import { supabase } from './supabase';
import { User, UserRole } from './types';

export async function checkAccountAccess() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data, error } = await supabase
    .from('users')
    .select('id, role, account_status')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !data) return null;
  if (data.account_status !== 'active') {
    return { ...data, allowed: false };
  }
  return { ...data, allowed: true };
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  const access = await checkAccountAccess();
  if (access && !access.allowed) {
    await supabase.auth.signOut();
    throw new Error(
      access.account_status === 'pending'
        ? 'Akun Anda masih menunggu verifikasi Admin.'
        : `Akun Anda berstatus ${access.account_status}. Hubungi Admin.`
    );
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) return null;

    const { data, error: dbError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (dbError) {
      console.error('DB error fetching user:', dbError);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in getCurrentUser:', error);
    return null;
  }
}

export async function getUserRole(): Promise<UserRole | null> {
  const user = await getCurrentUser();
  return user?.role ?? null;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });

  if (error) throw error;
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
}
