import { getSupabaseAdmin } from '../config/supabase';
import { AuthUser, ProjectStatus } from '../types';
import { ApiError } from '../utils/apiError';
import { logActivity } from './activityService';
import { createNotification } from './notificationService';

interface ProjectFilters {
  search?: string;
  status?: string;
}

export interface CreateProjectInput {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date?: string | null;
  memberIds?: string[];
}

export type UpdateProjectInput = Partial<CreateProjectInput>;

async function verifyManagerOwnsProject(projectId: string, managerId: string) {
  const supabase = getSupabaseAdmin();
  const { data: project, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .single();

  if (error || !project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (project.owner_id !== managerId) {
    throw new ApiError(403, 'You do not have permission to manage this project.');
  }

  return project;
}

export async function getAuthorizedProjectIds(user: AuthUser): Promise<string[]> {
  const supabase = getSupabaseAdmin();

  if (user.role === 'MANAGER') {
    const [{ data: owned }, { data: memberships }] = await Promise.all([
      supabase.from('projects').select('id').eq('owner_id', user.id),
      supabase.from('project_members').select('project_id').eq('member_id', user.id),
    ]);
    const ids = new Set<string>();
    (owned ?? []).forEach((p) => ids.add(p.id));
    (memberships ?? []).forEach((m) => ids.add(m.project_id));
    return Array.from(ids);
  }

  const [{ data: memberships }, { data: assignedTasks }] = await Promise.all([
    supabase.from('project_members').select('project_id').eq('member_id', user.id),
    supabase.from('tasks').select('project_id').eq('assignee_id', user.id),
  ]);

  const ids = new Set<string>();
  (memberships ?? []).forEach((m) => ids.add(m.project_id));
  (assignedTasks ?? []).forEach((t) => ids.add(t.project_id));
  return Array.from(ids);
}

export async function listProjects(user: AuthUser, filters: ProjectFilters = {}) {
  const supabase = getSupabaseAdmin();
  const authorizedIds = await getAuthorizedProjectIds(user);

  if (authorizedIds.length === 0) {
    return [];
  }

  let query = supabase
    .from('projects')
    .select('*, owner:profiles!projects_owner_id_fkey(id, full_name, email)')
    .in('id', authorizedIds)
    .order('created_at', { ascending: false });

  if (filters.status && filters.status !== 'All Status') {
    query = query.eq('status', filters.status);
  }

  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim();
    query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const { data: projects, error } = await query;
  if (error) {
    throw new ApiError(500, `Failed to load projects: ${error.message}`);
  }

  const projectIds = (projects ?? []).map((p) => p.id);
  if (projectIds.length === 0) return [];

  const [{ data: tasks }, { data: members }] = await Promise.all([
    supabase.from('tasks').select('id, project_id, status').in('project_id', projectIds),
    supabase.from('project_members').select('project_id, member_id').in('project_id', projectIds),
  ]);

  return (projects ?? []).map((project) => {
    const projectTasks = (tasks ?? []).filter((t) => t.project_id === project.id);
    const totalTasks = projectTasks.length;
    const completedTasks = projectTasks.filter((t) => t.status === 'Completed').length;
    const progress =
      totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : project.status === 'Completed'
          ? 100
          : 0;
    const memberCount = (members ?? []).filter((m) => m.project_id === project.id).length;

    return {
      ...project,
      total_tasks: totalTasks,
      completed_tasks: completedTasks,
      progress,
      member_count: memberCount,
    };
  });
}

export async function getProjectById(user: AuthUser, projectId: string) {
  const supabase = getSupabaseAdmin();
  const authorizedIds = await getAuthorizedProjectIds(user);

  if (!authorizedIds.includes(projectId)) {
    throw new ApiError(403, 'You do not have access to this project.');
  }

  const { data: project, error } = await supabase
    .from('projects')
    .select('*, owner:profiles!projects_owner_id_fkey(id, full_name, email)')
    .eq('id', projectId)
    .single();

  if (error || !project) {
    throw new ApiError(404, 'Project not found.');
  }

  const [{ data: tasks }, { data: projectMembers }] = await Promise.all([
    supabase
      .from('tasks')
      .select(
        'id, task_code, title, description, status, priority, due_date, estimated_hours, assignee_id, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, job_title)'
      )
      .eq('project_id', projectId)
      .order('created_at', { ascending: false }),
    supabase
      .from('project_members')
      .select(
        'id, project_role, assigned_at, member:profiles!project_members_member_id_fkey(id, full_name, email, role, job_title, department)'
      )
      .eq('project_id', projectId),
  ]);

  const allTasks = tasks ?? [];
  const visibleTasks =
    user.role === 'MANAGER'
      ? allTasks
      : allTasks.filter((t) => t.assignee_id === user.id);

  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === 'Completed').length;
  const progress =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : project.status === 'Completed'
        ? 100
        : 0;

  const membersWithCounts = (projectMembers ?? []).map((pm) => {
    const memberObj = Array.isArray(pm.member) ? pm.member[0] : pm.member;
    const taskCount = allTasks.filter((t) => t.assignee_id === memberObj?.id).length;
    return {
      ...pm,
      member: memberObj,
      task_count: taskCount,
    };
  });

  return {
    ...project,
    total_tasks: totalTasks,
    completed_tasks: completedTasks,
    progress,
    tasks: visibleTasks,
    members: membersWithCounts,
  };
}

export async function createProject(user: AuthUser, input: CreateProjectInput) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can create projects.');
  }

  const supabase = getSupabaseAdmin();
  const { data: project, error } = await supabase
    .from('projects')
    .insert({
      name: input.name,
      description: input.description,
      status: input.status,
      due_date: input.due_date ?? null,
      owner_id: user.id,
    })
    .select()
    .single();

  if (error || !project) {
    throw new ApiError(500, `Failed to create project: ${error?.message || 'Unknown error'}`);
  }

  const memberIds = Array.from(new Set([user.id, ...(input.memberIds ?? [])]));
  if (memberIds.length > 0) {
    await supabase.from('project_members').upsert(
      memberIds.map((memberId) => ({
        project_id: project.id,
        member_id: memberId,
        project_role: memberId === user.id ? 'Project Owner' : 'Contributor',
      })),
      { onConflict: 'project_id,member_id' }
    );

    for (const memberId of memberIds) {
      if (memberId !== user.id) {
        await createNotification({
          userId: memberId,
          title: 'Added to Project',
          message: `You were assigned to project "${project.name}".`,
          type: 'project_assigned',
          relatedProjectId: project.id,
        });
      }
    }
  }

  await logActivity({
    actorId: user.id,
    action: `Created project "${project.name}"`,
    entityType: 'project',
    entityId: project.id,
    entityTitle: project.name,
    projectId: project.id,
  });

  return getProjectById(user, project.id);
}

export async function updateProject(user: AuthUser, projectId: string, input: UpdateProjectInput) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can update projects.');
  }

  await verifyManagerOwnsProject(projectId, user.id);

  const supabase = getSupabaseAdmin();
  const updatePayload: Record<string, unknown> = {};
  if (input.name !== undefined) updatePayload.name = input.name;
  if (input.description !== undefined) updatePayload.description = input.description;
  if (input.status !== undefined) updatePayload.status = input.status;
  if (input.due_date !== undefined) updatePayload.due_date = input.due_date;

  if (Object.keys(updatePayload).length > 0) {
    const { error } = await supabase.from('projects').update(updatePayload).eq('id', projectId);
    if (error) {
      throw new ApiError(500, `Failed to update project: ${error.message}`);
    }
  }

  if (input.memberIds !== undefined) {
    const desiredIds = Array.from(new Set([user.id, ...input.memberIds]));
    await supabase.from('project_members').delete().eq('project_id', projectId).neq('member_id', user.id);
    await supabase.from('project_members').upsert(
      desiredIds.map((memberId) => ({
        project_id: projectId,
        member_id: memberId,
        project_role: memberId === user.id ? 'Project Owner' : 'Contributor',
      })),
      { onConflict: 'project_id,member_id' }
    );
  }

  await logActivity({
    actorId: user.id,
    action: `Updated project`,
    entityType: 'project',
    entityId: projectId,
    projectId,
  });

  return getProjectById(user, projectId);
}

export async function deleteProject(user: AuthUser, projectId: string) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can delete projects.');
  }

  const existing = await verifyManagerOwnsProject(projectId, user.id);

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('projects').delete().eq('id', projectId);
  if (error) {
    throw new ApiError(500, `Failed to delete project: ${error.message}`);
  }

  await logActivity({
    actorId: user.id,
    action: `Deleted project "${existing.name}"`,
    entityType: 'project',
    entityId: projectId,
    entityTitle: existing.name,
  });
}

export async function addProjectMember(
  user: AuthUser,
  projectId: string,
  memberId: string,
  projectRole = 'Contributor'
) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can assign members to projects.');
  }

  const project = await verifyManagerOwnsProject(projectId, user.id);
  const supabase = getSupabaseAdmin();

  const { data: member } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('id', memberId)
    .single();
  if (!member) {
    throw new ApiError(404, 'Team member not found.');
  }

  const { error } = await supabase.from('project_members').upsert(
    {
      project_id: projectId,
      member_id: memberId,
      project_role: projectRole,
    },
    { onConflict: 'project_id,member_id' }
  );

  if (error) {
    throw new ApiError(500, `Failed to add member to project: ${error.message}`);
  }

  if (memberId !== user.id) {
    await createNotification({
      userId: memberId,
      title: 'Project Assignment',
      message: `You were added to project "${project.name}" as ${projectRole}.`,
      type: 'project_assigned',
      relatedProjectId: projectId,
    });
  }

  await logActivity({
    actorId: user.id,
    action: `Added ${member.full_name} to "${project.name}"`,
    entityType: 'project',
    entityId: projectId,
    entityTitle: project.name,
    projectId,
  });

  return getProjectById(user, projectId);
}

export async function removeProjectMember(user: AuthUser, projectId: string, memberId: string) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can remove project members.');
  }

  const project = await verifyManagerOwnsProject(projectId, user.id);
  if (memberId === project.owner_id) {
    throw new ApiError(400, 'Cannot remove the project owner.');
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('project_members')
    .delete()
    .eq('project_id', projectId)
    .eq('member_id', memberId);

  if (error) {
    throw new ApiError(500, `Failed to remove project member: ${error.message}`);
  }

  return getProjectById(user, projectId);
}
