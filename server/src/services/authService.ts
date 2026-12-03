import { createSupabaseAnonClient, getSupabaseAdmin } from '../config/supabase';
import { AuthUser, UserRole } from '../types';
import { ApiError } from '../utils/apiError';
import { logActivity } from './activityService';

export async function loginWithEmailPassword(
  email: string,
  password: string,
  expectedRole?: UserRole
) {
  const anonClient = createSupabaseAnonClient();
  const { data, error } = await anonClient.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error || !data.user || !data.session) {
    throw new ApiError(401, error?.message || 'Invalid email or password.');
  }

  const admin = getSupabaseAdmin();
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select(
      'id, email, full_name, role, job_title, department, avatar_url, manager_id, theme_preference, notifications_enabled, email_digest_enabled'
    )
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    throw new ApiError(403, 'Account profile not found. Please contact your workspace manager.');
  }

  const typedProfile = profile as AuthUser;

  if (expectedRole && typedProfile.role !== expectedRole) {
    throw new ApiError(
      403,
      `This account is registered as a ${typedProfile.role === 'MANAGER' ? 'Manager' : 'Member'}. Please switch to the ${typedProfile.role === 'MANAGER' ? 'Manager Login' : 'Member Login'} tab.`
    );
  }

  await logActivity({
    actorId: typedProfile.id,
    action: 'Signed in to WorkSync',
    entityType: 'auth',
    entityId: typedProfile.id,
    entityTitle: typedProfile.email,
  });

  return {
    user: typedProfile,
    session: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at ?? null,
    },
  };
}

export async function refreshUserSession(refreshToken: string) {
  const anonClient = createSupabaseAnonClient();
  const { data, error } = await anonClient.auth.refreshSession({ refresh_token: refreshToken });

  if (error || !data.session || !data.user) {
    throw new ApiError(401, 'Session refresh failed. Please sign in again.');
  }

  const admin = getSupabaseAdmin();
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select(
      'id, email, full_name, role, job_title, department, avatar_url, manager_id, theme_preference, notifications_enabled, email_digest_enabled'
    )
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    throw new ApiError(403, 'Account profile not found.');
  }

  return {
    user: profile as AuthUser,
    session: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at ?? null,
    },
  };
}

export async function logoutUser(user: AuthUser): Promise<void> {
  const admin = getSupabaseAdmin();
  await admin.auth.admin.signOut(user.id).catch(() => undefined);
  await logActivity({
    actorId: user.id,
    action: 'Signed out of WorkSync',
    entityType: 'auth',
    entityId: user.id,
    entityTitle: user.email,
  });
}
