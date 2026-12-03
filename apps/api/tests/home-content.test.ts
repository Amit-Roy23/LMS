import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { createApp } from '../src/app.js';
import { config } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import { homeContentService, videoKind } from '../src/services/home-content.service.js';
import { DEFAULT_HOME_CONTENT } from '@academy/shared';

/** Console → Home page: validation, permissions, uploads and the public endpoint. */
describe('Home page content', () => {
  let server: http.Server;
  let base = '';
  const tokens: Record<string, string> = {};
  let original: string | null = null;

  const login = async (identifier: string, password: string) => {
    const r = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-device-id': 'home-content-test-device', 'x-forwarded-for': '10.88.0.1' }, body: JSON.stringify({ identifier, password }) });
    return ((await r.json()) as any).data.accessToken as string;
  };
  const call = (who: string, method: string, path: string, body?: unknown) =>
    fetch(base + path, { method, headers: { 'content-type': 'application/json', 'x-device-id': 'home-content-test-device', ...(who ? { authorization: `Bearer ${tokens[who]}` } : {}) }, body: body ? JSON.stringify(body) : undefined });

  beforeAll(async () => {
    config.security.requireOtpNewDevice = false;
    original = (await prisma.setting.findUnique({ where: { key: 'home.content' } }))?.value ?? null;
    server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as any).port}/api/v1`;
    tokens.admin = await login('admin@creativeit.academy', 'Admin@123');
    tokens.staff = await login('staff@creativeit.academy', 'Staff@123');
    tokens.instructor = await login('instructor@creativeit.academy', 'Instructor@123');
  });

  afterAll(async () => {
    server.close();
    if (original === null) await prisma.setting.deleteMany({ where: { key: 'home.content' } });
    else await prisma.setting.update({ where: { key: 'home.content' }, data: { value: original } });
  });

  it('recognises video links', () => {
    expect(videoKind('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
    expect(videoKind('https://youtu.be/dQw4w9WgXcQ')).toBe('youtube');
    expect(videoKind('https://vimeo.com/76979871')).toBe('vimeo');
    expect(videoKind('/media/lessons/x/1-1-intro.mp4')).toBe('file');
    expect(videoKind('https://cdn.example.com/a.webm')).toBe('file');
    expect(videoKind('http://youtube.com/watch?v=x')).toBeNull();
    expect(videoKind('javascript:alert(1)')).toBeNull();
  });

  it('serves the client artwork until something is saved', async () => {
    await prisma.setting.deleteMany({ where: { key: 'home.content' } });
    const r = await call('', 'GET', '/home-content');
    expect(r.status).toBe(200);
    const body: any = await r.json();
    expect(body.data.hero.image).toBe(DEFAULT_HOME_CONTENT.hero.image);
    expect(body.data.creatives).toHaveLength(5);
  });

  it('lets office staff save; instructors and visitors cannot', async () => {
    const next = { ...DEFAULT_HOME_CONTENT, partners: { ...DEFAULT_HOME_CONTENT.partners, visible: true, countLabel: '14+' } };
    expect((await call('instructor', 'PUT', '/admin/home-content', next)).status).toBe(403);
    expect((await call('', 'PUT', '/admin/home-content', next)).status).toBe(401);
    const r = await call('staff', 'PUT', '/admin/home-content', next);
    expect(r.status).toBe(200);
    const pub: any = await (await call('', 'GET', '/home-content')).json();
    expect(pub.data.partners.visible).toBe(true);
    const audit = await prisma.auditLog.findFirst({ where: { action: 'HOME_CONTENT_UPDATED' }, orderBy: { createdAt: 'desc' } });
    expect(audit).toBeTruthy();
  });

  it('refuses unsafe links, bad videos and duplicate ids with a clear message', async () => {
    const bad = async (patch: object, re: RegExp) => {
      const r = await call('staff', 'PUT', '/admin/home-content', { ...DEFAULT_HOME_CONTENT, ...patch });
      expect(r.status).toBe(400);
      expect(((await r.json()) as any).error.message).toMatch(re);
    };
    await bad({ offer: { ...DEFAULT_HOME_CONTENT.offer, link: 'javascript:alert(1)' } }, /offer › link/);
    await bad({ hero: { ...DEFAULT_HOME_CONTENT.hero, videoUrl: 'https://evil.example.com/watch' } }, /YouTube or Vimeo/);
    await bad({ hero: { ...DEFAULT_HOME_CONTENT.hero, image: 'data:image/png;base64,AAAA' } }, /image/);
    await bad({ creatives: [{ id: 'x', title: 'Clip', student: '', image: '/site/showcase/project-1.webp', type: 'video', url: 'not a link', showOnHome: true }] }, /YouTube, Vimeo/);
    await bad({ testimonials: [DEFAULT_HOME_CONTENT.testimonials[0], DEFAULT_HOME_CONTENT.testimonials[0]] }, /Duplicate/);
    await bad({ hero: { ...DEFAULT_HOME_CONTENT.hero, unexpected: 1 } }, /Unrecognized/i);
  });

  it('keeps working when older saved content lacks newer fields', async () => {
    await prisma.setting.upsert({
      where: { key: 'home.content' },
      create: { key: 'home.content', value: JSON.stringify({ hero: { image: '/site/home/hero.webp' } }), category: 'WEBSITE' },
      update: { value: JSON.stringify({ hero: { image: '/site/home/hero.webp' } }) },
    });
    const c = await homeContentService.get();
    expect(c.offer.desktopImage).toBe(DEFAULT_HOME_CONTENT.offer.desktopImage);
    expect(c.hero.videoUrl).toBe(DEFAULT_HOME_CONTENT.hero.videoUrl);
  });

  it('uploads website images (public) and refuses other files', async () => {
    const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
    const send = async (buf: Buffer, type: string, name: string) => {
      const fd = new FormData();
      fd.append('file', new Blob([buf], { type }), name);
      return fetch(`${base}/admin/home-content/image`, { method: 'POST', body: fd, headers: { authorization: `Bearer ${tokens.staff}`, 'x-device-id': 'home-content-test-device' } });
    };
    const ok = await send(png, 'image/png', 'logo.png');
    expect(ok.status).toBe(201);
    const url = ((await ok.json()) as any).data.url as string;
    expect(url).toMatch(/^\/api\/v1\/files\/[0-9a-f-]{36}$/);
    const img = await fetch(base.replace('/api/v1', '') + url);
    expect(img.status).toBe(200);
    expect(img.headers.get('content-type')).toBe('image/png');
    expect((await send(Buffer.from('<html>'), 'text/html', 'x.html')).status).toBe(400);
    expect((await send(Buffer.from('not really a png'), 'image/png', 'fake.png')).status).toBe(400);
    await prisma.storedFile.delete({ where: { id: url.split('/').pop()! } });
  });

  it('only a main admin can restore the original artwork', async () => {
    expect((await call('staff', 'DELETE', '/admin/home-content')).status).toBe(403);
    const r = await call('admin', 'DELETE', '/admin/home-content');
    expect(r.status).toBe(200);
    expect(await prisma.setting.findUnique({ where: { key: 'home.content' } })).toBeNull();
  });
});
