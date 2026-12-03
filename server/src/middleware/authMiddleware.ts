import { NextFunction, Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';
import { AuthUser } from '../types';
import { ApiError } from '../utils/apiError';

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Please sign in.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is missing.');
    }

    const supabase = getSupabaseAdmin();
    const { data: userData, error: authError } = await supabase.auth.getUser(token);

    if (authError || !userData.user) {
      throw new ApiError(401, 'Invalid or expired session. Please sign in again.');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select(
        'id, email, full_name, role, job_title, department, avatar_url, manager_id, theme_preference, notifications_enabled, email_digest_enabled'
      )
      .eq('id', userData.user.id)
      .single();

    if (profileError || !profile) {
      throw new ApiError(
        403,
        'User profile was not found in the database. Ensure schema.sql triggers are installed.'
      );
    }

    req.user = profile as AuthUser;
    req.accessToken = token;
    next();
  } catch (err) {
    next(err);
  }
}
