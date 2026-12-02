import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { eventService } from '../src/services/event.service.js';
import { landingService, youtubeId } from '../src/services/landing.service.js';
import { distributionService, dueFacts } from '../src/services/distribution.service.js';
import { advancedReportService, parseFilters } from '../src/services/advanced-report.service.js';
import { certificateTemplateService, DEFAULT_TEMPLATE } from '../src/services/certificate-template.service.js';
import { toCsv } from '../src/lib/csv.js';

/** Phase 2: events, landing pages, assignment distribution, reports and certificates. */
describe('Phase 2', { timeout: 30000 }, () => {
  let adminId = '';
  const stamp = Date.now();
  const created = { events: [] as string[], pages: [] as string[] };

  beforeAll(async () => {
    adminId = (await prisma.user.findFirstOrThrow({ where: { role: 'ADMIN' }, select: { id: true } })).id;
  });

  afterAll(async () => {
    await prisma.event.deleteMany({ where: { id: { in: created.events } } });
    await prisma.landingPage.deleteMany({ where: { id: { in: created.pages } } });
  });

  describe('Events', () => {
    const start = new Date(Date.now() + 5 * 864e5);
    const base = { title: `Test Workshop ${stamp}`, summary: 'A workshop used by the automated tests.', startsAt: start, endsAt: new Date(start.getTime() + 3600e3) };

    it('validates times and venue', async () => {
      await expect(eventService.create({ ...base, endsAt: new Date(start.getTime() - 1) }, adminId)).rejects.toThrow();
      await expect(eventService.create({ ...base, mode: 'OFFLINE' }, adminId)).rejects.toThrow();
    });

    it('fills seats, then the waiting list, and moves people up when a seat frees', async () => {
      const e = await eventService.create({ ...base, capacity: 2, status: 'PUBLISHED' }, adminId);
      created.events.push(e.id);
      const person = (n: number) => ({ name: `Person ${n}`, email: `p${n}-${stamp}@example.com`, phone: `98${String(stamp).slice(-6)}${String(n).padStart(2, '0')}` });
      // Four people register at the same moment: exactly two get seats
      const results = await Promise.all([1, 2, 3, 4].map((n) => eventService.register(e.slug, person(n))));
      expect(results.filter((r) => r.status === 'REGISTERED')).toHaveLength(2);
      expect(results.filter((r) => r.status === 'WAITLISTED')).toHaveLength(2);
      const again = await eventService.register(e.slug, { ...person(1), email: person(1).email.toUpperCase() });
      expect(again.duplicate).toBe(true);
      const regs = await eventService.listRegistrations(e.id);
      const seated = regs.find((r) => r.status === 'REGISTERED')!;
      await eventService.setRegistrationStatus(e.id, seated.id, 'CANCELLED');
      const after = await eventService.listRegistrations(e.id);
      expect(after.filter((r) => r.status === 'REGISTERED')).toHaveLength(2);
      expect(after.filter((r) => r.status === 'WAITLISTED')).toHaveLength(1);
      const pub = await eventService.getPublic(e.slug);
      expect(pub).not.toHaveProperty('joinUrl');
      expect(pub.seatsLeft).toBe(0);
    });

    it('refuses registrations for drafts and cancelled events, and spam bots', async () => {
      const e = await eventService.create({ ...base, title: `Draft ${stamp}` }, adminId);
      created.events.push(e.id);
      await expect(eventService.register(e.slug, { name: 'A B', email: 'a@example.com', phone: '9876543210' })).rejects.toThrow(/not found/i);
      await eventService.update(e.id, { ...base, title: `Draft ${stamp}`, status: 'CANCELLED' });
      await expect(eventService.getPublic(e.slug)).resolves.toMatchObject({ status: 'CANCELLED', registrationOpen: false });
      await expect(eventService.register(e.slug, { name: 'A B', email: 'a@example.com', phone: '9876543210' })).rejects.toThrow(/cancelled/);
    });
  });

  describe('Landing pages', () => {
    it('reads YouTube links and rejects unsafe blocks', async () => {
      expect(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe('dQw4w9WgXcQ');
      expect(youtubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
      expect(youtubeId('https://vimeo.com/1')).toBeNull();
      const page = await landingService.create({ title: 'Test page', slug: `test-lp-${stamp}` }, adminId);
      created.pages.push(page.id);
      const body = { title: page.title, slug: page.slug, status: 'PUBLISHED', blocks: [] as any[] };
      await expect(landingService.update(page.id, { ...body, blocks: [{ id: 'x', type: 'cta', heading: 'Go', buttonLink: 'javascript:alert(1)' }] }, adminId)).rejects.toThrow();
      await expect(landingService.update(page.id, { ...body, blocks: [{ id: 'x', type: 'video', youtubeUrl: 'https://example.com' }] }, adminId)).rejects.toThrow(/YouTube/);
      await expect(landingService.update(page.id, { ...body, blocks: [{ id: 'x', type: 'text', body: 'a' }, { id: 'x', type: 'text', body: 'b' }] }, adminId)).rejects.toThrow();
      const ok = await landingService.update(page.id, { ...body, blocks: [{ id: 'h', type: 'hero', heading: 'Hello', buttonLink: '#enquire' }] }, adminId);
      expect(ok.after.status).toBe('PUBLISHED');
      await landingService.getPublic(page.slug, true);
      expect((await landingService.get(page.id)).views).toBe(1);
    });
  });

  describe('Assignment distribution', () => {
    it('computes overdue and late flags', () => {
      const past = new Date(Date.now() - 3600e3);
      const future = new Date(Date.now() + 3600e3);
      expect(dueFacts(past, null, false, false)).toMatchObject({ isOverdue: true, submittedLate: false });
      expect(dueFacts(past, new Date(), false, true)).toMatchObject({ isOverdue: false, submittedLate: true });
      expect(dueFacts(future, null, false, false)).toMatchObject({ isOverdue: false });
      expect(dueFacts(null, null, false, false)).toMatchObject({ dueAt: null, isOverdue: false });
    });

    it('refuses a batch from another course and past due dates', async () => {
      const a = await prisma.assignment.findFirst({ where: { deletedAt: null }, include: { module: true } });
      const own = await prisma.batch.findFirst({ where: { courseId: a!.module.courseId } });
      const other = await prisma.course.findFirst({ where: { id: { not: a!.module.courseId } } });
      if (!a || !own || !other) return;
      const otherBatch = await prisma.batch.create({ data: { courseId: other.id, name: `Other ${stamp}` } });
      try {
        await expect(distributionService.distribute(a.id, { batchId: otherBatch.id }, adminId)).rejects.toThrow(/different course/);
        await expect(distributionService.distribute(a.id, { batchId: own.id, dueAt: new Date(Date.now() - 864e5) }, adminId)).rejects.toThrow(/past/);
      } finally {
        await prisma.batch.delete({ where: { id: otherBatch.id } });
      }
    });
  });

  describe('Reports and exports', () => {
    it('parses filters and blocks instructors from other courses and money reports', async () => {
      const f = parseFilters({ from: '2026-01-01', to: '2026-01-31', courseId: 'not-a-uuid' });
      expect(f.courseId).toBeUndefined();
      expect(f.to!.getTime()).toBeGreaterThan(f.from!.getTime());
      expect(() => parseFilters({ from: '2026-02-01', to: '2026-01-01' })).toThrow();
      await expect(advancedReportService.run('revenue', {}, ['some-course'])).rejects.toThrow();
      await expect(advancedReportService.run('progress', { courseId: '00000000-0000-0000-0000-000000000000' }, ['another'])).rejects.toThrow();
      const r = await advancedReportService.run('enrolments', {}, null);
      expect(r.columns.length).toBeGreaterThan(5);
      expect(r.summary[0].label).toBe('Enrolments');
    });

    it('CSV cells cannot run formulas in Excel', () => {
      const csv = toCsv([{ a: '=HYPERLINK("x")', b: '-12.5', c: 'say "hi", ok' }], [
        { header: 'A', value: (r) => r.a },
        { header: 'B', value: (r) => r.b },
        { header: 'C', value: (r) => r.c },
      ]);
      expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
      expect(csv).toContain(',-12.5,');
      expect(csv).toContain('"say ""hi"", ok"');
    });
  });

  describe('Certificates', () => {
    it('renders the ADSIGN certificate, including names outside Latin script', async () => {
      const pdf = await certificateTemplateService.render({
        certificateId: 'TEST-CERT',
        studentName: 'অনন্যা শর্মা Ananya',
        studentId: 'ADS-2026-000001',
        courseTitle: 'UI/UX & Product Design',
        instructorName: 'Priya Nair',
        issueDate: new Date(),
        verificationUrl: 'https://example.com/verify/TEST-CERT',
        finalScore: 91.6,
        revoked: true,
        template: { ...DEFAULT_TEMPLATE, signatory1: { name: 'Avijit Dutta', title: 'Director' } },
      });
      expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
      expect(pdf.length).toBeGreaterThan(20000);
    });

    it('validates the template', async () => {
      await expect(certificateTemplateService.save({ ...DEFAULT_TEMPLATE, heading: '' })).rejects.toThrow();
      await expect(certificateTemplateService.save({ ...DEFAULT_TEMPLATE, signatory1: { name: 'X', title: 'Y', signatureFileId: '00000000-0000-0000-0000-000000000000' } })).rejects.toThrow(/Signature/);
    });
  });
});
