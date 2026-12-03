import { ActivityItem, ThemePreference, UserProfile } from '../types';
import { api } from './api';

export interface ProfileSummaryResponse {
  profile: UserProfile;
  stats: {
    activeProjects: number;
    assignedTasks: number;
    completedTasks: number;
    completionRate: number;
  };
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
