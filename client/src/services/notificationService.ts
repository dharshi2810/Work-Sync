import { ActivityItem, NotificationItem } from '../types';
import { api } from './api';

export const notificationService = {
  async list() {
    const res = await api.get<{ success: boolean; data: NotificationItem[] }>('/notifications');
    return res.data.data;
  },

  async markRead(id: string) {
    const res = await api.patch<{ success: boolean; data: NotificationItem }>(
      `/notifications/${id}/read`
    );
    return res.data.data;
  },

  async markAllRead() {
    await api.patch('/notifications/read-all');
  },

  async listActivities() {
    const res = await api.get<{ success: boolean; data: ActivityItem[] }>(
      '/notifications/activities'
    );
    return res.data.data;
  },
};
