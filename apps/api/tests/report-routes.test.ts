import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { createApp } from '../src/app.js';
import { config } from '../src/config/env.js';

/**
 * The Phase 2 report route (/admin/reports/:type) must not swallow the dashboard summary
 * (/admin/reports/analytics), which lives in the console router mounted after it.
 */
describe('Report routes through the real app', () => {
  let server: http.Server;
  let base = '';
  const login = async (identifier: string, password: string) => {
    const r = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-device-id': 'report-routes-test-device', 'x-forwarded-for': '10.77.0.1' },
      body: JSON.stringify({ identifier, password }),
    });
    return ((await r.json()) as any).data.accessToken as string;
  };
  const get = (token: string, path: string) => fetch(base + path, { headers: { authorization: `Bearer ${token}`, 'x-device-id': 'report-routes-test-device' } });

  beforeAll(async () => {
    config.security.requireOtpNewDevice = false;
    server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as any).port}/api/v1`;
  });
  afterAll(() => server.close());

  for (const [who, id, pw] of [
    ['main admin', 'admin@creativeit.academy', 'Admin@123'],
    ['office staff', 'staff@creativeit.academy', 'Staff@123'],
    ['instructor', 'instructor@creativeit.academy', 'Instructor@123'],
  ]) {
    it(`${who}: dashboard analytics and filtered reports both load`, async () => {
      const token = await login(id, pw);
      const analytics = await get(token, '/admin/reports/analytics');
      expect(analytics.status).toBe(200);
      const body: any = await analytics.json();
      expect(body.data).toBeTruthy();
      expect((await get(token, '/admin/reports/enrolments')).status).toBe(200);
      expect((await get(token, '/admin/reports/not-a-report')).status).toBe(400);
    });
  }
});
