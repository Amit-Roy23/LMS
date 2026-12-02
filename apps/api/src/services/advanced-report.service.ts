import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ForbiddenError } from '../lib/errors.js';

export type ColType = 'text' | 'number' | 'money' | 'date' | 'percent';
export interface ReportColumn {
  key: string;
  label: string;
  type?: ColType;
}
export interface ReportResult {
  type: ReportType;
  title: string;
  columns: ReportColumn[];
  rows: Record<string, unknown>[];
  summary: { label: string; value: number | string; type?: ColType }[];
  truncated: boolean;
}

export const REPORT_TYPES = ['enrolments', 'progress', 'assessments', 'questions', 'attendance', 'revenue', 'enquiries', 'events'] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
/** Reports with money or leads are for admins and office staff only. */
export const OFFICE_ONLY: ReportType[] = ['revenue', 'enquiries', 'events'];

export interface ReportFilters {
  from?: Date;
  to?: Date;
  courseId?: string;
  batchId?: string;
  status?: string;
}

const MAX_ROWS = 10000;
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);
const cap = <T>(rows: T[]) => ({ rows: rows.slice(0, MAX_ROWS), truncated: rows.length > MAX_ROWS });

/** Parses query-string filters; "to" includes the whole day. */
export function parseFilters(q: Record<string, unknown>): ReportFilters {
  const date = (v: unknown, endOfDay = false) => {
    if (!v) return undefined;
    const s = String(v);
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}+05:30` : s);
    if (Number.isNaN(d.getTime())) throw new BadRequestError('Dates must look like 2026-12-31');
    return d;
  };
  const f: ReportFilters = { from: date(q.from), to: date(q.to, true) };
  if (f.from && f.to && f.from > f.to) throw new BadRequestError('The start date is after the end date');
  const id = (v: unknown) => (v && /^[0-9a-f-]{36}$/i.test(String(v)) ? String(v) : undefined);
  f.courseId = id(q.courseId);
  f.batchId = id(q.batchId);
  if (q.status) f.status = String(q.status).toUpperCase().replace(/[^A-Z_]/g, '');
  return f;
}

export class AdvancedReportService {
  /**
   * Runs a report. `scope` is null for admins/staff (all courses) or the instructor's own
   * course ids; asking for another course is refused.
   */
  async run(type: ReportType, f: ReportFilters, scope: string[] | null): Promise<ReportResult> {
    if (!REPORT_TYPES.includes(type)) throw new BadRequestError('Unknown report');
    if (scope && OFFICE_ONLY.includes(type)) throw new ForbiddenError('This report is for admins and office staff');
    if (scope && f.courseId && !scope.includes(f.courseId)) throw new ForbiddenError('You can only report on your own courses');
    const courseIds = f.courseId ? [f.courseId] : scope;
    const range = f.from || f.to ? { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lte: f.to } : {}) } : undefined;
    switch (type) {
      case 'enrolments':
        return this.enrolments(f, courseIds, range);
      case 'progress':
        return this.progress(f, courseIds, range);
      case 'assessments':
        return this.assessments(f, courseIds, range);
      case 'questions':
        return this.questions(courseIds, range);
      case 'attendance':
        return this.attendance(f, courseIds, range);
      case 'revenue':
        return this.revenue(f, courseIds, range);
      case 'enquiries':
        return this.enquiries(f, courseIds, range);
      case 'events':
        return this.events(range);
    }
  }

  private enrolmentWhere(f: ReportFilters, courseIds: string[] | null, range?: Prisma.DateTimeFilter): Prisma.EnrollmentWhereInput {
    return {
      ...(courseIds ? { courseId: { in: courseIds } } : {}),
      ...(f.batchId ? { batchId: f.batchId } : {}),
      ...(range ? { enrolledAt: range } : {}),
      ...(f.status && ['ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED'].includes(f.status) ? { status: f.status as any } : {}),
      course: { deletedAt: null },
    };
  }

  private async enrolments(f: ReportFilters, courseIds: string[] | null, range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const rows = await prisma.enrollment.findMany({
      where: this.enrolmentWhere(f, courseIds, range),
      orderBy: { enrolledAt: 'desc' },
      take: MAX_ROWS + 1,
      select: {
        enrolledAt: true,
        completedAt: true,
        mode: true,
        status: true,
        paymentStatus: true,
        accessStatus: true,
        student: { select: { name: true, email: true, phone: true, studentId: true } },
        course: { select: { title: true } },
        batch: { select: { name: true } },
        payment: { select: { amount: true } },
      },
    });
    const { rows: shown, truncated } = cap(rows);
    const completed = rows.filter((r) => r.status === 'COMPLETED').length;
    return {
      type: 'enrolments',
      title: 'Enrolments',
      columns: [
        { key: 'enrolledAt', label: 'Enrolled', type: 'date' },
        { key: 'studentId', label: 'Student ID' },
        { key: 'name', label: 'Student' },
        { key: 'phone', label: 'Mobile' },
        { key: 'email', label: 'Email' },
        { key: 'course', label: 'Course' },
        { key: 'batch', label: 'Batch' },
        { key: 'mode', label: 'Mode' },
        { key: 'status', label: 'Status' },
        { key: 'payment', label: 'Payment' },
        { key: 'amount', label: 'Paid', type: 'money' },
        { key: 'completedAt', label: 'Completed', type: 'date' },
      ],
      rows: shown.map((r) => ({
        enrolledAt: r.enrolledAt,
        studentId: r.student.studentId,
        name: r.student.name,
        phone: r.student.phone,
        email: r.student.email,
        course: r.course.title,
        batch: r.batch?.name || '',
        mode: r.mode,
        status: r.status,
        payment: r.paymentStatus,
        amount: r.payment?.amount ?? 0,
        completedAt: r.completedAt,
      })),
      summary: [
        { label: 'Enrolments', value: rows.length, type: 'number' },
        { label: 'Students', value: new Set(rows.map((r) => r.student.email)).size, type: 'number' },
        { label: 'Completed', value: completed, type: 'number' },
        { label: 'Completion rate', value: pct(completed, rows.length), type: 'percent' },
      ],
      truncated,
    };
  }

  private async progress(f: ReportFilters, courseIds: string[] | null, range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const enrols = await prisma.enrollment.findMany({
      where: { ...this.enrolmentWhere(f, courseIds, range), status: { in: ['ACTIVE', 'COMPLETED'] } },
      take: MAX_ROWS + 1,
      orderBy: { enrolledAt: 'desc' },
      select: { studentId: true, courseId: true, status: true, student: { select: { name: true, studentId: true, phone: true } }, course: { select: { title: true } }, batch: { select: { name: true } } },
    });
    const cIds = [...new Set(enrols.map((e) => e.courseId))];
    const sIds = [...new Set(enrols.map((e) => e.studentId))];
    const [lessons, lessonDone, lastSeen, quizBest, certs] = await Promise.all([
      prisma.lesson.groupBy({ by: ['moduleId'], where: { deletedAt: null, module: { courseId: { in: cIds }, deletedAt: null } }, _count: { _all: true } }),
      prisma.lessonProgress.findMany({ where: { studentId: { in: sIds }, completedAt: { not: null }, lesson: { module: { courseId: { in: cIds } } } }, select: { studentId: true, lesson: { select: { module: { select: { courseId: true } } } } } }),
      prisma.lessonProgress.findMany({ where: { studentId: { in: sIds }, lesson: { module: { courseId: { in: cIds } } } }, select: { studentId: true, updatedAt: true, lesson: { select: { module: { select: { courseId: true } } } } } }),
      prisma.quizAttempt.findMany({ where: { studentId: { in: sIds }, quiz: { module: { courseId: { in: cIds } } }, submittedAt: { not: null } }, select: { studentId: true, quizId: true, scorePercent: true, isPassed: true, quiz: { select: { module: { select: { courseId: true } } } } } }),
      prisma.certificate.findMany({ where: { studentId: { in: sIds }, courseId: { in: cIds }, status: 'VALID' }, select: { studentId: true, courseId: true, issuedAt: true } }),
    ]);
    const modules = await prisma.module.findMany({ where: { id: { in: lessons.map((l) => l.moduleId) } }, select: { id: true, courseId: true } });
    const totalLessons = new Map<string, number>();
    for (const l of lessons) {
      const c = modules.find((m) => m.id === l.moduleId)?.courseId;
      if (c) totalLessons.set(c, (totalLessons.get(c) || 0) + l._count._all);
    }
    const key = (s: string, c: string) => `${s}|${c}`;
    const done = new Map<string, number>();
    for (const p of lessonDone) done.set(key(p.studentId, p.lesson.module.courseId), (done.get(key(p.studentId, p.lesson.module.courseId)) || 0) + 1);
    const seen = new Map<string, Date>();
    for (const p of lastSeen) {
      const k = key(p.studentId, p.lesson.module.courseId);
      if (!seen.has(k) || seen.get(k)! < p.updatedAt) seen.set(k, p.updatedAt);
    }
    const best = new Map<string, Map<string, { score: number; passed: boolean }>>();
    for (const a of quizBest) {
      const k = key(a.studentId, a.quiz.module.courseId);
      if (!best.has(k)) best.set(k, new Map());
      const m = best.get(k)!;
      const prev = m.get(a.quizId);
      if (!prev || a.scorePercent > prev.score) m.set(a.quizId, { score: a.scorePercent, passed: a.isPassed || !!prev?.passed });
    }
    const now = Date.now();
    const data = enrols.map((e) => {
      const k = key(e.studentId, e.courseId);
      const total = totalLessons.get(e.courseId) || 0;
      const completeLessons = Math.min(done.get(k) || 0, total);
      const progress = pct(completeLessons, total);
      const last = seen.get(k) || null;
      const quizzes = [...(best.get(k)?.values() || [])];
      const cert = certs.find((c) => c.studentId === e.studentId && c.courseId === e.courseId);
      const daysIdle = last ? Math.floor((now - last.getTime()) / 864e5) : null;
      const atRisk = !cert && progress < 100 && (daysIdle === null || daysIdle >= 14);
      return {
        studentId: e.student.studentId,
        name: e.student.name,
        phone: e.student.phone,
        course: e.course.title,
        batch: e.batch?.name || '',
        lessons: `${completeLessons}/${total}`,
        progress,
        quizAvg: quizzes.length ? avg(quizzes.map((q) => q.score)) : null,
        quizzesPassed: quizzes.filter((q) => q.passed).length,
        lastActivity: last,
        certificate: cert ? 'Issued' : '',
        flag: cert ? 'Certified' : atRisk ? `At risk${daysIdle === null ? ' (not started)' : ` (${daysIdle} days idle)`}` : progress >= 100 ? 'Finished lessons' : 'On track',
      };
    });
    const { rows, truncated } = cap(data);
    return {
      type: 'progress',
      title: 'Student progress',
      columns: [
        { key: 'studentId', label: 'Student ID' },
        { key: 'name', label: 'Student' },
        { key: 'phone', label: 'Mobile' },
        { key: 'course', label: 'Course' },
        { key: 'batch', label: 'Batch' },
        { key: 'lessons', label: 'Lessons done' },
        { key: 'progress', label: 'Progress', type: 'percent' },
        { key: 'quizAvg', label: 'Quiz average', type: 'percent' },
        { key: 'quizzesPassed', label: 'Quizzes passed', type: 'number' },
        { key: 'lastActivity', label: 'Last activity', type: 'date' },
        { key: 'certificate', label: 'Certificate' },
        { key: 'flag', label: 'Status' },
      ],
      rows,
      summary: [
        { label: 'Learners', value: data.length, type: 'number' },
        { label: 'Average progress', value: avg(data.map((d) => d.progress)), type: 'percent' },
        { label: 'At risk', value: data.filter((d) => d.flag.startsWith('At risk')).length, type: 'number' },
        { label: 'Certified', value: data.filter((d) => d.certificate).length, type: 'number' },
      ],
      truncated,
    };
  }

  /** Per student and course: best module-quiz, mock-test and final-exam results. */
  private async assessments(f: ReportFilters, courseIds: string[] | null, range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const inCourse = courseIds ? { in: courseIds } : undefined;
    const batchStudents = f.batchId ? (await prisma.enrollment.findMany({ where: { batchId: f.batchId }, select: { studentId: true } })).map((e) => e.studentId) : null;
    const who = batchStudents ? { studentId: { in: batchStudents } } : {};
    const when = range ? { submittedAt: range } : {};
    const [quiz, mock, final] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: { ...who, ...when, submittedAt: { not: null, ...(range || {}) }, quiz: { module: { ...(inCourse ? { courseId: inCourse } : {}), course: { deletedAt: null } } } },
        select: { studentId: true, scorePercent: true, isPassed: true, quizId: true, student: { select: { name: true, studentId: true } }, quiz: { select: { module: { select: { course: { select: { id: true, title: true } } } } } } },
      }),
      prisma.mockTestAttempt.findMany({
        where: { ...who, ...when, mockTest: { ...(inCourse ? { courseId: inCourse } : {}), course: { deletedAt: null } } },
        select: { studentId: true, scorePercent: true, isPassed: true, student: { select: { name: true, studentId: true } }, mockTest: { select: { course: { select: { id: true, title: true } } } } },
      }),
      prisma.examAttempt.findMany({
        where: { ...who, ...when, finalAssessment: { ...(inCourse ? { courseId: inCourse } : {}), course: { deletedAt: null } } },
        select: { studentId: true, scorePercent: true, isPassed: true, student: { select: { name: true, studentId: true } }, finalAssessment: { select: { course: { select: { id: true, title: true } } } } },
      }),
    ]);
    type Acc = { studentId: string | null; name: string; course: string; quizAttempts: number; quizzes: Map<string, number>; quizPassed: Set<string>; mockBest: number | null; mockAttempts: number; mockPassed: boolean; finalBest: number | null; finalAttempts: number; finalPassed: boolean };
    const acc = new Map<string, Acc>();
    const get = (sid: string, student: { name: string; studentId: string | null }, course: { id: string; title: string }) => {
      const k = `${sid}|${course.id}`;
      if (!acc.has(k)) acc.set(k, { studentId: student.studentId, name: student.name, course: course.title, quizAttempts: 0, quizzes: new Map(), quizPassed: new Set(), mockBest: null, mockAttempts: 0, mockPassed: false, finalBest: null, finalAttempts: 0, finalPassed: false });
      return acc.get(k)!;
    };
    for (const a of quiz) {
      const r = get(a.studentId, a.student, a.quiz.module.course);
      r.quizAttempts++;
      r.quizzes.set(a.quizId, Math.max(r.quizzes.get(a.quizId) ?? 0, a.scorePercent));
      if (a.isPassed) r.quizPassed.add(a.quizId);
    }
    for (const a of mock) {
      const r = get(a.studentId, a.student, a.mockTest.course);
      r.mockAttempts++;
      r.mockBest = Math.max(r.mockBest ?? 0, a.scorePercent);
      r.mockPassed ||= a.isPassed;
    }
    for (const a of final) {
      const r = get(a.studentId, a.student, a.finalAssessment.course);
      r.finalAttempts++;
      r.finalBest = Math.max(r.finalBest ?? 0, a.scorePercent);
      r.finalPassed ||= a.isPassed;
    }
    const data = [...acc.values()].map((r) => ({
      studentId: r.studentId,
      name: r.name,
      course: r.course,
      quizAvg: r.quizzes.size ? avg([...r.quizzes.values()]) : null,
      quizzesPassed: `${r.quizPassed.size}/${r.quizzes.size}`,
      quizAttempts: r.quizAttempts,
      mockBest: r.mockBest,
      mockResult: r.mockAttempts ? (r.mockPassed ? 'Passed' : 'Not yet') : '',
      mockAttempts: r.mockAttempts,
      finalBest: r.finalBest,
      finalResult: r.finalAttempts ? (r.finalPassed ? 'Passed' : 'Not yet') : '',
      finalAttempts: r.finalAttempts,
    }));
    const firstTry = (attempts: { studentId: string; isPassed: boolean }[]) => attempts.length;
    const passRate = (attempts: { studentId: string; isPassed: boolean }[]) => {
      const byStudent = new Map<string, boolean>();
      for (const a of attempts) byStudent.set(a.studentId, byStudent.get(a.studentId) || a.isPassed);
      return pct([...byStudent.values()].filter(Boolean).length, byStudent.size);
    };
    const { rows, truncated } = cap(data);
    return {
      type: 'assessments',
      title: 'Assessment results',
      columns: [
        { key: 'studentId', label: 'Student ID' },
        { key: 'name', label: 'Student' },
        { key: 'course', label: 'Course' },
        { key: 'quizAvg', label: 'Quiz best average', type: 'percent' },
        { key: 'quizzesPassed', label: 'Quizzes passed' },
        { key: 'quizAttempts', label: 'Quiz attempts', type: 'number' },
        { key: 'mockBest', label: 'Mock test best', type: 'percent' },
        { key: 'mockResult', label: 'Mock test' },
        { key: 'mockAttempts', label: 'Mock attempts', type: 'number' },
        { key: 'finalBest', label: 'Final exam best', type: 'percent' },
        { key: 'finalResult', label: 'Final exam' },
        { key: 'finalAttempts', label: 'Final attempts', type: 'number' },
      ],
      rows,
      summary: [
        { label: 'Quiz attempts', value: firstTry(quiz), type: 'number' },
        { label: 'Quiz average', value: avg(quiz.map((a) => a.scorePercent)), type: 'percent' },
        { label: 'Mock test pass rate', value: passRate(mock), type: 'percent' },
        { label: 'Final exam pass rate', value: passRate(final), type: 'percent' },
      ],
      truncated,
    };
  }

  /** Module-quiz questions students get wrong most often, to improve teaching. */
  private async questions(courseIds: string[] | null, range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const answers = await prisma.attemptAnswer.groupBy({
      by: ['questionId', 'isCorrect'],
      where: { attempt: { submittedAt: { not: null, ...(range || {}) }, quiz: { module: { ...(courseIds ? { courseId: { in: courseIds } } : {}), course: { deletedAt: null } } } } },
      _count: { _all: true },
    });
    const qIds = [...new Set(answers.map((a) => a.questionId))];
    const qs = await prisma.question.findMany({ where: { id: { in: qIds } }, select: { id: true, text: true, quiz: { select: { title: true, module: { select: { title: true, course: { select: { title: true } } } } } } } });
    const data = qs
      .map((q) => {
        const right = answers.filter((a) => a.questionId === q.id && a.isCorrect).reduce((n, a) => n + a._count._all, 0);
        const wrong = answers.filter((a) => a.questionId === q.id && !a.isCorrect).reduce((n, a) => n + a._count._all, 0);
        return { course: q.quiz.module.course.title, quiz: q.quiz.title, question: q.text, answered: right + wrong, correct: pct(right, right + wrong) };
      })
      .filter((r) => r.answered > 0)
      .sort((a, b) => a.correct - b.correct || b.answered - a.answered);
    const { rows, truncated } = cap(data);
    return {
      type: 'questions',
      title: 'Hardest quiz questions',
      columns: [
        { key: 'course', label: 'Course' },
        { key: 'quiz', label: 'Quiz' },
        { key: 'question', label: 'Question' },
        { key: 'answered', label: 'Times answered', type: 'number' },
        { key: 'correct', label: 'Answered correctly', type: 'percent' },
      ],
      rows,
      summary: [
        { label: 'Questions answered', value: data.length, type: 'number' },
        { label: 'Average correct', value: avg(data.map((d) => d.correct)), type: 'percent' },
        { label: 'Below 50% correct', value: data.filter((d) => d.correct < 50).length, type: 'number' },
      ],
      truncated,
    };
  }

  private async attendance(f: ReportFilters, courseIds: string[] | null, range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const sessions = await prisma.liveSession.findMany({
      where: {
        startsAt: { lte: new Date(), ...(range || {}) },
        durationMinutes: { lte: 24 * 60 },
        ...(f.batchId ? { batchId: f.batchId } : {}),
        batch: { ...(courseIds ? { courseId: { in: courseIds } } : {}), course: { deletedAt: null } },
      },
      orderBy: { startsAt: 'desc' },
      take: MAX_ROWS + 1,
      select: {
        title: true,
        startsAt: true,
        durationMinutes: true,
        recordingUrl: true,
        batch: { select: { name: true, course: { select: { title: true } }, _count: { select: { enrollments: { where: { status: { in: ['ACTIVE', 'COMPLETED'] } } } } } } },
        attendances: { select: { status: true } },
      },
    });
    const data = sessions.map((s) => {
      const present = s.attendances.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
      const enrolled = s.batch._count.enrollments;
      return {
        startsAt: s.startsAt,
        course: s.batch.course.title,
        batch: s.batch.name,
        title: s.title,
        minutes: s.durationMinutes,
        enrolled,
        present,
        attendance: pct(present, enrolled),
        recording: s.recordingUrl ? 'Yes' : 'No',
      };
    });
    const { rows, truncated } = cap(data);
    return {
      type: 'attendance',
      title: 'Live class attendance',
      columns: [
        { key: 'startsAt', label: 'Class time', type: 'date' },
        { key: 'course', label: 'Course' },
        { key: 'batch', label: 'Batch' },
        { key: 'title', label: 'Class' },
        { key: 'minutes', label: 'Minutes', type: 'number' },
        { key: 'enrolled', label: 'Students in batch', type: 'number' },
        { key: 'present', label: 'Attended', type: 'number' },
        { key: 'attendance', label: 'Attendance', type: 'percent' },
        { key: 'recording', label: 'Recording' },
      ],
      rows,
      summary: [
        { label: 'Classes held', value: data.length, type: 'number' },
        { label: 'Average attendance', value: avg(data.map((d) => d.attendance)), type: 'percent' },
        { label: 'Without recording', value: data.filter((d) => d.recording === 'No').length, type: 'number' },
      ],
      truncated,
    };
  }

  private async revenue(f: ReportFilters, courseIds: string[] | null, range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const payments = await prisma.payment.findMany({
      where: {
        ...(courseIds ? { courseId: { in: courseIds } } : {}),
        ...(range ? { createdAt: range } : {}),
        ...(f.status && ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'].includes(f.status) ? { status: f.status as any } : {}),
        ...(f.batchId ? { enrollments: { some: { batchId: f.batchId } } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: MAX_ROWS + 1,
      select: {
        createdAt: true,
        amount: true,
        status: true,
        provider: true,
        providerRef: true,
        student: { select: { name: true, studentId: true, email: true } },
        course: { select: { title: true } },
        invoice: { select: { invoiceNumber: true, taxableAmount: true, cgstAmount: true, sgstAmount: true, igstAmount: true } },
      },
    });
    const completed = payments.filter((p) => p.status === 'COMPLETED');
    const refunded = payments.filter((p) => p.status === 'REFUNDED');
    const gst = completed.reduce((n, p) => n + Number(p.invoice?.cgstAmount || 0) + Number(p.invoice?.sgstAmount || 0) + Number(p.invoice?.igstAmount || 0), 0);
    const { rows, truncated } = cap(payments);
    return {
      type: 'revenue',
      title: 'Revenue & payments',
      columns: [
        { key: 'createdAt', label: 'Date', type: 'date' },
        { key: 'invoice', label: 'Invoice' },
        { key: 'studentId', label: 'Student ID' },
        { key: 'name', label: 'Student' },
        { key: 'course', label: 'Course' },
        { key: 'status', label: 'Status' },
        { key: 'provider', label: 'Gateway' },
        { key: 'reference', label: 'Payment reference' },
        { key: 'taxable', label: 'Taxable value', type: 'money' },
        { key: 'gst', label: 'GST', type: 'money' },
        { key: 'amount', label: 'Total', type: 'money' },
      ],
      rows: rows.map((p) => ({
        createdAt: p.createdAt,
        invoice: p.invoice?.invoiceNumber || '',
        studentId: p.student.studentId,
        name: p.student.name,
        course: p.course.title,
        status: p.status,
        provider: p.provider,
        reference: p.providerRef || '',
        taxable: p.invoice ? Number(p.invoice.taxableAmount) : null,
        gst: p.invoice ? Number(p.invoice.cgstAmount) + Number(p.invoice.sgstAmount) + Number(p.invoice.igstAmount) : null,
        amount: p.amount,
      })),
      summary: [
        { label: 'Collected', value: completed.reduce((n, p) => n + p.amount, 0), type: 'money' },
        { label: 'GST in collected', value: Math.round(gst * 100) / 100, type: 'money' },
        { label: 'Payments', value: completed.length, type: 'number' },
        { label: 'Refunded', value: refunded.reduce((n, p) => n + p.amount, 0), type: 'money' },
      ],
      truncated,
    };
  }

  private async enquiries(f: ReportFilters, courseIds: string[] | null, range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const rows = await prisma.inquiry.findMany({
      where: {
        ...(courseIds ? { courseId: { in: courseIds } } : {}),
        ...(range ? { createdAt: range } : {}),
        ...(f.status && ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'].includes(f.status) ? { status: f.status as any } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: MAX_ROWS + 1,
      select: { createdAt: true, name: true, phone: true, email: true, source: true, campaign: true, utm: true, status: true, message: true, course: { select: { title: true } }, assignedTo: { select: { name: true } } },
    });
    const converted = rows.filter((r) => r.status === 'CONVERTED').length;
    const bySource = new Map<string, number>();
    for (const r of rows) bySource.set(r.source, (bySource.get(r.source) || 0) + 1);
    const top = [...bySource.entries()].sort((a, b) => b[1] - a[1])[0];
    const { rows: shown, truncated } = cap(rows);
    return {
      type: 'enquiries',
      title: 'Enquiries & leads',
      columns: [
        { key: 'createdAt', label: 'Received', type: 'date' },
        { key: 'name', label: 'Name' },
        { key: 'phone', label: 'Mobile' },
        { key: 'email', label: 'Email' },
        { key: 'course', label: 'Course' },
        { key: 'source', label: 'Source' },
        { key: 'campaign', label: 'Landing page' },
        { key: 'utmSource', label: 'Ad source' },
        { key: 'utmCampaign', label: 'Ad campaign' },
        { key: 'status', label: 'Status' },
        { key: 'owner', label: 'Handled by' },
        { key: 'message', label: 'Message' },
      ],
      rows: shown.map((r) => {
        const utm = (r.utm as Record<string, string> | null) || {};
        return {
          createdAt: r.createdAt,
          name: r.name,
          phone: r.phone,
          email: r.email,
          course: r.course?.title || '',
          source: r.source.replace(/_/g, ' ').toLowerCase(),
          campaign: r.campaign || '',
          utmSource: utm.utm_source || '',
          utmCampaign: utm.utm_campaign || '',
          status: r.status,
          owner: r.assignedTo?.name || '',
          message: r.message,
        };
      }),
      summary: [
        { label: 'Enquiries', value: rows.length, type: 'number' },
        { label: 'Converted', value: converted, type: 'number' },
        { label: 'Conversion rate', value: pct(converted, rows.length), type: 'percent' },
        { label: 'Top source', value: top ? `${top[0].replace(/_/g, ' ').toLowerCase()} (${top[1]})` : '–' },
      ],
      truncated,
    };
  }

  private async events(range?: Prisma.DateTimeFilter): Promise<ReportResult> {
    const events = await prisma.event.findMany({
      where: range ? { startsAt: range } : {},
      orderBy: { startsAt: 'desc' },
      take: MAX_ROWS + 1,
      select: { title: true, type: true, status: true, startsAt: true, capacity: true, fee: true, registrations: { select: { status: true } } },
    });
    const data = events.map((e) => {
      const c = (s: string) => e.registrations.filter((r) => r.status === s).length;
      const seats = c('REGISTERED') + c('ATTENDED');
      return {
        startsAt: e.startsAt,
        title: e.title,
        type: e.type,
        status: e.status,
        capacity: e.capacity,
        registered: seats,
        waitlisted: c('WAITLISTED'),
        attended: c('ATTENDED'),
        cancelled: c('CANCELLED'),
        showRate: pct(c('ATTENDED'), seats),
        fee: e.fee,
      };
    });
    const { rows, truncated } = cap(data);
    return {
      type: 'events',
      title: 'Events & registrations',
      columns: [
        { key: 'startsAt', label: 'Date', type: 'date' },
        { key: 'title', label: 'Event' },
        { key: 'type', label: 'Type' },
        { key: 'status', label: 'Status' },
        { key: 'capacity', label: 'Seats', type: 'number' },
        { key: 'registered', label: 'Registered', type: 'number' },
        { key: 'waitlisted', label: 'Waiting', type: 'number' },
        { key: 'attended', label: 'Attended', type: 'number' },
        { key: 'cancelled', label: 'Cancelled', type: 'number' },
        { key: 'showRate', label: 'Turn-up rate', type: 'percent' },
        { key: 'fee', label: 'Fee', type: 'money' },
      ],
      rows,
      summary: [
        { label: 'Events', value: data.length, type: 'number' },
        { label: 'Registrations', value: data.reduce((n, d) => n + d.registered, 0), type: 'number' },
        { label: 'Attended', value: data.reduce((n, d) => n + d.attended, 0), type: 'number' },
        { label: 'Average turn-up', value: avg(data.filter((d) => d.registered).map((d) => d.showRate)), type: 'percent' },
      ],
      truncated,
    };
  }
}

export const advancedReportService = new AdvancedReportService();
