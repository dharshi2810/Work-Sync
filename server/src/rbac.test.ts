import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const managerUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'manager@worksync.com',
  full_name: 'Maya Manager',
  role: 'MANAGER',
  job_title: 'Engineering Manager',
  department: 'Product Engineering',
  avatar_url: null,
  manager_id: null,
  theme_preference: 'light',
  notifications_enabled: true,
  email_digest_enabled: true,
};

const memberPriya = {
  id: '22222222-2222-4222-8222-222222222222',
  email: 'priya@worksync.com',
  full_name: 'Priya S',
  role: 'MEMBER',
  job_title: 'Full-Stack Engineer',
  department: 'Product Engineering',
  avatar_url: null,
  manager_id: managerUser.id,
  theme_preference: 'light',
  notifications_enabled: true,
  email_digest_enabled: true,
};

const otherMemberId = '33333333-3333-4333-8333-333333333333';
const taskOwnedByOther = {
  id: '44444444-4444-4444-8444-444444444444',
  task_code: 'WS-101',
  title: 'Other Member Task',
  description: 'Restricted',
  project_id: '55555555-5555-4555-8555-555555555555',
  assignee_id: otherMemberId,
  created_by: managerUser.id,
  priority: 'High',
  status: 'Pending',
  due_date: '2026-12-20',
  estimated_hours: 4,
  project: { id: '55555555-5555-4555-8555-555555555555', name: 'Hospital', owner_id: managerUser.id },
  assignee: { id: otherMemberId, full_name: 'Raghav K', email: 'raghav@worksync.com', job_title: 'QA' },
  subtasks: [],
};

const taskOwnedByPriya = {
  ...taskOwnedByOther,
  id: '66666666-6666-4666-8666-666666666666',
  task_code: 'WS-104',
  title: 'Implement user login',
  assignee_id: memberPriya.id,
  assignee: { id: memberPriya.id, full_name: 'Priya S', email: 'priya@worksync.com', job_title: 'Engineer' },
};

let currentTaskRecord = taskOwnedByOther;

vi.mock('./config/supabase', () => {
  const makeQueryChain = (table: string) => {
    let selectedId: string | null = null;
    const chain: Record<string, any> = {
      select: () => chain,
      insert: () => chain,
      update: () => chain,
      upsert: () => chain,
      delete: () => chain,
      eq: (col: string, val: string) => {
        if (col === 'id') selectedId = val;
        return chain;
      },
      neq: () => chain,
      in: () => chain,
      or: () => chain,
      order: () => chain,
      limit: () => chain,
      single: async () => {
        if (table === 'profiles') {
          if (selectedId === managerUser.id) return { data: managerUser, error: null };
          return { data: memberPriya, error: null };
        }
        if (table === 'tasks') {
          return { data: currentTaskRecord, error: null };
        }
        return { data: null, error: null };
      },
      then: (resolve: (value: any) => void) => resolve({ data: [], error: null }),
    };
    return chain;
  };

  return {
    checkDatabaseConnection: async () => ({ configured: true, connected: true, message: 'Mocked' }),
    createSupabaseAnonClient: () => ({}),
    getSupabaseAdmin: () => ({
      auth: {
        getUser: async (token: string) => {
          if (token === 'member-token') return { data: { user: { id: memberPriya.id } }, error: null };
          if (token === 'manager-token') return { data: { user: { id: managerUser.id } }, error: null };
          return { data: { user: null }, error: { message: 'Invalid token' } };
        },
      },
      from: (table: string) => makeQueryChain(table),
    }),
  };
});

import { createApp } from './app';

describe('WorkSync Role-Based Access Control (RBAC)', () => {
  const app = createApp();

  beforeEach(() => {
    currentTaskRecord = taskOwnedByOther;
  });

  it('blocks Member from accessing Manager dashboard, project creation, task creation, and team invites', async () => {
    const [dashRes, projRes, taskRes, teamRes] = await Promise.all([
      request(app).get('/api/dashboard/manager').set('Authorization', 'Bearer member-token'),
      request(app)
        .post('/api/projects')
        .set('Authorization', 'Bearer member-token')
        .send({ name: 'Unauthorized Project' }),
      request(app)
        .post('/api/tasks')
        .set('Authorization', 'Bearer member-token')
        .send({ title: 'Hack Task', project_id: taskOwnedByOther.project_id }),
      request(app)
        .post('/api/team')
        .set('Authorization', 'Bearer member-token')
        .send({
          full_name: 'New User',
          email: 'new@worksync.com',
          password: 'password123',
        }),
    ]);

    expect(dashRes.status).toBe(403);
    expect(projRes.status).toBe(403);
    expect(taskRes.status).toBe(403);
    expect(teamRes.status).toBe(403);
  });

  it('rejects self role escalation in PUT /api/profile', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', 'Bearer member-token')
      .send({ full_name: 'Priya S', role: 'MANAGER' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('prevents Member from viewing or updating another Member task', async () => {
    currentTaskRecord = taskOwnedByOther;

    const getRes = await request(app)
      .get(`/api/tasks/${taskOwnedByOther.id}`)
      .set('Authorization', 'Bearer member-token');
    expect(getRes.status).toBe(403);

    const patchRes = await request(app)
      .patch(`/api/tasks/${taskOwnedByOther.id}/status`)
      .set('Authorization', 'Bearer member-token')
      .send({ status: 'Completed' });
    expect(patchRes.status).toBe(403);
  });

  it('allows Member to update status on their own assigned task', async () => {
    currentTaskRecord = taskOwnedByPriya;

    const res = await request(app)
      .patch(`/api/tasks/${taskOwnedByPriya.id}/status`)
      .set('Authorization', 'Bearer member-token')
      .send({ status: 'In Progress' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
