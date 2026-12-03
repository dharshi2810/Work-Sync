import { ManagerDashboardData, MemberDashboardData, ReportsData, CalendarEventItem } from '../types';
import { api } from './api';

export const dashboardService = {
  async getManagerDashboard() {
    const res = await api.get<{ success: boolean; data: ManagerDashboardData }>('/dashboard/manager');
    return res.data.data;
  },

  async getMemberDashboard() {
    const res = await api.get<{ success: boolean; data: MemberDashboardData }>('/dashboard/member');
    return res.data.data;
  },
};

export const reportService = {
  async getReports(timeframe = 'This Month') {
    const res = await api.get<{ success: boolean; data: ReportsData }>('/reports', {
      params: { timeframe },
    });
    return res.data.data;
  },
};

export const calendarService = {
  async getEvents(month?: number, year?: number) {
    const res = await api.get<{ success: boolean; data: CalendarEventItem[] }>('/calendar/events', {
      params: { month, year },
    });
    return res.data.data;
  },
};
