import { getSupabaseAdmin } from '../config/supabase';
import { AuthUser } from '../types';
import { ApiError } from '../utils/apiError';
import { listRecentActivities } from './notificationService';
import { listProjects } from './projectService';
import { listTeamMembers } from './teamService';

function isOverdue(dueDate: string | null, status: string): boolean {
  if (!dueDate || status === 'Completed') return false;
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
}

export async function getManagerDashboard(user: AuthUser) {
  if (user.role !== 'MANAGER') {
    throw new ApiError(403, 'Manager dashboard access requires MANAGER role.');
  }

  const supabase = getSupabaseAdmin();
  const [projects, members, activities] = await Promise.all([
    listProjects(user),
    listTeamMembers(user),
    listRecentActivities(user),
  ]);

  const projectIds = projects.map((p) => p.id);
  const { data: tasksData, error: tasksError } =
    projectIds.length > 0
      ? await supabase
          .from('tasks')
          .select(
            'id, task_code, title, status, priority, due_date, project_id, assignee_id, project:projects(id, name), assignee:profiles!tasks_assignee_id_fkey(id, full_name)'
          )
          .in('project_id', projectIds)
          .order('due_date', { ascending: true, nullsFirst: false })
      : { data: [], error: null };

  if (tasksError) {
    throw new ApiError(500, `Failed to load dashboard tasks: ${tasksError.message}`);
  }

  const tasks = tasksData ?? [];
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const pendingTasks = tasks.filter((t) => t.status === 'Pending').length;
  const overdueTasks = tasks.filter((t) => isOverdue(t.due_date, t.status)).length;
  const completionPercentage =
    totalTasks > 0 ? Number(((completedTasks / totalTasks) * 100).toFixed(1)) : 0;

  const upcomingDeadlines = tasks
    .filter((t) => t.due_date && t.status !== 'Completed')
    .slice(0, 5)
    .map((t) => ({
      ...t,
      project: Array.isArray(t.project) ? t.project[0] : t.project,
      assignee: Array.isArray(t.assignee) ? t.assignee[0] : t.assignee,
      is_overdue: isOverdue(t.due_date, t.status),
    }));

  return {
    metrics: {
      totalProjects: projects.length,
      totalTasks,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      overdueTasks,
      completionPercentage,
    },
    activeProjects: projects.slice(0, 6),
    teamWorkload: members.map((m) => ({
      id: m.id,
      full_name: m.full_name,
      role: m.role,
      job_title: m.job_title,
      tasks_count: m.tasks_count,
      completed_tasks_count: m.completed_tasks_count,
      completion_rate: m.completion_rate,
    })),
    upcomingDeadlines,
    recentActivities: activities.slice(0, 8),
  };
}

export async function getMemberDashboard(user: AuthUser) {
  const supabase = getSupabaseAdmin();
  const [projects, activities] = await Promise.all([
    listProjects(user),
    listRecentActivities(user),
  ]);

  const { data: tasksData, error } = await supabase
    .from('tasks')
    .select(
      'id, task_code, title, description, status, priority, due_date, project_id, project:projects(id, name)'
    )
    .eq('assignee_id', user.id)
    .order('due_date', { ascending: true, nullsFirst: false });

  if (error) {
    throw new ApiError(500, `Failed to load member dashboard: ${error.message}`);
  }

  const tasks = (tasksData ?? []).map((t) => ({
    ...t,
    project: Array.isArray(t.project) ? t.project[0] : t.project,
    is_overdue: isOverdue(t.due_date, t.status),
  }));

  const assignedTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status === 'Pending').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const overdueTasks = tasks.filter((t) => t.is_overdue).length;
  const completionPercentage =
    assignedTasks > 0 ? Math.round((completedTasks / assignedTasks) * 100) : 0;

  return {
    metrics: {
      assignedProjects: projects.length,
      assignedTasks,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      overdueTasks,
      completionPercentage,
    },
    myProjects: projects.slice(0, 5),
    todaysTasks: tasks.filter((t) => t.status !== 'Completed').slice(0, 6),
    upcomingDeadlines: tasks.filter((t) => t.due_date && t.status !== 'Completed').slice(0, 5),
    recentActivities: activities.slice(0, 6),
  };
}
