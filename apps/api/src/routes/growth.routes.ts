import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { Role } from '@academy/shared';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { authRateLimiter } from '../middleware/rate-limit.middleware.js';
import { sendSuccess } from '../lib/utils.js';
import { recordAudit } from '../lib/audit.js';
import { toCsv, sendCsv, istDateTime } from '../lib/csv.js';
import { prisma } from '../lib/prisma.js';
import { eventService } from '../services/event.service.js';
import { landingService } from '../services/landing.service.js';
import { distributionService } from '../services/distribution.service.js';
import { certificateService } from '../services/certificate.service.js';
import { certificateTemplateService } from '../services/certificate-template.service.js';
import { homeContentService } from '../services/home-content.service.js';
import { config } from '../config/env.js';
import { BadRequestError } from '../lib/errors.js';
import { ownCourse, courseOf, scopedCourseIds } from '../lib/access.js';
import { advancedReportService, parseFilters, REPORT_TYPES, OFFICE_ONLY, ReportType } from '../services/advanced-report.service.js';

type Handler = (req: Request, res: Response) => Promise<unknown>;
const h = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const param = (req: Request, k: string) => String(req.params[k]);

// ==========================================
// Public: events & programmes, landing pages
// ==========================================
export const growthPublicRouter = Router();

growthPublicRouter.get('/events', h(async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=30');
  return sendSuccess(res, await eventService.listPublic());
}));

growthPublicRouter.get('/events/:slug', h(async (req, res) => sendSuccess(res, await eventService.getPublic(param(req, 'slug')))));

growthPublicRouter.post('/events/:slug/register', authRateLimiter, optionalAuthenticate, h(async (req, res) => {
  const result = await eventService.register(param(req, 'slug'), req.body || {}, req.user?.userId);
  return sendSuccess(res, result, result.duplicate ? 200 : 201);
}));

growthPublicRouter.get('/landing-pages/:slug', h(async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=30');
  return sendSuccess(res, await landingService.getPublic(param(req, 'slug'), false));
}));

/** Counted from the visitor's browser, so cached server renders don't inflate the numbers. */
growthPublicRouter.post('/landing-pages/:slug/view', authRateLimiter, h(async (req, res) => {
  await landingService.getPublic(param(req, 'slug'), true);
  return sendSuccess(res, { ok: true });
}));

/** Home page photos, offer artwork, partner logos, testimonials and creatives (Console → Home page). */
growthPublicRouter.get('/home-content', h(async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=86400, stale-if-error=86400');
  return sendSuccess(res, await homeContentService.get());
}));

// ==========================================
// Console: admins and office staff manage events and landing pages
// ==========================================
export const growthAdminRouter = Router();
const office = [authenticate, authorizeRoles(Role.ADMIN, Role.STAFF)];
const mainAdmin = [authenticate, authorizeRoles(Role.ADMIN)];

growthAdminRouter.get('/admin/events', ...office, h(async (req, res) => sendSuccess(res, await eventService.listAdmin())));
growthAdminRouter.get('/admin/events/:id', ...office, h(async (req, res) => sendSuccess(res, await eventService.getAdmin(param(req, 'id')))));

growthAdminRouter.post('/admin/events', ...office, h(async (req, res) => {
  const event = await eventService.create(req.body, req.user!.userId);
  await recordAudit(req, { action: 'EVENT_CREATED', entityType: 'Event', entityId: event.id, after: { title: event.title, status: event.status } });
  return sendSuccess(res, event, 201);
}));

growthAdminRouter.put('/admin/events/:id', ...office, h(async (req, res) => {
  const { before, after } = await eventService.update(param(req, 'id'), req.body);
  await recordAudit(req, {
    action: 'EVENT_UPDATED',
    entityType: 'Event',
    entityId: after.id,
    before: { title: before.title, status: before.status, startsAt: before.startsAt, capacity: before.capacity, fee: before.fee },
    after: { title: after.title, status: after.status, startsAt: after.startsAt, capacity: after.capacity, fee: after.fee },
  });
  return sendSuccess(res, after);
}));

growthAdminRouter.delete('/admin/events/:id', ...mainAdmin, h(async (req, res) => {
  const e = await eventService.remove(param(req, 'id'));
  await recordAudit(req, { action: 'EVENT_DELETED', entityType: 'Event', entityId: e.id, before: { title: e.title } });
  return sendSuccess(res, { id: e.id });
}));

growthAdminRouter.get('/admin/events/:id/registrations', ...office, h(async (req, res) =>
  sendSuccess(res, await eventService.listRegistrations(param(req, 'id'), req.query.status ? String(req.query.status) : undefined))
));

growthAdminRouter.put('/admin/events/:id/registrations/:regId', ...office, h(async (req, res) => {
  const { before, after } = await eventService.setRegistrationStatus(param(req, 'id'), param(req, 'regId'), String(req.body?.status || ''));
  await recordAudit(req, { action: 'EVENT_REGISTRATION_UPDATED', entityType: 'EventRegistration', entityId: after.id, before: { status: before.status }, after: { status: after.status } });
  return sendSuccess(res, after);
}));

growthAdminRouter.get('/admin/events/:id/registrations.csv', ...office, h(async (req, res) => {
  const event = await eventService.getAdmin(param(req, 'id'));
  const rows = await eventService.listRegistrations(event.id);
  const csv = toCsv(rows, [
    { header: 'Name', value: (r) => r.name },
    { header: 'Email', value: (r) => r.email },
    { header: 'Mobile', value: (r) => r.phone },
    { header: 'City', value: (r) => r.city },
    { header: 'Status', value: (r) => r.status },
    { header: 'Registered at (IST)', value: (r) => istDateTime(r.createdAt) },
    { header: 'Message', value: (r) => r.message },
  ]);
  return sendCsv(res, `registrations-${event.slug}.csv`, csv);
}));

growthAdminRouter.get('/admin/landing-pages', ...office, h(async (req, res) => sendSuccess(res, await landingService.list())));
growthAdminRouter.get('/admin/landing-pages/:id', ...office, h(async (req, res) => sendSuccess(res, await landingService.get(param(req, 'id')))));

growthAdminRouter.post('/admin/landing-pages', ...office, h(async (req, res) => {
  const page = await landingService.create(req.body || {}, req.user!.userId);
  await recordAudit(req, { action: 'LANDINGPAGE_CREATED', entityType: 'LandingPage', entityId: page.id, after: { title: page.title, slug: page.slug } });
  return sendSuccess(res, page, 201);
}));

growthAdminRouter.put('/admin/landing-pages/:id', ...office, h(async (req, res) => {
  const { before, after } = await landingService.update(param(req, 'id'), req.body, req.user!.userId);
  await recordAudit(req, {
    action: 'LANDINGPAGE_UPDATED',
    entityType: 'LandingPage',
    entityId: after.id,
    before: { title: before.title, slug: before.slug, status: before.status },
    after: { title: after.title, slug: after.slug, status: after.status },
  });
  return sendSuccess(res, after);
}));

growthAdminRouter.post('/admin/landing-pages/:id/duplicate', ...office, h(async (req, res) => {
  const page = await landingService.duplicate(param(req, 'id'), req.user!.userId);
  await recordAudit(req, { action: 'LANDINGPAGE_CREATED', entityType: 'LandingPage', entityId: page.id, after: { title: page.title, copiedFrom: param(req, 'id') } });
  return sendSuccess(res, page, 201);
}));

growthAdminRouter.delete('/admin/landing-pages/:id', ...mainAdmin, h(async (req, res) => {
  const page = await landingService.remove(param(req, 'id'));
  await recordAudit(req, { action: 'LANDINGPAGE_DELETED', entityType: 'LandingPage', entityId: page.id, before: { title: page.title, slug: page.slug } });
  return sendSuccess(res, { id: page.id });
}));

growthAdminRouter.get('/admin/landing-pages/:id/leads', ...office, h(async (req, res) => {
  const page = await landingService.get(param(req, 'id'));
  const leads = await prisma.inquiry.findMany({
    where: { campaign: page.slug },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { id: true, name: true, email: true, phone: true, status: true, utm: true, createdAt: true, course: { select: { title: true } } },
  });
  return sendSuccess(res, leads);
}));

// ==========================================
// Console: assignment distribution to batches (admins, staff, and instructors for their own courses)
// ==========================================
const anyConsole = [authenticate, authorizeRoles(Role.ADMIN, Role.STAFF, Role.INSTRUCTOR)];
const assignmentCourse = async (req: Request) =>
  (await prisma.assignment.findUnique({ where: { id: param(req, 'assignmentId') }, select: { module: { select: { courseId: true } } } }))?.module.courseId;

growthAdminRouter.get('/admin/courses/:courseId/assignment-distribution', ...anyConsole, ownCourse(courseOf.courseParam('courseId')), h(async (req, res) =>
  sendSuccess(res, await distributionService.overview(param(req, 'courseId')))
));

growthAdminRouter.put('/admin/assignments/:assignmentId/distributions', ...anyConsole, ownCourse(assignmentCourse), h(async (req, res) => {
  const { before, after, batch, assignment, notified } = await distributionService.distribute(param(req, 'assignmentId'), req.body || {}, req.user!.userId);
  await recordAudit(req, {
    action: before ? 'ASSIGNMENT_DISTRIBUTION_UPDATED' : 'ASSIGNMENT_DISTRIBUTED',
    entityType: 'AssignmentDistribution',
    entityId: after.id,
    before: before ? { dueAt: before.dueAt, note: before.note } : undefined,
    after: { assignment: assignment.title, batch: batch.name, dueAt: after.dueAt, note: after.note },
  });
  return sendSuccess(res, { ...after, notified });
}));

growthAdminRouter.delete('/admin/assignments/:assignmentId/distributions/:batchId', ...anyConsole, ownCourse(assignmentCourse), h(async (req, res) => {
  const d = await distributionService.withdraw(param(req, 'assignmentId'), param(req, 'batchId'));
  await recordAudit(req, { action: 'ASSIGNMENT_DISTRIBUTION_REMOVED', entityType: 'AssignmentDistribution', entityId: d.id, before: { batchId: d.batchId, dueAt: d.dueAt } });
  return sendSuccess(res, { id: d.id });
}));

// ==========================================
// Console: advanced reports with filters and CSV exports
// ==========================================
growthAdminRouter.get('/admin/report-filters', ...anyConsole, h(async (req, res) => {
  const scope = await scopedCourseIds(req);
  const courses = await prisma.course.findMany({
    where: { deletedAt: null, ...(scope ? { id: { in: scope } } : {}) },
    orderBy: { title: 'asc' },
    select: { id: true, title: true, batches: { select: { id: true, name: true }, orderBy: { startDate: 'asc' } } },
  });
  const types = REPORT_TYPES.filter((t) => !scope || !OFFICE_ONLY.includes(t));
  return sendSuccess(res, { courses, types });
}));

// "analytics" is the dashboard summary served by the console router (mounted after this one)
const notDashboardAnalytics = (req: Request, _res: Response, next: NextFunction) => (req.params.type === 'analytics' ? next('route') : next());
growthAdminRouter.get('/admin/reports/:type', notDashboardAnalytics, ...anyConsole, h(async (req, res) => {
  const type = param(req, 'type') as ReportType;
  const report = await advancedReportService.run(type, parseFilters(req.query as Record<string, unknown>), await scopedCourseIds(req));
  if (req.query.format === 'csv') {
    const csv = toCsv(report.rows, report.columns.map((c) => ({
      header: c.label,
      value: (r: Record<string, unknown>) => (c.type === 'date' ? istDateTime(r[c.key] as any) : r[c.key]),
    })));
    await recordAudit(req, { action: 'REPORT_EXPORTED', entityType: 'Report', entityId: type, details: { filters: req.query, rows: report.rows.length } });
    const stamp = new Date().toISOString().slice(0, 10);
    return sendCsv(res, `${type}-${stamp}.csv`, csv);
  }
  return sendSuccess(res, report);
}));

// ==========================================
// Certificates: PDF on demand (public, like the verify page) and the ADSIGN template
// ==========================================
growthPublicRouter.get('/certificates/:certificateId/pdf', h(async (req, res) => {
  const { buffer, cert } = await certificateService.renderPdf(param(req, 'certificateId'));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="ADSIGN-certificate-${cert.certificateId}.pdf"`);
  res.setHeader('Cache-Control', cert.status === 'VALID' ? 'public, max-age=600' : 'no-store');
  return res.send(buffer);
}));

// Home page content: office staff and main admins
const siteImageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } });

// Image picker used across the Console (course and event covers, landing pages, share images). Instructors
// use it for their own course covers, so every Console role may upload; the picture is public like any
// website image and only its address is saved, by an editor the person is already allowed to use.
growthAdminRouter.post('/admin/images', ...anyConsole, siteImageUpload.single('file'), h(async (req, res) => {
  if (!req.file) throw new BadRequestError('Choose a JPG, PNG or WebP image (up to 3 MB)');
  return sendSuccess(res, await homeContentService.uploadImage(req.file, req.user!.userId), 201);
}));

growthAdminRouter.get('/admin/home-content', ...office, h(async (req, res) => sendSuccess(res, await homeContentService.get())));

growthAdminRouter.put('/admin/home-content', ...office, h(async (req, res) => {
  const { before, after } = await homeContentService.save(req.body);
  await recordAudit(req, { action: 'HOME_CONTENT_UPDATED', entityType: 'Setting', entityId: 'home.content', before, after });
  return sendSuccess(res, after);
}));

growthAdminRouter.delete('/admin/home-content', ...mainAdmin, h(async (req, res) => {
  const { before, after } = await homeContentService.reset();
  await recordAudit(req, { action: 'HOME_CONTENT_RESET', entityType: 'Setting', entityId: 'home.content', before, after });
  return sendSuccess(res, after);
}));

growthAdminRouter.post('/admin/home-content/image', ...office, siteImageUpload.single('file'), h(async (req, res) => {
  if (!req.file) throw new BadRequestError('Choose a JPG, PNG or WebP image (up to 3 MB)');
  return sendSuccess(res, await homeContentService.uploadImage(req.file, req.user!.userId), 201);
}));

const signatureUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024, files: 1 } });

growthAdminRouter.get('/admin/certificate-template', ...office, h(async (req, res) => sendSuccess(res, await certificateTemplateService.get())));

growthAdminRouter.put('/admin/certificate-template', ...mainAdmin, h(async (req, res) => {
  const { before, after } = await certificateTemplateService.save(req.body);
  await recordAudit(req, { action: 'CERTIFICATE_TEMPLATE_UPDATED', entityType: 'Setting', entityId: 'certificate.template', before, after });
  return sendSuccess(res, after);
}));

growthAdminRouter.post('/admin/certificate-template/signature', ...mainAdmin, signatureUpload.single('file'), h(async (req, res) => {
  if (!req.file) throw new BadRequestError('Choose a PNG or JPG image of the signature');
  return sendSuccess(res, await certificateTemplateService.uploadSignature(req.file.buffer, req.file.originalname, req.file.mimetype, req.user!.userId), 201);
}));

growthAdminRouter.get('/admin/certificate-template/signature/:id', ...mainAdmin, h(async (req, res) => {
  const { file, bytes } = await certificateTemplateService.readSignature(param(req, 'id'));
  res.setHeader('Content-Type', file.mimetype);
  res.setHeader('Cache-Control', 'private, no-store');
  return res.send(bytes);
}));

/** Preview with sample details; the template in the body (unsaved changes) or the saved one. */
growthAdminRouter.post('/admin/certificate-template/preview', ...office, h(async (req, res) => {
  const saved = await certificateTemplateService.get();
  const template = req.body && Object.keys(req.body).length ? { ...saved, ...req.body, signatory1: { ...saved.signatory1, ...req.body.signatory1 }, signatory2: { ...saved.signatory2, ...req.body.signatory2 } } : saved;
  const buffer = await certificateTemplateService.render({
    certificateId: 'ADS-CERT-2026-PREVIEW',
    studentName: 'Ananya Sharma',
    studentId: 'ADS-2026-000123',
    courseTitle: 'UI/UX & Product Design with Figma',
    instructorName: 'Priya Nair',
    issueDate: new Date(),
    verificationUrl: `${config.clientUrl}/verify/ADS-CERT-2026-PREVIEW`,
    finalScore: 92,
    template,
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename="certificate-preview.pdf"');
  res.setHeader('Cache-Control', 'no-store');
  return res.send(buffer);
}));

growthAdminRouter.get('/admin/certificates', ...office, h(async (req, res) => {
  const q = String(req.query.search || '').trim();
  const certs = await prisma.certificate.findMany({
    where: {
      ...(req.query.status ? { status: String(req.query.status) as any } : {}),
      ...(q
        ? { OR: [{ certificateId: { contains: q, mode: 'insensitive' } }, { student: { name: { contains: q, mode: 'insensitive' } } }, { student: { studentId: { contains: q, mode: 'insensitive' } } }, { course: { title: { contains: q, mode: 'insensitive' } } }] }
        : {}),
    },
    orderBy: { issuedAt: 'desc' },
    take: 200,
    select: { certificateId: true, status: true, issuedAt: true, revokedAt: true, student: { select: { name: true, studentId: true } }, course: { select: { title: true } } },
  });
  return sendSuccess(res, certs.map((c) => ({ ...c, pdfUrl: certificateService.pdfUrl(c.certificateId) })));
}));
