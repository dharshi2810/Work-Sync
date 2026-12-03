import { getSupabaseAdmin } from '../config/supabase';
import { AuthUser, TaskPriority, TaskStatus } from '../types';
import { ApiError } from '../utils/apiError';
import { logActivity } from './activityService';
import { createNotification } from './notificationService';
import { getAuthorizedProjectIds } from './projectService';

interface TaskFilters {
  search?: string;
  project_id?: string;
  assignee_id?: string;
  status?: string;
  priority?: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  project_id: string;
  assignee_id?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date?: string | null;
  estimated_hours: number;
  subtasks?: string[];
}

export type UpdateTaskInput = Partial<Omit<CreateTaskInput, 'subtasks'>>;

async function fetchTaskWithRelations(taskId: string) {
  const supabase = getSupabaseAdmin();
  const { data: task, error } = await supabase
    .from('tasks')
    .select(
      '*, project:projects(id, name, owner_id), assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, job_title), subtasks(id, title, is_completed, position, created_at)'
    )
    .eq('id', taskId)
    .single();

  if (error || !task) {
    throw new ApiError(404, 'Task not found.');
  }

  const projectObj = Array.isArray(task.project) ? task.project[0] : task.project;
  const assigneeObj = Array.isArray(task.assignee) ? task.assignee[0] : task.assignee;
  const sortedSubtasks = [...(task.subtasks ?? [])].sort((a, b) => a.position - b.position);

  return {
    ...task,
    project: projectObj,
    assignee: assigneeObj ?? null,
    subtasks: sortedSubtasks,
  };
}

function ensureCanViewTask(user: AuthUser, task: Awaited<ReturnType<typeof fetchTaskWithRelations>>, authorizedProjectIds: string[]) {
  if (user.role === 'MANAGER') {
    if (!authorizedProjectIds.includes(task.project_id)) {
      throw new ApiError(403, 'You do not have access to this task.');
    }
    return;
  }

  if (task.assignee_id !== user.id) {
    throw new ApiError(403, 'Members can only view their own assigned tasks.');
  }
}

async function ensureManagerOwnsProject(managerId: string, projectId: string) {
  const supabase = getSupabaseAdmin();
  const { data: project, error } = await supabase
    .from('projects')
    .select('id, name, owner_id')
    .eq('id', projectId)
    .single();

  if (error || !project) {
    throw new ApiError(404, 'Project not found.');
  }
  if (project.owner_id !== managerId) {
    throw new ApiError(403, 'You do not have permission to manage tasks in this project.');
  }
  return project;
}

export async function listTasks(user: AuthUser, filters: TaskFilters = {}) {
  const supabase = getSupabaseAdmin();
  const authorizedProjectIds = await getAuthorizedProjectIds(user);

  let query = supabase
    .from('tasks')
    .select(
      '*, project:projects(id, name), assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, job_title), subtasks(id, is_completed)'
    )
    .order('created_at', { ascending: false });

  if (user.role === 'MANAGER') {
    if (authorizedProjectIds.length === 0) return [];
    query = query.in('project_id', authorizedProjectIds);
  } else {
    query = query.eq('assignee_id', user.id);
  }

  if (filters.project_id && filters.project_id !== 'All Projects') {
    query = query.eq('project_id', filters.project_id);
  }
  if (filters.assignee_id && filters.assignee_id !== 'All Developers') {
    query = query.eq('assignee_id', filters.assignee_id);
  }
  if (filters.status && filters.status !== 'All Status') {
    query = query.eq('status', filters.status);
  }
  if (filters.priority && filters.priority !== 'All Priority') {
    query = query.eq('priority', filters.priority);
  }
  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim();
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,task_code.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) {
    throw new ApiError(500, `Failed to load tasks: ${error.message}`);
  }

  return (data ?? []).map((t) => ({
    ...t,
    project: Array.isArray(t.project) ? t.project[0] : t.project,
    assignee: Array.isArray(t.assignee) ? t.assignee[0] : t.assignee,
  }));
}

export async function getTaskById(user: AuthUser, taskId: string) {
  const [task, authorizedProjectIds] = await Promise.all([
    fetchTaskWithRelations(taskId),
    getAuthorizedProjectIds(user),
  ]);
  ensureCanViewTask(user, task, authorizedProjectIds);
  return task;
}

export async function createTask(user: AuthUser, input: CreateTaskInput) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can create tasks.');
  }

  const project = await ensureManagerOwnsProject(user.id, input.project_id);
  const supabase = getSupabaseAdmin();

  const { data: created, error } = await supabase
    .from('tasks')
    .insert({
      title: input.title,
      description: input.description,
      project_id: input.project_id,
      assignee_id: input.assignee_id ?? null,
      created_by: user.id,
      priority: input.priority,
      status: input.status,
      due_date: input.due_date ?? null,
      estimated_hours: input.estimated_hours,
    })
    .select()
    .single();

  if (error || !created) {
    throw new ApiError(500, `Failed to create task: ${error?.message || 'Unknown error'}`);
  }

  if (input.subtasks && input.subtasks.length > 0) {
    await supabase.from('subtasks').insert(
      input.subtasks.map((title, idx) => ({
        task_id: created.id,
        title,
        position: idx,
      }))
    );
  }

  if (input.assignee_id) {
    await supabase.from('project_members').upsert(
      {
        project_id: input.project_id,
        member_id: input.assignee_id,
        project_role: 'Contributor',
      },
      { onConflict: 'project_id,member_id' }
    );

    if (input.assignee_id !== user.id) {
      await createNotification({
        userId: input.assignee_id,
        title: 'New Task Assigned',
        message: `You were assigned "${created.title}" in ${project.name}.`,
        type: 'task_assigned',
        relatedProjectId: project.id,
        relatedTaskId: created.id,
      });
    }
  }

  await logActivity({
    actorId: user.id,
    action: `Created task "${created.title}"`,
    entityType: 'task',
    entityId: created.id,
    entityTitle: created.title,
    projectId: project.id,
  });

  return fetchTaskWithRelations(created.id);
}

export async function updateTask(user: AuthUser, taskId: string, input: UpdateTaskInput) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can edit task details.');
  }

  const existing = await fetchTaskWithRelations(taskId);
  await ensureManagerOwnsProject(user.id, existing.project_id);

  if (input.project_id && input.project_id !== existing.project_id) {
    await ensureManagerOwnsProject(user.id, input.project_id);
  }

  const supabase = getSupabaseAdmin();
  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) payload.title = input.title;
  if (input.description !== undefined) payload.description = input.description;
  if (input.project_id !== undefined) payload.project_id = input.project_id;
  if (input.assignee_id !== undefined) payload.assignee_id = input.assignee_id;
  if (input.priority !== undefined) payload.priority = input.priority;
  if (input.status !== undefined) payload.status = input.status;
  if (input.due_date !== undefined) payload.due_date = input.due_date;
  if (input.estimated_hours !== undefined) payload.estimated_hours = input.estimated_hours;

  const { error } = await supabase.from('tasks').update(payload).eq('id', taskId);
  if (error) {
    throw new ApiError(500, `Failed to update task: ${error.message}`);
  }

  if (input.assignee_id && input.assignee_id !== existing.assignee_id) {
    await supabase.from('project_members').upsert(
      {
        project_id: input.project_id ?? existing.project_id,
        member_id: input.assignee_id,
        project_role: 'Contributor',
      },
      { onConflict: 'project_id,member_id' }
    );

    if (input.assignee_id !== user.id) {
      await createNotification({
        userId: input.assignee_id,
        title: 'Task Assigned',
        message: `You were assigned "${input.title ?? existing.title}".`,
        type: 'task_assigned',
        relatedProjectId: input.project_id ?? existing.project_id,
        relatedTaskId: taskId,
      });
    }
  }

  await logActivity({
    actorId: user.id,
    action: `Updated task "${input.title ?? existing.title}"`,
    entityType: 'task',
    entityId: taskId,
    entityTitle: input.title ?? existing.title,
    projectId: input.project_id ?? existing.project_id,
  });

  return fetchTaskWithRelations(taskId);
}

export async function updateTaskStatus(user: AuthUser, taskId: string, status: TaskStatus) {
  const existing = await fetchTaskWithRelations(taskId);

  if (user.role === 'MANAGER') {
    await ensureManagerOwnsProject(user.id, existing.project_id);
  } else if (existing.assignee_id !== user.id) {
    throw new ApiError(403, 'You can only update the status of tasks assigned to you.');
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('tasks').update({ status }).eq('id', taskId);
  if (error) {
    throw new ApiError(500, `Failed to update task status: ${error.message}`);
  }

  await logActivity({
    actorId: user.id,
    action: `Updated status on "${existing.title}" to ${status}`,
    entityType: 'task',
    entityId: taskId,
    entityTitle: existing.title,
    projectId: existing.project_id,
  });

  if (user.role === 'MEMBER' && existing.project?.owner_id && existing.project.owner_id !== user.id) {
    await createNotification({
      userId: existing.project.owner_id,
      title: 'Task Status Updated',
      message: `${user.full_name} marked "${existing.title}" as ${status}.`,
      type: 'task_updated',
      relatedProjectId: existing.project_id,
      relatedTaskId: taskId,
    });
  }

  return fetchTaskWithRelations(taskId);
}

export async function assignTask(user: AuthUser, taskId: string, assigneeId: string | null) {
  return updateTask(user, taskId, { assignee_id: assigneeId });
}

export async function deleteTask(user: AuthUser, taskId: string) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can delete tasks.');
  }

  const existing = await fetchTaskWithRelations(taskId);
  await ensureManagerOwnsProject(user.id, existing.project_id);

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) {
    throw new ApiError(500, `Failed to delete task: ${error.message}`);
  }

  await logActivity({
    actorId: user.id,
    action: `Deleted task "${existing.title}"`,
    entityType: 'task',
    entityId: taskId,
    entityTitle: existing.title,
    projectId: existing.project_id,
  });
}

export async function createSubtask(user: AuthUser, taskId: string, title: string) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can add subtasks.');
  }

  const task = await fetchTaskWithRelations(taskId);
  await ensureManagerOwnsProject(user.id, task.project_id);

  const supabase = getSupabaseAdmin();
  const nextPosition = task.subtasks.length;
  const { data, error } = await supabase
    .from('subtasks')
    .insert({ task_id: taskId, title, position: nextPosition })
    .select()
    .single();

  if (error || !data) {
    throw new ApiError(500, `Failed to add subtask: ${error?.message || 'Unknown error'}`);
  }

  return data;
}

export async function updateSubtask(
  user: AuthUser,
  taskId: string,
  subtaskId: string,
  payload: { title?: string; is_completed?: boolean }
) {
  const task = await fetchTaskWithRelations(taskId);

  if (user.role === 'MANAGER') {
    await ensureManagerOwnsProject(user.id, task.project_id);
  } else {
    if (task.assignee_id !== user.id) {
      throw new ApiError(403, 'You can only update subtasks on your own assigned tasks.');
    }
    if (payload.title !== undefined) {
      throw new ApiError(403, 'Members can only toggle subtask completion.');
    }
  }

  const supabase = getSupabaseAdmin();
  const updateData: Record<string, unknown> = {};
  if (payload.title !== undefined) updateData.title = payload.title;
  if (payload.is_completed !== undefined) updateData.is_completed = payload.is_completed;

  const { data, error } = await supabase
    .from('subtasks')
    .update(updateData)
    .eq('id', subtaskId)
    .eq('task_id', taskId)
    .select()
    .single();

  if (error || !data) {
    throw new ApiError(404, 'Subtask not found.');
  }

  return data;
}

export async function deleteSubtask(user: AuthUser, taskId: string, subtaskId: string) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Only managers can delete subtasks.');
  }

  const task = await fetchTaskWithRelations(taskId);
  await ensureManagerOwnsProject(user.id, task.project_id);

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('subtasks')
    .delete()
    .eq('id', subtaskId)
    .eq('task_id', taskId);

  if (error) {
    throw new ApiError(500, `Failed to delete subtask: ${error.message}`);
  }
}
