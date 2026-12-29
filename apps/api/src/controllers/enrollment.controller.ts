import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { paymentService } from '../services/payment/payment.service.js';
import { sendSuccess, sendPaginated } from '../lib/utils.js';
import { toCsv, sendCsv, istDateTime } from '../lib/csv.js';

export class EnrollmentController {
  async listMyEnrollments(req: Request, res: Response, next: NextFunction) {
    try {
      const enrollments = await prisma.enrollment.findMany({
        where: { studentId: req.user!.userId },
        include: {
          course: {
            include: {
              instructor: { select: { id: true, name: true, avatar: true } },
              _count: { select: { modules: true } },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      });

      return sendSuccess(res, enrollments);
    } catch (err) {
      next(err);
    }
  }

  async listAllEnrollments(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
      const skip = (page - 1) * limit;
      const role = req.user!.role;
      // Contact details (mobile) and the CSV are for the office team that follows up with learners
      const office = role === 'ADMIN' || role === 'STAFF';
      const type = req.query.type === 'free' || req.query.type === 'paid' ? (req.query.type as 'free' | 'paid') : null;
      const q = String(req.query.q || '').trim().slice(0, 100);
      const where: any = {
        // Instructors see enrolments in their own courses only
        ...(role === 'INSTRUCTOR' ? { course: { instructorId: req.user!.userId } } : {}),
      };
      // Free-course learners (leads to follow up) or paying learners
      if (type) where.course = { ...(where.course || {}), price: type === 'free' ? 0 : { gt: 0 } };
      if (q) {
        where.OR = [
          { student: { name: { contains: q, mode: 'insensitive' } } },
          { student: { email: { contains: q, mode: 'insensitive' } } },
          ...(office ? [{ student: { phone: { contains: q } } }] : []),
          { course: { title: { contains: q, mode: 'insensitive' } } },
        ];
      }
      const include = {
        student: { select: { id: true, name: true, email: true, avatar: true, ...(office ? { phone: true } : {}), lastLoginAt: true } },
        course: { select: { id: true, title: true, price: true, category: true } },
        payment: true,
      };

      if (req.query.format === 'csv') {
        if (!office) return res.status(403).json({ success: false, error: { message: 'Only the office team can download learner contacts' } });
        const rows: any[] = await prisma.enrollment.findMany({ where, take: 10000, orderBy: { enrolledAt: 'desc' }, include });
        const csv = toCsv(rows, [
          { header: 'Name', value: (r) => r.student?.name },
          { header: 'Mobile', value: (r) => r.student?.phone },
          { header: 'Email', value: (r) => r.student?.email },
          { header: 'Course', value: (r) => r.course?.title },
          { header: 'Category', value: (r) => r.course?.category },
          { header: 'Type', value: (r) => (r.course?.price ? 'Paid' : 'Free') },
          { header: 'Enrolled (IST)', value: (r) => istDateTime(r.enrolledAt) },
          { header: 'Status', value: (r) => r.status },
          { header: 'Last sign-in (IST)', value: (r) => istDateTime(r.student?.lastLoginAt) },
        ]);
        return sendCsv(res, `${type === 'free' ? 'free-course-learners' : type === 'paid' ? 'paid-enrollments' : 'enrollments'}-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      }

      const [items, total] = await Promise.all([
        prisma.enrollment.findMany({ where, skip, take: limit, orderBy: { enrolledAt: 'desc' }, include }),
        prisma.enrollment.count({ where }),
      ]);

      return sendPaginated(res, items, total, page, limit);
    } catch (err) {
      next(err);
    }
  }

  async createCheckout(req: Request, res: Response, next: NextFunction) {
    try {
      const { courseId, billing } = req.body;
      // The gateway is chosen by the server; any provider sent by the browser is ignored
      const order = await paymentService.createEnrollmentOrder(req.user!.userId, courseId, undefined, billing);
      return sendSuccess(res, order, 201);
    } catch (err) {
      next(err);
    }
  }

  async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      // Razorpay Checkout returns razorpay_order_id, razorpay_payment_id and razorpay_signature
      const { paymentId, providerRef, signature, razorpayPaymentId, razorpaySignature } = req.body;
      const result = await paymentService.verifyAndCompleteEnrollment(
        paymentId,
        providerRef,
        razorpaySignature || signature,
        req.user!.userId,
        razorpayPaymentId
      );
      return sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  }
}

export const enrollmentController = new EnrollmentController();
