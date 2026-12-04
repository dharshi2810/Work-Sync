import { AuthUser } from '../types';
import { listRecentActivities } from './notificationService';
import { listProjects } from './projectService';
import { listTasks } from './taskService';
import { listTeamMembers } from './teamService';

export async function getReportsSummary(user: AuthUser, timeframe = 'This Month') {
  const [projects, tasks, members, activities] = await Promise.all([
    listProjects(user),
    listTasks(user),
    user.role === 'MANAGER' ? listTeamMembers(user) : Promise.resolve([]),
    listRecentActivities(user),
  ]);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  let cutoffDate: string | null = null;
  if (timeframe === 'This Month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    cutoffDate = start.toISOString().slice(0, 10);
  } else if (timeframe === 'Last Quarter') {
    const start = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    cutoffDate = start.toISOString().slice(0, 10);
  } else if (timeframe === 'Year to Date') {
    const start = new Date(now.getFullYear(), 0, 1);
    cutoffDate = start.toISOString().slice(0, 10);
  }

  const filteredTasks = cutoffDate
    ? tasks.filter((t) => (t.created_at ? t.created_at.slice(0, 10) >= cutoffDate! : true))
    : tasks;

  const totalTasks = filteredTasks.length;
  const completed = filteredTasks.filter((t) => t.status === 'Completed').length;
  const inProgress = filteredTasks.filter((t) => t.status === 'In Progress').length;
  const pending = filteredTasks.filter((t) => t.status === 'Pending').length;
  const remainingTasks = inProgress + pending;

  const pct = (count: number) =>
    totalTasks > 0 ? Number(((count / totalTasks) * 100).toFixed(1)) : 0;

  const averageProjectCompletion =
    projects.length > 0
      ? Math.round(projects.reduce((sum, p) => sum + (p.progress ?? 0), 0) / projects.length)
      : 0;

  const upcomingDeadlines = [
    ...projects
      .filter((p) => Boolean(p.due_date) && p.status !== 'Completed')
      .map((p) => {
        const ownerObj = Array.isArray(p.owner) ? p.owner[0] : p.owner;
        return {
          id: p.id,
          kind: 'project' as const,
          title: p.name,
          responsible_member: ownerObj?.full_name ?? null,
          project_name: null,
          due_date: p.due_date as string,
          status: p.status,
          is_overdue: (p.due_date as string) < todayStr,
        };
      }),
    ...tasks
      .filter((t) => Boolean(t.due_date) && t.status !== 'Completed')
      .map((t) => ({
        id: t.id,
        kind: 'task' as const,
        title: t.title,
        responsible_member: t.assignee?.full_name ?? null,
        project_name: t.project?.name ?? null,
        due_date: t.due_date as string,
        status: t.status,
        is_overdue: (t.due_date as string) < todayStr,
      })),
  ]
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 8);

  return {
    timeframe,
    summary: {
      totalProjects: projects.length,
      averageProjectCompletion,
      totalTasks,
      completedTasks: completed,
      pendingTasks: pending,
      inProgressTasks: inProgress,
      remainingTasks,
      overallCompletionRate: pct(completed),
    },
    projectProgress: projects.map((p) => {
      const ownerObj = Array.isArray(p.owner) ? p.owner[0] : p.owner;
      return {
        id: p.id,
        name: p.name,
        owner_name: ownerObj?.full_name ?? null,
        progress: p.progress,
        status: p.status,
        due_date: p.due_date ?? null,
        total_tasks: p.total_tasks,
        completed_tasks: p.completed_tasks,
        pending_tasks: Math.max(0, p.total_tasks - p.completed_tasks),
      };
    }),
    taskStatus: {
      total: totalTasks,
      completed,
      inProgress,
      pending,
      completedPct: pct(completed),
      inProgressPct: pct(inProgress),
      pendingPct: pct(pending),
    },
    priorityBreakdown: [
      { name: 'High', value: filteredTasks.filter((t) => t.priority === 'High').length },
      { name: 'Medium', value: filteredTasks.filter((t) => t.priority === 'Medium').length },
      { name: 'Low', value: filteredTasks.filter((t) => t.priority === 'Low').length },
    ],
    teamPerformance:
      user.role === 'MANAGER'
        ? members.map((m) => ({
            id: m.id,
            full_name: m.full_name,
            job_title: m.job_title,
            projects_count: m.projects_count,
            tasks_count: m.tasks_count,
            completed_tasks_count: m.completed_tasks_count,
            pending_tasks_count: Math.max(0, m.tasks_count - m.completed_tasks_count),
            completion_rate: m.completion_rate,
          }))
        : [],
    recentActivities: activities.slice(0, 8),
    upcomingDeadlines,
  };
}
