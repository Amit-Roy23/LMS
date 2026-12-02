import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { config } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { notificationService } from './notification/notification.service.js';
import { NotificationChannel } from '@academy/shared';

export const distributionInputSchema = z.object({
  batchId: z.string().uuid('Choose a batch'),
  dueAt: z.coerce.date().optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
  /** Email and notify the batch's students (default yes) */
  notify: z.boolean().optional().default(true),
});

const dueText = (d?: Date | null) =>
  d
    ? `Please submit by ${d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} IST.`
    : 'There is no fixed due date; submit when you are ready.';

/** Students currently studying in a batch (active enrolment). */
const activeStudents = (batchId: string) =>
  prisma.enrollment.findMany({
    where: { batchId, status: { in: ['ACTIVE', 'COMPLETED'] as any }, accessStatus: 'ACTIVE' as any },
    select: { studentId: true, student: { select: { name: true, email: true } } },
  });

export class DistributionService {
  /** Assignments of a course × its batches, with due dates and submission progress per batch. */
  async overview(courseId: string) {
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true, title: true } });
    if (!course) throw new NotFoundError('Course not found');
    const [assignments, batches] = await Promise.all([
      prisma.assignment.findMany({
        where: { deletedAt: null, module: { courseId, deletedAt: null } },
        orderBy: { module: { order: 'asc' } },
        include: { module: { select: { title: true, order: true } }, distributions: true },
      }),
      prisma.batch.findMany({
        where: { courseId },
        orderBy: { startDate: 'asc' },
        select: { id: true, name: true, section: true, mode: true, status: true, enrollments: { where: { status: { in: ['ACTIVE', 'COMPLETED'] as any } }, select: { studentId: true } } },
      }),
    ]);
    const submissions = await prisma.assignmentSubmission.findMany({
      where: { assignmentId: { in: assignments.map((a) => a.id) } },
      select: { assignmentId: true, studentId: true, status: true, createdAt: true, version: true },
      orderBy: { createdAt: 'asc' },
    });

    return {
      course,
      batches: batches.map((b) => ({ id: b.id, name: b.name, section: b.section, mode: b.mode, status: b.status, students: b.enrollments.length })),
      assignments: assignments.map((a) => ({
        id: a.id,
        title: a.title,
        moduleTitle: a.module.title,
        maxScore: a.maxScore,
        distributions: batches.map((b) => {
          const d = a.distributions.find((x) => x.batchId === b.id) || null;
          const ids = new Set(b.enrollments.map((e) => e.studentId));
          const subs = submissions.filter((s) => s.assignmentId === a.id && ids.has(s.studentId));
          const firstByStudent = new Map<string, Date>();
          for (const s of subs) if (!firstByStudent.has(s.studentId)) firstByStudent.set(s.studentId, s.createdAt);
          const late = d?.dueAt ? [...firstByStudent.values()].filter((t) => t > d.dueAt!).length : 0;
          const approved = new Set(subs.filter((s) => s.status === 'APPROVED').map((s) => s.studentId)).size;
          return {
            batchId: b.id,
            distributed: !!d,
            dueAt: d?.dueAt || null,
            note: d?.note || null,
            distributedAt: d?.createdAt || null,
            students: ids.size,
            submitted: firstByStudent.size,
            late,
            approved,
            notSubmitted: ids.size - firstByStudent.size,
          };
        }),
      })),
    };
  }

  /** Gives an assignment to a batch (or updates its due date/note) and tells the students. */
  async distribute(assignmentId: string, input: unknown, userId: string) {
    const data = distributionInputSchema.parse(input);
    const assignment = await prisma.assignment.findFirst({
      where: { id: assignmentId, deletedAt: null },
      include: { module: { select: { id: true, courseId: true, course: { select: { title: true } } } } },
    });
    if (!assignment) throw new NotFoundError('Assignment not found');
    const batch = await prisma.batch.findUnique({ where: { id: data.batchId }, select: { id: true, name: true, courseId: true } });
    if (!batch) throw new NotFoundError('Batch not found');
    if (batch.courseId !== assignment.module.courseId) throw new BadRequestError('That batch belongs to a different course');
    if (data.dueAt && data.dueAt < new Date(Date.now() - 60_000)) throw new BadRequestError('The due date is in the past');

    const before = await prisma.assignmentDistribution.findUnique({ where: { assignmentId_batchId: { assignmentId, batchId: batch.id } } });
    const after = await prisma.assignmentDistribution.upsert({
      where: { assignmentId_batchId: { assignmentId, batchId: batch.id } },
      create: { assignmentId, batchId: batch.id, dueAt: data.dueAt || null, note: data.note || null, distributedById: userId },
      update: { dueAt: data.dueAt || null, note: data.note || null },
    });

    const dueChanged = !before || String(before.dueAt) !== String(after.dueAt) || (before.note || '') !== (after.note || '');
    let notified = 0;
    if (data.notify && dueChanged) {
      const students = await activeStudents(batch.id);
      const link = `${config.clientUrl}/student/courses/${assignment.module.courseId}/learn`;
      const title = before ? `Due date updated: ${assignment.title}` : `New assignment: ${assignment.title}`;
      const message = `${batch.name} · ${assignment.module.course.title}. ${dueText(after.dueAt)}`;
      if (students.length) {
        await prisma.notification.createMany({
          data: students.map((s) => ({ userId: s.studentId, title, message, type: 'SYSTEM' as any, link: `/student/courses/${assignment.module.courseId}/learn` })),
        });
      }
      for (const s of students) {
        notificationService
          .enqueueNotification({
            to: s.student.email,
            channel: NotificationChannel.EMAIL,
            templateKey: 'assignment_distributed',
            userId: s.studentId,
            variables: {
              name: s.student.name,
              batchName: batch.name,
              courseTitle: assignment.module.course.title,
              assignmentTitle: assignment.title,
              dueLine: dueText(after.dueAt),
              note: after.note || '',
              assignmentUrl: link,
            },
            idempotencyKey: `assign_dist_${after.id}_${s.studentId}_${after.updatedAt.getTime()}`,
          })
          .catch((err) => logger.error({ err }, 'Assignment email failed'));
      }
      notified = students.length;
    }
    return { before, after, batch, assignment, notified };
  }

  async withdraw(assignmentId: string, batchId: string) {
    const d = await prisma.assignmentDistribution.findUnique({ where: { assignmentId_batchId: { assignmentId, batchId } } });
    if (!d) throw new NotFoundError('This assignment was not given to that batch');
    await prisma.assignmentDistribution.delete({ where: { id: d.id } });
    return d;
  }
}

export const distributionService = new DistributionService();

/** Due-date facts for one student's submission (used by the student view and the review queue). */
export function dueFacts(dueAt: Date | null | undefined, firstSubmittedAt: Date | null | undefined, approved: boolean, pending: boolean) {
  if (!dueAt) return { dueAt: null, isOverdue: false, submittedLate: false };
  const now = new Date();
  return {
    dueAt,
    isOverdue: !firstSubmittedAt && !approved && !pending && now > dueAt,
    submittedLate: !!firstSubmittedAt && firstSubmittedAt > dueAt,
  };
}
