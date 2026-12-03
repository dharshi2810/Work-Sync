import { ProjectDetail, ProjectStatus, ProjectSummary } from '../types';
import { api } from './api';

export interface ProjectPayload {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date?: string | null;
  memberIds?: string[];
}

export const projectService = {
  async list(params?: { search?: string; status?: string }) {
    const res = await api.get<{ success: boolean; data: ProjectSummary[] }>('/projects', {
      params,
    });
    return res.data.data;
  },

  async getById(id: string) {
    const res = await api.get<{ success: boolean; data: ProjectDetail }>(`/projects/${id}`);
    return res.data.data;
  },

  async create(payload: ProjectPayload) {
    const res = await api.post<{ success: boolean; data: ProjectDetail }>('/projects', payload);
    return res.data.data;
  },

  async update(id: string, payload: Partial<ProjectPayload>) {
    const res = await api.put<{ success: boolean; data: ProjectDetail }>(`/projects/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string) {
    await api.delete(`/projects/${id}`);
  },

  async addMember(projectId: string, memberId: string, projectRole = 'Contributor') {
    const res = await api.post<{ success: boolean; data: ProjectDetail }>(
      `/projects/${projectId}/members`,
      { memberId, projectRole }
    );
    return res.data.data;
  },

  async removeMember(projectId: string, memberId: string) {
    const res = await api.delete<{ success: boolean; data: ProjectDetail }>(
      `/projects/${projectId}/members/${memberId}`
    );
    return res.data.data;
  },
};
