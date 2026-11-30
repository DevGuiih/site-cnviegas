'use server';

import { createClient } from '../../lib/supabase/server';
import { ADMIN_EMAIL, ProfileRow, profileToUser } from '../../lib/profile';
import type { User } from '../../types/library';

async function verifyAdminCaller() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.email?.trim().toLowerCase() !== ADMIN_EMAIL) {
    return { supabase, isAdmin: false, error: 'Apenas a coordenação pode gerenciar liberações.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return { supabase, isAdmin: false, error: 'Permissão de administrador necessária.' };
  }

  return { supabase, isAdmin: true };
}

/**
 * Fetches all registered users (pending approval and approved readers) from profiles.
 */
export async function fetchRegisteredUsersAction(): Promise<{ data: User[]; error?: string }> {
  const { supabase, isAdmin, error } = await verifyAdminCaller();
  if (!isAdmin) {
    return { data: [], error };
  }

  const { data, error: queryError } = await supabase
    .from('profiles')
    .select('*')
    .neq('email', ADMIN_EMAIL)
    .order('created_at', { ascending: false });

  if (queryError) {
    return { data: [], error: queryError.message };
  }

  const users = (data || []).map((row) => profileToUser(row as ProfileRow));
  return { data: users };
}

/**
 * Approves or revokes a registered user's permission to act as a reader.
 */
export async function approveReaderAction(
  targetId: string,
  approved: boolean
): Promise<{ success: boolean; error?: string }> {
  const { supabase, isAdmin, error } = await verifyAdminCaller();
  if (!isAdmin) {
    return { success: false, error };
  }

  const { error: rpcError } = await supabase.rpc('approve_reader', {
    target_id: targetId,
    approved,
  });

  if (rpcError) {
    return { success: false, error: rpcError.message };
  }

  return { success: true };
}

/**
 * Permanently deletes a reader account from auth.users (and cascades to profiles).
 */
export async function deleteReaderAction(
  targetId: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase, isAdmin, error } = await verifyAdminCaller();
  if (!isAdmin) {
    return { success: false, error };
  }

  const { error: rpcError } = await supabase.rpc('delete_reader', {
    target_id: targetId,
  });

  if (rpcError) {
    return { success: false, error: rpcError.message };
  }

  return { success: true };
}
