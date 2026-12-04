import { createSupabaseAnonClient, getSupabaseAdmin } from '../config/supabase';
import { AuthUser, ThemePreference } from '../types';
import { ApiError } from '../utils/apiError';
import { logActivity } from './activityService';
import { listRecentActivities } from './notificationService';
import { listProjects } from './projectService';
import { listTasks } from './taskService';

export interface UpdateProfileInput {
  full_name?: string;
  job_title?: string;
  department?: string;
  avatar_url?: string | null;
  theme_preference?: ThemePreference;
  notifications_enabled?: boolean;
  email_digest_enabled?: boolean;
}

export async function getProfileWithSummary(user: AuthUser) {
  const admin = getSupabaseAdmin();
  const [projects, tasks, activities, profileRowRes, authUserRes] = await Promise.all([
    listProjects(user),
    listTasks(user),
    listRecentActivities(user),
    admin.from('profiles').select('created_at').eq('id', user.id).single(),
    admin.auth.admin.getUserById(user.id).catch(() => ({ data: { user: null } })),
  ]);

  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status === 'Pending').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const authUser = authUserRes?.data?.user ?? null;
  const meta = (authUser?.user_metadata ?? {}) as Record<string, unknown>;
  const rawSkills = Array.isArray(meta.skills)
    ? meta.skills.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : typeof meta.skills === 'string' && meta.skills.trim()
      ? meta.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  return {
    profile: user,
    details: {
      phone:
        (authUser?.phone && authUser.phone.trim()) ||
        (typeof meta.phone === 'string' && meta.phone.trim() ? meta.phone.trim() : null),
      bio: typeof meta.bio === 'string' && meta.bio.trim() ? meta.bio.trim() : null,
      skills: rawSkills,
      experience:
        typeof meta.experience === 'string' && meta.experience.trim()
          ? meta.experience.trim()
          : null,
      memberSince: profileRowRes.data?.created_at ?? null,
    },
    stats: {
      activeProjects: projects.length,
      assignedTasks: tasks.length,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      completionRate,
    },
    assignedProjects: projects.slice(0, 6).map((p) => ({
      id: p.id,
      name: p.name,
      status: p.status,
      progress: p.progress,
      due_date: p.due_date,
    })),
    recentTasks: tasks.slice(0, 6).map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      updated_at: t.updated_at || t.created_at,
      project_name: t.project?.name || null,
    })),
    recentActivities: activities.slice(0, 8),
  };
}

export async function updateOwnProfile(user: AuthUser, input: UpdateProfileInput) {
  const supabase = getSupabaseAdmin();
  // Explicit allowlist — role and email cannot be escalated by self-update
  const updates: Record<string, unknown> = {};
  if (input.full_name !== undefined) updates.full_name = input.full_name;
  if (input.job_title !== undefined) updates.job_title = input.job_title;
  if (input.department !== undefined) updates.department = input.department;
  if (input.avatar_url !== undefined) updates.avatar_url = input.avatar_url;
  if (input.theme_preference !== undefined) updates.theme_preference = input.theme_preference;
  if (input.notifications_enabled !== undefined) {
    updates.notifications_enabled = input.notifications_enabled;
  }
  if (input.email_digest_enabled !== undefined) {
    updates.email_digest_enabled = input.email_digest_enabled;
  }

  if (Object.keys(updates).length === 0) {
    return user;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)
    .select(
      'id, email, full_name, role, job_title, department, avatar_url, manager_id, theme_preference, notifications_enabled, email_digest_enabled'
    )
    .single();

  if (error || !data) {
    throw new ApiError(500, `Failed to update profile: ${error?.message || ''}`);
  }

  await logActivity({
    actorId: user.id,
    action: 'Updated profile & workspace preferences',
    entityType: 'profile',
    entityId: user.id,
    entityTitle: data.full_name,
  });

  return data as AuthUser;
}

export async function changeOwnPassword(
  user: AuthUser,
  currentPassword: string,
  newPassword: string
) {
  const anon = createSupabaseAnonClient();
  const { error: verifyError } = await anon.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (verifyError) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  const admin = getSupabaseAdmin();
  const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
    password: newPassword,
  });

  if (updateError) {
    throw new ApiError(500, `Failed to update password: ${updateError.message}`);
  }

  await logActivity({
    actorId: user.id,
    action: 'Changed account password',
    entityType: 'profile',
    entityId: user.id,
    entityTitle: user.email,
  });
}
