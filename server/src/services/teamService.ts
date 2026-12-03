import { getSupabaseAdmin } from '../config/supabase';
import { AuthUser, UserRole } from '../types';
import { ApiError } from '../utils/apiError';
import { logActivity } from './activityService';
import { getAuthorizedProjectIds } from './projectService';

interface TeamFilters {
  search?: string;
  role?: string;
}

export interface CreateMemberInput {
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
  job_title: string;
  department: string;
}

export interface UpdateMemberInput {
  full_name?: string;
  role?: UserRole;
  job_title?: string;
  department?: string;
}

export async function listTeamMembers(user: AuthUser, filters: TeamFilters = {}) {
  const supabase = getSupabaseAdmin();
  const authorizedProjectIds = await getAuthorizedProjectIds(user);

  let memberQuery = supabase
    .from('profiles')
    .select('id, email, full_name, role, job_title, department, avatar_url, manager_id, created_at')
    .order('created_at', { ascending: true });

  if (user.role === 'MANAGER') {
    memberQuery = memberQuery.or(`manager_id.eq.${user.id},manager_id.is.null,id.eq.${user.id}`);
  } else if (authorizedProjectIds.length > 0) {
    const { data: pmRows } = await supabase
      .from('project_members')
      .select('member_id')
      .in('project_id', authorizedProjectIds);
    const colleagueIds = Array.from(new Set([user.id, ...(pmRows ?? []).map((r) => r.member_id)]));
    memberQuery = memberQuery.in('id', colleagueIds);
  } else {
    memberQuery = memberQuery.eq('id', user.id);
  }

  if (filters.role && filters.role !== 'All Roles') {
    memberQuery = memberQuery.eq('role', filters.role.toUpperCase());
  }

  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim();
    memberQuery = memberQuery.or(
      `full_name.ilike.%${term}%,email.ilike.%${term}%,job_title.ilike.%${term}%`
    );
  }

  const { data: members, error } = await memberQuery;
  if (error) {
    throw new ApiError(500, `Failed to load team members: ${error.message}`);
  }

  const memberIds = (members ?? []).map((m) => m.id);
  if (memberIds.length === 0) return [];

  const [{ data: projectLinks }, { data: tasks }] = await Promise.all([
    authorizedProjectIds.length > 0
      ? supabase
          .from('project_members')
          .select('member_id, project_id')
          .in('project_id', authorizedProjectIds)
          .in('member_id', memberIds)
      : Promise.resolve({ data: [] as Array<{ member_id: string; project_id: string }> }),
    authorizedProjectIds.length > 0
      ? supabase
          .from('tasks')
          .select('assignee_id, status, project_id')
          .in('project_id', authorizedProjectIds)
          .in('assignee_id', memberIds)
      : Promise.resolve({ data: [] as Array<{ assignee_id: string | null; status: string }> }),
  ]);

  return (members ?? []).map((member) => {
    const projectsCount = new Set(
      (projectLinks ?? []).filter((p) => p.member_id === member.id).map((p) => p.project_id)
    ).size;
    const memberTasks = (tasks ?? []).filter((t) => t.assignee_id === member.id);
    const tasksCount = memberTasks.length;
    const completedCount = memberTasks.filter((t) => t.status === 'Completed').length;
    const completionRate = tasksCount > 0 ? Math.round((completedCount / tasksCount) * 100) : 0;

    return {
      ...member,
      projects_count: projectsCount,
      tasks_count: tasksCount,
      completed_tasks_count: completedCount,
      completion_rate: completionRate,
    };
  });
}

export async function getTeamMemberById(user: AuthUser, memberId: string) {
  const members = await listTeamMembers(user);
  const found = members.find((m) => m.id === memberId);
  if (!found) {
    throw new ApiError(404, 'Team member not found or outside your workspace.');
  }
  return found;
}

export async function createTeamMember(user: AuthUser, input: CreateMemberInput) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can add team members.');
  }

  const supabase = getSupabaseAdmin();
  const normalizedEmail = input.email.trim().toLowerCase();

  const { data: createdAuth, error: authError } = await supabase.auth.admin.createUser({
    email: normalizedEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.full_name,
      role: input.role,
      job_title: input.job_title,
      department: input.department,
    },
  });

  if (authError || !createdAuth.user) {
    throw new ApiError(400, authError?.message || 'Failed to create team member in Supabase Auth.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: createdAuth.user.id,
        email: normalizedEmail,
        full_name: input.full_name,
        role: input.role,
        job_title: input.job_title,
        department: input.department,
        manager_id: user.id,
      },
      { onConflict: 'id' }
    )
    .select()
    .single();

  if (profileError || !profile) {
    throw new ApiError(500, `Failed to save team member profile: ${profileError?.message || ''}`);
  }

  await logActivity({
    actorId: user.id,
    action: `Added team member ${input.full_name} (${input.role})`,
    entityType: 'team',
    entityId: profile.id,
    entityTitle: input.full_name,
  });

  return {
    ...profile,
    projects_count: 0,
    tasks_count: 0,
    completed_tasks_count: 0,
    completion_rate: 0,
  };
}

export async function updateTeamMember(
  user: AuthUser,
  memberId: string,
  input: UpdateMemberInput
) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can update team members.');
  }

  const supabase = getSupabaseAdmin();
  const { data: target, error: targetError } = await supabase
    .from('profiles')
    .select('id, full_name, manager_id')
    .eq('id', memberId)
    .single();

  if (targetError || !target) {
    throw new ApiError(404, 'Team member not found.');
  }

  if (target.manager_id && target.manager_id !== user.id && target.id !== user.id) {
    throw new ApiError(403, 'You cannot modify a member outside your workspace.');
  }

  const updates: Record<string, unknown> = {};
  if (input.full_name !== undefined) updates.full_name = input.full_name;
  if (input.role !== undefined) updates.role = input.role;
  if (input.job_title !== undefined) updates.job_title = input.job_title;
  if (input.department !== undefined) updates.department = input.department;

  const { data: updated, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', memberId)
    .select()
    .single();

  if (error || !updated) {
    throw new ApiError(500, `Failed to update team member: ${error?.message || ''}`);
  }

  await logActivity({
    actorId: user.id,
    action: `Updated team member ${updated.full_name}`,
    entityType: 'team',
    entityId: updated.id,
    entityTitle: updated.full_name,
  });

  return updated;
}

export async function deleteTeamMember(user: AuthUser, memberId: string) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can remove team members.');
  }

  if (memberId === user.id) {
    throw new ApiError(400, 'You cannot delete your own manager account.');
  }

  const supabase = getSupabaseAdmin();
  const { data: target } = await supabase
    .from('profiles')
    .select('id, full_name, manager_id')
    .eq('id', memberId)
    .single();

  if (!target) {
    throw new ApiError(404, 'Team member not found.');
  }

  if (target.manager_id && target.manager_id !== user.id) {
    throw new ApiError(403, 'You cannot remove a member outside your workspace.');
  }

  const { error: authDeleteError } = await supabase.auth.admin.deleteUser(memberId);
  if (authDeleteError) {
    throw new ApiError(500, `Failed to remove user from Supabase Auth: ${authDeleteError.message}`);
  }

  await logActivity({
    actorId: user.id,
    action: `Removed team member ${target.full_name}`,
    entityType: 'team',
    entityId: memberId,
    entityTitle: target.full_name,
  });
}
