import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { config } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { BadRequestError, NotFoundError, ConflictError } from '../lib/errors.js';
import { normalizePhone } from '../lib/phone.js';
import { notificationService } from './notification/notification.service.js';
import { NotificationChannel } from '@academy/shared';

const SAFE_LINK = /^(https:\/\/[^\s]+|\/[^\s]*)$/;

export const eventInputSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
    slug: z
      .string()
      .trim()
      .max(100)
      .regex(/^[a-z0-9-]*$/, 'Link name: lowercase letters, numbers and hyphens only')
      .optional()
      .default(''),
    type: z.enum(['WORKSHOP', 'SEMINAR', 'WEBINAR', 'PROGRAMME', 'BOOTCAMP']).default('WORKSHOP'),
    summary: z.string().trim().min(10, 'Add a short summary (at least 10 characters)').max(300),
    description: z.string().max(20000).optional().default(''),
    coverImage: z.string().trim().max(500).refine((v) => !v || SAFE_LINK.test(v), 'Cover image must be an https:// address or a /path').optional().nullable(),
    mode: z.enum(['ONLINE', 'OFFLINE', 'HYBRID']).default('ONLINE'),
    venue: z.string().trim().max(300).optional().nullable(),
    joinUrl: z.string().trim().max(500).refine((v) => !v || /^https:\/\//.test(v), 'Join link must start with https://').optional().nullable(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    capacity: z.coerce.number().int().min(1).max(100000).optional().nullable(),
    fee: z.coerce.number().min(0).max(1000000).default(0),
    registrationDeadline: z.coerce.date().optional().nullable(),
    status: z.enum(['DRAFT', 'PUBLISHED', 'CANCELLED']).default('DRAFT'),
    courseId: z.string().uuid().optional().nullable(),
    speakerName: z.string().trim().max(120).optional().nullable(),
    speakerTitle: z.string().trim().max(160).optional().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.endsAt <= v.startsAt) ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'The end time must be after the start time' });
    if (v.registrationDeadline && v.registrationDeadline > v.endsAt)
      ctx.addIssue({ code: 'custom', path: ['registrationDeadline'], message: 'Registration must close before the event ends' });
    if (v.mode !== 'ONLINE' && !v.venue?.trim()) ctx.addIssue({ code: 'custom', path: ['venue'], message: 'Add the venue for an in-person event' });
  });

export const registrationInputSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(160),
  phone: z.string().trim().min(8, 'Please enter your mobile number').max(20),
  city: z.string().trim().max(80).optional().nullable(),
  message: z.string().trim().max(500).optional().nullable(),
  /** Honeypot: hidden from people, filled by bots */
  website: z.string().optional(),
});

const slugify = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) || 'event';

const ACTIVE: Prisma.EnumEventRegistrationStatusFilter = { in: ['REGISTERED', 'ATTENDED'] };

const TYPE_LABEL: Record<string, string> = { WORKSHOP: 'Workshop', SEMINAR: 'Seminar', WEBINAR: 'Webinar', PROGRAMME: 'Programme', BOOTCAMP: 'Bootcamp' };

const when = (start: Date, end: Date) => {
  const day = start.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const t = (d: Date) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  return `${day}, ${t(start)} – ${t(end)} IST`;
};

type EventRow = Prisma.EventGetPayload<{}>;

export class EventService {
  private async uniqueSlug(base: string, exceptId?: string) {
    let slug = slugify(base);
    for (let n = 2; ; n++) {
      const hit = await prisma.event.findUnique({ where: { slug }, select: { id: true } });
      if (!hit || hit.id === exceptId) return slug;
      slug = `${slugify(base).slice(0, 74)}-${n}`;
    }
  }

  private async counts(eventIds: string[]) {
    if (!eventIds.length) return new Map<string, { registered: number; waitlisted: number; attended: number }>();
    const rows = await prisma.eventRegistration.groupBy({ by: ['eventId', 'status'], where: { eventId: { in: eventIds } }, _count: { _all: true } });
    const map = new Map<string, { registered: number; waitlisted: number; attended: number }>();
    for (const id of eventIds) map.set(id, { registered: 0, waitlisted: 0, attended: 0 });
    for (const r of rows) {
      const m = map.get(r.eventId)!;
      if (r.status === 'REGISTERED') m.registered += r._count._all;
      if (r.status === 'ATTENDED') {
        m.attended += r._count._all;
        m.registered += r._count._all;
      }
      if (r.status === 'WAITLISTED') m.waitlisted += r._count._all;
    }
    return map;
  }

  /** Public shape: never includes the join link. */
  private publicShape(e: EventRow & { course?: { title: string; slug: string } | null }, taken: number) {
    const now = new Date();
    const closed = e.status !== 'PUBLISHED' || e.endsAt < now || (e.registrationDeadline ? e.registrationDeadline < now : e.startsAt < now);
    return {
      id: e.id,
      slug: e.slug,
      title: e.title,
      type: e.type,
      typeLabel: TYPE_LABEL[e.type],
      summary: e.summary,
      description: e.description,
      coverImage: e.coverImage,
      mode: e.mode,
      venue: e.mode === 'ONLINE' ? null : e.venue,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      fee: e.fee,
      capacity: e.capacity,
      seatsLeft: e.capacity == null ? null : Math.max(0, e.capacity - taken),
      registrationDeadline: e.registrationDeadline,
      status: e.status,
      registrationOpen: !closed,
      speakerName: e.speakerName,
      speakerTitle: e.speakerTitle,
      course: e.course ? { title: e.course.title, slug: e.course.slug } : null,
    };
  }

  async listPublic() {
    const now = new Date();
    const [upcoming, past] = await Promise.all([
      prisma.event.findMany({ where: { status: { in: ['PUBLISHED', 'CANCELLED'] }, endsAt: { gte: now } }, orderBy: { startsAt: 'asc' }, take: 50, include: { course: { select: { title: true, slug: true } } } }),
      prisma.event.findMany({ where: { status: 'PUBLISHED', endsAt: { lt: now } }, orderBy: { startsAt: 'desc' }, take: 12, include: { course: { select: { title: true, slug: true } } } }),
    ]);
    const counts = await this.counts([...upcoming, ...past].map((e) => e.id));
    return {
      upcoming: upcoming.map((e) => this.publicShape(e, counts.get(e.id)!.registered)),
      past: past.map((e) => this.publicShape(e, counts.get(e.id)!.registered)),
    };
  }

  async getPublic(slug: string) {
    const e = await prisma.event.findUnique({ where: { slug }, include: { course: { select: { title: true, slug: true } } } });
    if (!e || e.status === 'DRAFT') throw new NotFoundError('Event not found');
    const counts = await this.counts([e.id]);
    return this.publicShape(e, counts.get(e.id)!.registered);
  }

  async listAdmin() {
    const events = await prisma.event.findMany({ orderBy: { startsAt: 'desc' }, include: { course: { select: { title: true } } } });
    const counts = await this.counts(events.map((e) => e.id));
    return events.map((e) => ({ ...e, counts: counts.get(e.id) }));
  }

  async getAdmin(id: string) {
    const e = await prisma.event.findUnique({ where: { id }, include: { course: { select: { id: true, title: true } } } });
    if (!e) throw new NotFoundError('Event not found');
    const counts = await this.counts([e.id]);
    return { ...e, counts: counts.get(e.id) };
  }

  async create(input: unknown, userId: string) {
    const data = eventInputSchema.parse(input);
    const slug = await this.uniqueSlug(data.slug || data.title);
    return prisma.event.create({ data: { ...data, slug, createdById: userId } });
  }

  async update(id: string, input: unknown) {
    const before = await prisma.event.findUnique({ where: { id } });
    if (!before) throw new NotFoundError('Event not found');
    const data = eventInputSchema.parse(input);
    const slug = data.slug && data.slug !== before.slug ? await this.uniqueSlug(data.slug, id) : before.slug;
    const after = await prisma.event.update({ where: { id }, data: { ...data, slug } });
    // Seats added: move people off the waiting list. Cancelled: tell everyone.
    if (after.status === 'PUBLISHED') await this.promoteWaitlist(id);
    if (before.status !== 'CANCELLED' && after.status === 'CANCELLED') await this.notifyCancelled(after);
    return { before, after };
  }

  async remove(id: string) {
    const e = await prisma.event.findUnique({ where: { id }, include: { _count: { select: { registrations: true } } } });
    if (!e) throw new NotFoundError('Event not found');
    if (e._count.registrations > 0) throw new ConflictError('This event has registrations. Cancel it instead, so registered people are told.');
    await prisma.event.delete({ where: { id } });
    return e;
  }

  /**
   * Registers someone for a published event. Seats are counted inside a transaction holding a
   * per-event lock, so two people cannot take the last seat at the same moment. A full event
   * puts people on the waiting list. Registering twice returns the existing registration.
   */
  async register(slug: string, input: unknown, userId?: string | null) {
    const data = registrationInputSchema.parse(input);
    if (data.website) throw new BadRequestError('Registration could not be completed');
    const phone = normalizePhone(data.phone);
    if (!phone) throw new BadRequestError('Please enter a valid 10-digit mobile number');

    const event = await prisma.event.findUnique({ where: { slug } });
    if (!event || event.status === 'DRAFT') throw new NotFoundError('Event not found');
    if (event.status === 'CANCELLED') throw new BadRequestError('This event has been cancelled');
    const now = new Date();
    const deadline = event.registrationDeadline || event.startsAt;
    if (deadline < now || event.endsAt < now) throw new BadRequestError('Registration for this event has closed');

    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${event.id}))`;
      const existing = await tx.eventRegistration.findFirst({ where: { eventId: event.id, OR: [{ email: data.email }, { phone }] } });
      if (existing && existing.status !== 'CANCELLED') return { registration: existing, duplicate: true };
      const taken = await tx.eventRegistration.count({ where: { eventId: event.id, status: ACTIVE } });
      const status = event.capacity != null && taken >= event.capacity ? 'WAITLISTED' : 'REGISTERED';
      const fields = { name: data.name, email: data.email, phone, city: data.city || null, message: data.message || null, userId: userId || null, status } as const;
      const registration = existing
        ? await tx.eventRegistration.update({ where: { id: existing.id }, data: fields })
        : await tx.eventRegistration.create({ data: { eventId: event.id, ...fields } });
      return { registration, duplicate: false };
    });

    if (!result.duplicate) this.sendRegistrationEmail(event, result.registration).catch((err) => logger.error({ err }, 'Event email failed'));
    return {
      status: result.registration.status,
      duplicate: result.duplicate,
      message: result.duplicate
        ? `You are already ${result.registration.status === 'WAITLISTED' ? 'on the waiting list' : 'registered'} for this event.`
        : result.registration.status === 'WAITLISTED'
          ? 'The event is full, so you are on the waiting list. We will email you if a seat opens.'
          : 'You are registered! Details are on their way to your email.',
    };
  }

  async listRegistrations(eventId: string, status?: string) {
    return prisma.eventRegistration.findMany({
      where: { eventId, ...(status ? { status: status as any } : {}) },
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async setRegistrationStatus(eventId: string, registrationId: string, status: string) {
    if (!['REGISTERED', 'WAITLISTED', 'CANCELLED', 'ATTENDED'].includes(status)) throw new BadRequestError('Unknown status');
    const reg = await prisma.eventRegistration.findFirst({ where: { id: registrationId, eventId } });
    if (!reg) throw new NotFoundError('Registration not found');
    const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    if (status === 'REGISTERED' && reg.status !== 'REGISTERED' && reg.status !== 'ATTENDED' && event.capacity != null) {
      const taken = await prisma.eventRegistration.count({ where: { eventId, status: ACTIVE } });
      if (taken >= event.capacity) throw new BadRequestError('The event is full. Raise the number of seats first.');
    }
    const updated = await prisma.eventRegistration.update({ where: { id: registrationId }, data: { status: status as any } });
    if (status === 'CANCELLED' && (reg.status === 'REGISTERED' || reg.status === 'ATTENDED')) await this.promoteWaitlist(eventId);
    if (status === 'REGISTERED' && reg.status === 'WAITLISTED') this.sendSeatConfirmed(event, updated).catch(() => undefined);
    return { before: reg, after: updated };
  }

  /** Fills free seats from the waiting list, oldest first, and emails each person. */
  async promoteWaitlist(eventId: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || event.status !== 'PUBLISHED' || event.endsAt < new Date()) return [];
    const promoted = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${eventId}))`;
      const taken = await tx.eventRegistration.count({ where: { eventId, status: ACTIVE } });
      const free = event.capacity == null ? Number.MAX_SAFE_INTEGER : event.capacity - taken;
      if (free <= 0) return [];
      const next = await tx.eventRegistration.findMany({ where: { eventId, status: 'WAITLISTED' }, orderBy: { createdAt: 'asc' }, take: Math.min(free, 500) });
      if (next.length) await tx.eventRegistration.updateMany({ where: { id: { in: next.map((n) => n.id) } }, data: { status: 'REGISTERED' } });
      return next;
    });
    for (const r of promoted) this.sendSeatConfirmed(event, r).catch(() => undefined);
    return promoted;
  }

  private access(event: EventRow) {
    if (event.mode === 'OFFLINE') return `Venue: ${event.venue}`;
    const link = event.joinUrl ? `Join link: ${event.joinUrl}` : 'The join link will be emailed before the event.';
    return event.mode === 'HYBRID' ? `Venue: ${event.venue}. Online: ${link}` : link;
  }

  private vars(event: EventRow, reg: { name: string }) {
    return {
      name: reg.name,
      eventTitle: event.title,
      eventType: TYPE_LABEL[event.type],
      when: when(event.startsAt, event.endsAt),
      access: this.access(event),
      eventUrl: `${config.clientUrl}/events/${event.slug}`,
    };
  }

  private async sendRegistrationEmail(event: EventRow, reg: { id: string; name: string; email: string; status: string }) {
    await notificationService.enqueueNotification({
      to: reg.email,
      channel: NotificationChannel.EMAIL,
      templateKey: reg.status === 'WAITLISTED' ? 'event_waitlisted' : 'event_registered',
      variables: this.vars(event, reg),
      idempotencyKey: `event_reg_${reg.id}_${reg.status}`,
    });
  }

  private async sendSeatConfirmed(event: EventRow, reg: { id: string; name: string; email: string }) {
    await notificationService.enqueueNotification({
      to: reg.email,
      channel: NotificationChannel.EMAIL,
      templateKey: 'event_registered',
      variables: this.vars(event, reg),
      idempotencyKey: `event_reg_${reg.id}_PROMOTED`,
    });
  }

  private async notifyCancelled(event: EventRow) {
    const regs = await prisma.eventRegistration.findMany({ where: { eventId: event.id, status: { in: ['REGISTERED', 'WAITLISTED'] } } });
    for (const r of regs) {
      await notificationService
        .enqueueNotification({ to: r.email, channel: NotificationChannel.EMAIL, templateKey: 'event_cancelled', variables: this.vars(event, r), idempotencyKey: `event_cancel_${event.id}_${r.id}` })
        .catch(() => undefined);
    }
  }
}

export const eventService = new EventService();
