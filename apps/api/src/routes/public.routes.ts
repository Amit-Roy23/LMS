import { fileService } from '../services/file.service.js';
import { siteService } from '../services/site.service.js';
import { sendSuccess } from '../lib/utils.js';
import { instructorService } from '../services/instructor.service.js';
import { streamService } from '../services/stream.service.js';
import { billingController } from '../controllers/billing.controller.js';
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authController } from '../controllers/auth.controller.js';
import { courseController } from '../controllers/course.controller.js';
import { certificateController } from '../controllers/certificate.controller.js';
import { adminStudentController } from '../controllers/admin-student.controller.js';
import { notificationController } from '../controllers/notification.controller.js';
import { optionalAuthenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { authRateLimiter } from '../middleware/rate-limit.middleware.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  createInquirySchema,
} from '@academy/shared';

const router = Router();

// ==========================================
// Layer 1: Public Marketing & Auth Routes
// ==========================================

// Website settings (contact details, SEO, analytics IDs) and editable pages
router.get('/site-config', async (req, res, next) => {
  try {
    res.setHeader('Cache-Control', 'public, max-age=60');
    return sendSuccess(res, await siteService.publicConfig());
  } catch (err) {
    next(err);
  }
});
router.get('/site-pages/:slug', async (req, res, next) => {
  try {
    const page = await siteService.getPage(String(req.params.slug));
    res.setHeader('Cache-Control', 'public, max-age=60');
    return sendSuccess(res, { slug: page.slug, title: page.title, content: page.content, updatedAt: page.updatedAt });
  } catch (err) {
    next(err);
  }
});

// Health Check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    layer: 'L1 Marketing / Public API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Database check for the operator: reachable, schema up to date, demo data present (no secrets returned)
router.get('/health/db', async (req, res) => {
  const out: Record<string, unknown> = { database: 'unknown' };
  try {
    await prisma.$queryRaw`SELECT 1`;
    out.database = 'ok';
    // Tables and columns added by recent releases: anything missing means "npm run db:push" was not run
    const needed: [string, string][] = [
      ['SitePage', 'slug'],
      ['Course', 'language'],
      ['Course', 'outcomes'],
      ['Event', 'slug'],
      ['EventRegistration', 'status'],
      ['LandingPage', 'blocks'],
      ['AssignmentDistribution', 'dueAt'],
      ['Inquiry', 'campaign'],
      ['InstructorProfile', 'experience'],
      ['InstructorProfile', 'achievements'],
    ];
    const cols = await prisma.$queryRaw<{ table_name: string; column_name: string }[]>`
      SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = current_schema()`;
    const have = new Set(cols.map((c) => `${c.table_name}.${c.column_name}`));
    const missing = needed.map(([t, c]) => `${t}.${c}`).filter((k) => !have.has(k));
    out.schemaUpToDate = missing.length === 0;
    if (missing.length) {
      out.missing = missing;
      out.fix = 'Run "npm run db:push" against this database, then "npm run db:seed" for the demo data.';
    }
    if (missing.length === 0 || have.has('User.email')) {
      out.users = await prisma.user.count().catch(() => null);
      out.demoAdmin = !!(await prisma.user.findFirst({ where: { email: 'admin@creativeit.academy' }, select: { id: true } }).catch(() => null));
    }
    res.status(200).json(out);
  } catch (err: any) {
    out.database = 'error';
    out.code = err?.code || err?.errorCode || err?.name;
    res.status(503).json(out);
  }
});

// Real student reviews for the home page testimonials (4 and 5 stars with a written comment)
router.get('/reviews/featured', async (req, res, next) => {
  try {
    const rows = await prisma.feedback.findMany({
      where: { rating: { gte: 4 }, comment: { not: null }, course: { status: 'PUBLISHED', deletedAt: null } },
      orderBy: [{ rating: 'desc' }, { createdAt: 'desc' }],
      take: 60, // a wide pool, so the most detailed reviews can be chosen
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        student: { select: { name: true, avatar: true } },
        course: { select: { title: true, slug: true } },
      },
    });
    // One review per student, longest comments first, so the three cards differ
    const seen = new Set<string>();
    const featured = rows
      .filter((r) => (r.comment || '').trim().length >= 30)
      .sort((a, b) => (b.comment || '').length - (a.comment || '').length)
      .filter((r) => {
        const keys = [r.student.name, (r.comment || '').trim().toLowerCase()];
        if (keys.some((k) => seen.has(k))) return false;
        keys.forEach((k) => seen.add(k));
        return true;
      })
      .slice(0, 3);
    res.setHeader('Cache-Control', 'public, max-age=300');
    return sendSuccess(res, featured);
  } catch (err) {
    next(err);
  }
});

// Next scheduled live classes for the home page (published courses only; no join links)
router.get('/live-sessions/upcoming', async (req, res, next) => {
  try {
    const sessions = await prisma.liveSession.findMany({
      where: {
        startsAt: { gt: new Date() },
        durationMinutes: { lte: 24 * 60 },
        status: { in: ['SCHEDULED', 'LIVE'] },
        batch: { course: { status: 'PUBLISHED', deletedAt: null } },
      },
      orderBy: { startsAt: 'asc' },
      take: 12,
      select: {
        id: true,
        title: true,
        startsAt: true,
        durationMinutes: true,
        provider: true,
        batch: {
          select: {
            name: true,
            mode: true,
            course: { select: { title: true, slug: true, thumbnail: true, category: true, instructor: { select: { name: true } } } },
          },
        },
      },
    });
    // The same class often runs for several batches at once: list it once
    const seen = new Set<string>();
    const unique = sessions.filter((s) => {
      const key = `${s.title}|${s.startsAt.toISOString()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    res.setHeader('Cache-Control', 'public, max-age=60');
    return sendSuccess(
      res,
      unique.slice(0, 4).map((s) => ({
        id: s.id,
        title: s.title,
        startsAt: s.startsAt,
        durationMinutes: s.durationMinutes,
        provider: s.provider,
        batchName: s.batch.name,
        course: s.batch.course,
      }))
    );
  } catch (err) {
    next(err);
  }
});

// Demo learners with their Student IDs, for the sign-in page (demo personas only, never real students)
router.get('/demo-students', async (req, res, next) => {
  try {
    const rows = await prisma.user.findMany({
      where: { isDemo: true, role: 'STUDENT', deletedAt: null, status: 'ACTIVE', studentId: { not: null } },
      select: { name: true, email: true, studentId: true },
      orderBy: { studentId: 'asc' },
      take: 40,
    });
    res.setHeader('Cache-Control', 'public, max-age=60');
    return sendSuccess(res, rows);
  } catch (err) {
    next(err);
  }
});

// Authentication
router.post('/auth/register/request-otp', authRateLimiter, authController.requestRegistrationOtp);
router.post('/auth/register', authRateLimiter, validateBody(registerSchema), authController.register);
router.post('/auth/login/verify-otp', authRateLimiter, authController.verifyLoginOtp);
router.post('/auth/forgot-password/otp', authRateLimiter, authController.forgotPasswordOtp);
router.post('/auth/reset-password/otp', authRateLimiter, authController.resetPasswordOtp);
router.post('/auth/login', authRateLimiter, validateBody(loginSchema), authController.login);
router.post('/auth/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/auth/reset-password', authRateLimiter, validateBody(resetPasswordSchema), authController.resetPassword);
router.post('/auth/refresh', authController.refreshToken);
router.post('/auth/logout', authController.logout);

// Online Admission & Registration Flow
router.post('/admissions/apply', notificationController.applyAdmission);
router.post('/admissions/verify', notificationController.verifyAdmissionPayment);
router.get('/registrations/:id', notificationController.getRegistrationById);

// Public Course Catalog
router.get('/courses', courseController.listPublicCourses);
router.get('/courses/:slug', optionalAuthenticate, courseController.getCourseBySlug);

// Public Inquiries & Lead Generation
router.post('/inquiries', authRateLimiter, validateBody(createInquirySchema), adminStudentController.createInquiry);

// Public instructor profiles
router.get('/instructors', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400, stale-if-error=86400');
    res.json({ success: true, data: await instructorService.listPublic() });
  } catch (err) {
    next(err);
  }
});
router.get('/instructors/:slug', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400, stale-if-error=86400');
    res.json({ success: true, data: await instructorService.getPublic(String(req.params.slug)) });
  } catch (err) {
    next(err);
  }
});

// Public Certificate Verification
router.get('/certificates/verify/:certificateId', certificateController.verifyCertificate);

// Webhook status stubs
router.post('/webhooks/whatsapp', notificationController.webhookWhatsApp);
router.post('/webhooks/razorpay', billingController.razorpayWebhook);
router.get('/payments/config', billingController.checkoutConfig);

// Uploaded files: public profile photos, and study materials behind a per-student signed link
router.get('/files/:id', async (req, res, next) => {
  try {
    const { file, bytes } = await fileService.read(String(req.params.id));
    if (!file.isPublic) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'File not found' } });
    res.setHeader('Content-Type', file.mimetype);
    // A file's address never changes (a new upload gets a new id), so Vercel's servers and browsers can
    // keep it for a year: images keep showing even while the database is slow or unreachable.
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(bytes);
  } catch (err) {
    next(err);
  }
});
router.get('/files/:id/download', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    fileService.verifyDownload(id, String(req.query.u || ''), String(req.query.exp || ''), String(req.query.sig || ''));
    const { file, bytes } = await fileService.read(id);
    res.setHeader('Content-Type', file.mimetype);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(bytes);
  } catch (err) {
    next(err);
  }
});

// Protected HLS: signed playlist and decryption key (the link itself authenticates)
router.get('/stream/lessons/:id/playlist.m3u8', async (req, res, next) => {
  try {
    const body = await streamService.playlist(req, String(req.params.id), String(req.query.t || ''));
    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(body);
  } catch (err) {
    next(err);
  }
});
router.get('/stream/lessons/:id/key', async (req, res, next) => {
  try {
    const key = await streamService.key(req, String(req.params.id), String(req.query.t || ''));
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(key);
  } catch (err) {
    next(err);
  }
});
router.get('/invoices/:id/pdf', billingController.publicInvoicePdf);
router.post('/webhooks/sms', notificationController.webhookSms);

export { router as publicRouter };
