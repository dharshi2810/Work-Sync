export type UserRole = 'MANAGER' | 'MEMBER';
export type ThemePreference = 'light' | 'dark';
export type ProjectStatus = 'Pending' | 'In Progress' | 'Completed' | 'On Hold';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  job_title: string;
  department: string;
  avatar_url: string | null;
  manager_id: string | null;
  theme_preference: ThemePreference;
  notifications_enabled: boolean;
  email_digest_enabled: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string | null;
  owner_id: string;
  created_at: string;
  total_tasks: number;
  completed_tasks: number;
  progress: number;
  member_count: number;
  owner?: { id: string; full_name: string; email: string };
}

export interface ProjectMemberItem {
  id: string;
  project_role: string;
  assigned_at: string;
  task_count: number;
  member: {
    id: string;
    full_name: string;
    email: string;
    role: UserRole;
    job_title: string;
    department: string;
  };
}

export interface SubtaskItem {
  id: string;
  title: string;
  is_completed: boolean;
  position: number;
}

export interface TaskItem {
  id: string;
  task_code: string;
  title: string;
  description: string;
  project_id: string;
  assignee_id: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  estimated_hours: number;
  created_at: string;
  project?: { id: string; name: string; owner_id?: string };
  assignee?: { id: string; full_name: string; email: string; job_title: string } | null;
  subtasks?: SubtaskItem[];
}

export interface ProjectDetail extends ProjectSummary {
  tasks: TaskItem[];
  members: ProjectMemberItem[];
}

export interface TeamMemberSummary {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  job_title: string;
  department: string;
  avatar_url: string | null;
  projects_count: number;
  tasks_count: number;
  completed_tasks_count: number;
  completion_rate: number;
}

export interface ActivityItem {
  id: string;
  action: string;
  entity_type: string;
  entity_title: string | null;
  created_at: string;
  actor?: { id: string; full_name: string; role: UserRole } | null;
  project?: { id: string; name: string } | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  related_project_id: string | null;
  related_task_id: string | null;
  created_at: string;
}

export interface ManagerDashboardData {
  metrics: {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    completionPercentage: number;
  };
  activeProjects: ProjectSummary[];
  teamWorkload: Array<{
    id: string;
    full_name: string;
    role: UserRole;
    job_title: string;
    tasks_count: number;
    completed_tasks_count: number;
    completion_rate: number;
  }>;
  upcomingDeadlines: Array<TaskItem & { is_overdue: boolean }>;
  recentActivities: ActivityItem[];
}

export interface MemberDashboardData {
  metrics: {
    assignedProjects: number;
    assignedTasks: number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    completionPercentage: number;
  };
  myProjects: ProjectSummary[];
  todaysTasks: Array<TaskItem & { is_overdue: boolean }>;
  upcomingDeadlines: Array<TaskItem & { is_overdue: boolean }>;
  recentActivities: ActivityItem[];
}

export interface ReportsData {
  timeframe: string;
  summary: {
    totalProjects: number;
    averageProjectCompletion: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    remainingTasks: number;
    overallCompletionRate: number;
  };
  projectProgress: Array<{
    id: string;
    name: string;
    owner_name: string | null;
    progress: number;
    status: ProjectStatus;
    due_date: string | null;
    total_tasks: number;
    completed_tasks: number;
    pending_tasks: number;
  }>;
  taskStatus: {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    completedPct: number;
    inProgressPct: number;
    pendingPct: number;
  };
  priorityBreakdown: Array<{ name: string; value: number }>;
  teamPerformance: Array<{
    id: string;
    full_name: string;
    job_title: string;
    projects_count: number;
    tasks_count: number;
    completed_tasks_count: number;
    pending_tasks_count: number;
    completion_rate: number;
  }>;
  recentActivities: ActivityItem[];
  upcomingDeadlines: Array<{
    id: string;
    kind: 'project' | 'task';
    title: string;
    responsible_member: string | null;
    project_name: string | null;
    due_date: string;
    status: string;
    is_overdue: boolean;
  }>;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  date: string;
  type: 'project' | 'task';
  status: string;
  priority?: string;
  project_id?: string;
  project_name?: string;
}
