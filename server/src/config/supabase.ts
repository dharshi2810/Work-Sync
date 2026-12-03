import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env';
import { ApiError } from '../utils/apiError';

let adminClient: SupabaseClient | null = null;

/**
 * Returns the server-side Supabase admin client (uses the Service Role key).
 * Because the service-role key bypasses RLS, every service method MUST enforce
 * explicit authentication, workspace ownership, and role checks before mutating or returning data.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new ApiError(
      503,
      'Supabase is not configured yet. Please set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in server/.env.'
    );
  }

  if (!adminClient) {
    adminClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}

/**
 * Creates a stateless Supabase client using the public anon key for user password sign-in
 * and token refresh operations without sharing session state across requests.
 */
export function createSupabaseAnonClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new ApiError(
      503,
      'Supabase is not configured yet. Please set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in server/.env.'
    );
  }

  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Verifies live connectivity to Supabase PostgreSQL by running a lightweight query.
 */
export async function checkDatabaseConnection(): Promise<{
  configured: boolean;
  connected: boolean;
  message: string;
}> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      connected: false,
      message: 'Supabase environment variables are not configured in server/.env.',
    };
  }

  try {
    const supabase = getSupabaseAdmin();
    const queryPromise = supabase.from('profiles').select('id').limit(1);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Supabase connection check timed out.')), 3500)
    );
    const { error, status } = await Promise.race([queryPromise, timeoutPromise]);
    if (error) {
      const detail =
        error.message ||
        error.details ||
        error.hint ||
        error.code ||
        `HTTP ${status} (${JSON.stringify(error)})`;
      return {
        configured: true,
        connected: false,
        message: `Supabase query failed: ${detail}`,
      };
    }
    return {
      configured: true,
      connected: true,
      message: 'Connected to Supabase PostgreSQL successfully.',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown connection error';
    return {
      configured: true,
      connected: false,
      message,
    };
  }
}
