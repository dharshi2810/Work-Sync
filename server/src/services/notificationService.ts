import { getSupabaseAdmin } from '../config/supabase';
import { AuthUser } from '../types';
import { ApiError } from '../utils/apiError';

interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: 'task_assigned' | 'task_updated' | 'project_assigned' | 'deadline' | 'system';
  relatedProjectId?: string | null;
  relatedTaskId?: string | null;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('notifications').insert({
      user_id: input.userId,
      title: input.title,
      message: input.message,
      type: input.type,
      related_project_id: input.relatedProjectId ?? null,
      related_task_id: input.relatedTaskId ?? null,
    });
  } catch {
    // Non-blocking notification insert
  }
}

export async function listNotifications(user: AuthUser) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    throw new ApiError(500, `Failed to load notifications: ${error.message}`);
  }
  return data ?? [];
}

export async function markNotificationRead(user: AuthUser, notificationId: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error || !data) {
    throw new ApiError(404, 'Notification not found.');
  }
  return data;
}

export async function markAllNotificationsRead(user: AuthUser) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false);

  if (error) {
    throw new ApiError(500, `Failed to update notifications: ${error.message}`);
  }
}

export async function listRecentActivities(user: AuthUser) {
  const supabase = getSupabaseAdmin();
  if (user.role === 'MANAGER') {
    const { data: ownedProjects } = await supabase
      .from('projects')
      .select('id')
      .eq('owner_id', user.id);

    const projectIds = (ownedProjects ?? []).map((p) => p.id);
    let query = supabase
      .from('activity_logs')
      .select('*, actor:profiles!activity_logs_actor_id_fkey(id, full_name, role), project:projects(id, name)')
      .order('created_at', { ascending: false })
      .limit(20);

    if (projectIds.length > 0) {
      query = query.or(`actor_id.eq.${user.id},project_id.in.(${projectIds.join(',')})`);
    } else {
      query = query.eq('actor_id', user.id);
    }

    const { data, error } = await query;
    if (error) {
      throw new ApiError(500, `Failed to fetch activities: ${error.message}`);
    }
    return data ?? [];
  }

  const { data: memberships } = await supabase
    .from('project_members')
    .select('project_id')
    .eq('member_id', user.id);
  const memberProjectIds = (memberships ?? []).map((m) => m.project_id);

  let query = supabase
    .from('activity_logs')
    .select('*, actor:profiles!activity_logs_actor_id_fkey(id, full_name, role), project:projects(id, name)')
    .order('created_at', { ascending: false })
    .limit(20);

  if (memberProjectIds.length > 0) {
    query = query.or(`actor_id.eq.${user.id},project_id.in.(${memberProjectIds.join(',')})`);
  } else {
    query = query.eq('actor_id', user.id);
  }

  const { data, error } = await query;
  if (error) {
    throw new ApiError(500, `Failed to fetch activities: ${error.message}`);
  }
  return data ?? [];
}
