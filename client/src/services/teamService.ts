import { TeamMemberSummary, UserRole } from '../types';
import { api } from './api';

export interface CreateTeamMemberPayload {
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
  job_title: string;
  department: string;
}

export interface UpdateTeamMemberPayload {
  full_name?: string;
  role?: UserRole;
  job_title?: string;
  department?: string;
}

export const teamService = {
  async list(params?: { search?: string; role?: string }) {
    const res = await api.get<{ success: boolean; data: TeamMemberSummary[] }>('/team', {
      params,
    });
    return res.data.data;
  },

  async create(payload: CreateTeamMemberPayload) {
    const res = await api.post<{ success: boolean; data: TeamMemberSummary }>('/team', payload);
    return res.data.data;
  },

  async update(id: string, payload: UpdateTeamMemberPayload) {
    const res = await api.put<{ success: boolean; data: TeamMemberSummary }>(`/team/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string) {
    await api.delete(`/team/${id}`);
  },
};
