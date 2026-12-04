import {
  ActivityItem,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  ThemePreference,
  UserProfile,
} from '../types';
import { api } from './api';

export interface ProfileSummaryResponse {
  profile: UserProfile;
  details?: {
    phone: string | null;
    bio: string | null;
    skills: string[];
    experience: string | null;
    memberSince: string | null;
  };
  stats: {
    activeProjects: number;
    assignedTasks: number;
    completedTasks: number;
    pendingTasks?: number;
    inProgressTasks?: number;
    completionRate: number;
  };
  assignedProjects?: Array<{
    id: string;
    name: string;
    status: ProjectStatus;
    progress: number;
    due_date: string | null;
  }>;
  recentTasks?: Array<{
    id: string;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    updated_at: string;
    project_name: string | null;
  }>;
  recentActivities: ActivityItem[];
}

export interface UpdateProfilePayload {
  full_name?: string;
  job_title?: string;
  department?: string;
  avatar_url?: string | null;
  theme_preference?: ThemePreference;
  notifications_enabled?: boolean;
  email_digest_enabled?: boolean;
}

export const profileService = {
  async getProfile() {
    const res = await api.get<{ success: boolean; data: ProfileSummaryResponse }>('/profile');
    return res.data.data;
  },

  async updateProfile(payload: UpdateProfilePayload) {
    const res = await api.put<{ success: boolean; data: UserProfile }>('/profile', payload);
    return res.data.data;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    await api.put('/profile/password', { currentPassword, newPassword });
  },
};
