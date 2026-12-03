export type UserRole = 'MANAGER' | 'MEMBER';
export type ThemePreference = 'light' | 'dark';
export type ProjectStatus = 'Pending' | 'In Progress' | 'Completed' | 'On Hold';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface AuthUser {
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

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      accessToken?: string;
    }
  }
}
