import { AuthUser } from '../types';
import { listProjects } from './projectService';
import { listTasks } from './taskService';
import { listTeamMembers } from './teamService';

export async function getReportsSummary(user: AuthUser, timeframe = 'This Month') {
  const [projects, tasks, members] = await Promise.all([
    listProjects(user),
    listTasks(user),
    user.role === 'MANAGER' ? listTeamMembers(user) : Promise.resolve([]),
  ]);

  const now = new Date();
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

  const pct = (count: number) =>
    totalTasks > 0 ? Number(((count / totalTasks) * 100).toFixed(1)) : 0;

  return {
    timeframe,
    projectProgress: projects.map((p) => ({
      id: p.id,
      name: p.name,
      progress: p.progress,
      status: p.status,
      total_tasks: p.total_tasks,
      completed_tasks: p.completed_tasks,
    })),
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
            completion_rate: m.completion_rate,
          }))
        : [],
  };
}
