import { SubtaskItem, TaskItem, TaskPriority, TaskStatus } from '../types';
import { api } from './api';

export interface TaskPayload {
  title: string;
  description: string;
  project_id: string;
  assignee_id?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date?: string | null;
  estimated_hours: number;
  subtasks?: string[];
}

export const taskService = {
  async list(params?: {
    search?: string;
    project_id?: string;
    assignee_id?: string;
    status?: string;
    priority?: string;
  }) {
    const res = await api.get<{ success: boolean; data: TaskItem[] }>('/tasks', { params });
    return res.data.data;
  },

  async getById(id: string) {
    const res = await api.get<{ success: boolean; data: TaskItem }>(`/tasks/${id}`);
    return res.data.data;
  },

  async create(payload: TaskPayload) {
    const res = await api.post<{ success: boolean; data: TaskItem }>('/tasks', payload);
    return res.data.data;
  },

  async update(id: string, payload: Partial<Omit<TaskPayload, 'subtasks'>>) {
    const res = await api.put<{ success: boolean; data: TaskItem }>(`/tasks/${id}`, payload);
    return res.data.data;
  },

  async updateStatus(id: string, status: TaskStatus) {
    const res = await api.patch<{ success: boolean; data: TaskItem }>(`/tasks/${id}/status`, {
      status,
    });
    return res.data.data;
  },

  async remove(id: string) {
    await api.delete(`/tasks/${id}`);
  },

  async addSubtask(taskId: string, title: string) {
    const res = await api.post<{ success: boolean; data: SubtaskItem }>(
      `/tasks/${taskId}/subtasks`,
      { title }
    );
    return res.data.data;
  },

  async updateSubtask(
    taskId: string,
    subtaskId: string,
    payload: { title?: string; is_completed?: boolean }
  ) {
    const res = await api.patch<{ success: boolean; data: SubtaskItem }>(
      `/tasks/${taskId}/subtasks/${subtaskId}`,
      payload
    );
    return res.data.data;
  },

  async deleteSubtask(taskId: string, subtaskId: string) {
    await api.delete(`/tasks/${taskId}/subtasks/${subtaskId}`);
  },
};
