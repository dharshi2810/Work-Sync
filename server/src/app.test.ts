import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';

describe('WorkSync Backend API Security & Validation', () => {
  const app = createApp();

  it('GET /health returns server status and honest database status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('worksync-server');
    expect(res.body.database).toBeDefined();
  }, 10000);

  it('POST /api/auth/login rejects invalid input with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('Protected routes reject unauthenticated requests with 401', async () => {
    const [projectsRes, tasksRes, managerDashRes, profileRes] = await Promise.all([
      request(app).get('/api/projects'),
      request(app).get('/api/tasks'),
      request(app).get('/api/dashboard/manager'),
      request(app).get('/api/profile'),
    ]);

    expect(projectsRes.status).toBe(401);
    expect(tasksRes.status).toBe(401);
    expect(managerDashRes.status).toBe(401);
    expect(profileRes.status).toBe(401);
  });

  it('Unknown API routes return 404 JSON', async () => {
    const res = await request(app).get('/api/non-existent-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
