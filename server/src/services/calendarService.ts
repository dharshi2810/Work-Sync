import { AuthUser } from '../types';
import { listProjects } from './projectService';
import { listTasks } from './taskService';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  type: 'project' | 'task';
  status: string;
  priority?: string;
  project_id?: string;
  project_name?: string;
}

export async function getCalendarEvents(user: AuthUser, month?: number, year?: number) {
  const [projects, tasks] = await Promise.all([listProjects(user), listTasks(user)]);

  const events: CalendarEvent[] = [];

  for (const project of projects) {
    if (project.due_date) {
      events.push({
        id: `project-${project.id}`,
        title: `${project.name} (Due)`,
        date: project.due_date,
        type: 'project',
        status: project.status,
        project_id: project.id,
        project_name: project.name,
      });
    }
  }

  for (const task of tasks) {
    if (task.due_date) {
      events.push({
        id: `task-${task.id}`,
        title: task.title,
        date: task.due_date,
        type: 'task',
        status: task.status,
        priority: task.priority,
        project_id: task.project_id,
        project_name: task.project?.name,
      });
    }
  }

  if (month !== undefined && year !== undefined) {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    return events.filter((e) => e.date.startsWith(prefix));
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}
