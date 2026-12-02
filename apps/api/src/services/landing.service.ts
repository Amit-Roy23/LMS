import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';

/** Links: https, a site path or an #anchor on the same page. Images: https or a site path. */
const link = z.string().trim().max(500).refine((v) => !v || /^(https:\/\/[^\s]+|\/[^\s]*|#[\w-]+)$/.test(v), 'Links must start with https://, / or #');
const image = z.string().trim().max(500).refine((v) => !v || /^(https:\/\/[^\s]+|\/[^\s]*)$/.test(v), 'Images must be an https:// address or a /path');
const text = (max: number) => z.string().trim().max(max).default('');
const id = z.string().trim().min(1).max(40);

/** The ready-made blocks a landing page is built from. */
export const blockSchema = z.discriminatedUnion('type', [
  z.object({ id, type: z.literal('hero'), eyebrow: text(80), heading: text(140), highlight: text(140), text: text(500), buttonText: text(40), buttonLink: link.default('#enquire'), image: image.default('') }),
  z.object({ id, type: z.literal('text'), heading: text(140), body: text(8000) }),
  z.object({ id, type: z.literal('features'), heading: text(140), items: z.array(z.object({ title: text(100), text: text(300) })).max(12).default([]) }),
  z.object({ id, type: z.literal('stats'), items: z.array(z.object({ value: text(20), label: text(60) })).max(6).default([]) }),
  z.object({ id, type: z.literal('courses'), heading: text(140), text: text(300), category: text(80), courseSlugs: z.array(z.string().max(120)).max(12).default([]), limit: z.coerce.number().int().min(1).max(12).default(3) }),
  z.object({ id, type: z.literal('testimonials'), heading: text(140) }),
  z.object({ id, type: z.literal('faq'), heading: text(140), items: z.array(z.object({ q: text(200), a: text(1000) })).max(20).default([]) }),
  z.object({ id, type: z.literal('form'), heading: text(140), text: text(300), courseSlug: text(120) }),
  z.object({ id, type: z.literal('cta'), heading: text(140), text: text(300), buttonText: text(40), buttonLink: link.default('#enquire') }),
  z.object({ id, type: z.literal('image'), src: image.default(''), alt: text(160), caption: text(200) }),
  z.object({ id, type: z.literal('video'), youtubeUrl: z.string().trim().max(300).default(''), caption: text(200) }),
  z.object({ id, type: z.literal('event'), eventSlug: text(120) }),
]);

export const BLOCK_TYPES = blockSchema.options.map((o) => o.shape.type.value);

export const landingInputSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  slug: z
    .string()
    .trim()
    .min(3, 'Link name must be at least 3 characters')
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Link name: lowercase letters, numbers and hyphens only'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
  blocks: z.array(blockSchema).max(30, 'Up to 30 blocks per page').default([]),
  seoTitle: z.string().trim().max(70).optional().nullable(),
  seoDescription: z.string().trim().max(200).optional().nullable(),
  ogImage: image.optional().nullable(),
});

/** 11-character YouTube video id from a watch, share or embed link (null if not YouTube). */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

/** Starter page so the team never begins from a blank screen. */
export function starterBlocks() {
  return [
    { id: 'b1', type: 'hero', eyebrow: 'Admissions open', heading: 'Learn a job-ready skill', highlight: 'in 12 weeks', text: 'Live classes, mentor-reviewed projects and a certificate employers can verify.', buttonText: 'Get a free call back', buttonLink: '#enquire', image: '' },
    { id: 'b2', type: 'features', heading: 'Why learn with ADSIGN', items: [
      { title: 'Expert mentors', text: 'Learn from working designers, developers and marketers.' },
      { title: 'Real projects', text: 'Build a portfolio with assignments reviewed by mentors.' },
      { title: 'Verified certificate', text: 'Every certificate has a QR code employers can check.' },
    ] },
    { id: 'b3', type: 'courses', heading: 'Popular courses', text: '', category: '', courseSlugs: [], limit: 3 },
    { id: 'b4', type: 'testimonials', heading: 'What our students say' },
    { id: 'b5', type: 'form', heading: 'Talk to an advisor', text: 'Leave your number and we will call or WhatsApp you within one working day.', courseSlug: '' },
  ];
}

export class LandingService {
  private parse(input: unknown) {
    const data = landingInputSchema.parse(input);
    const ids = new Set<string>();
    for (const b of data.blocks) {
      if (ids.has(b.id)) throw new BadRequestError('Two blocks have the same id; please reload the editor');
      ids.add(b.id);
      if (b.type === 'video' && b.youtubeUrl && !youtubeId(b.youtubeUrl)) throw new BadRequestError('Video block: paste a YouTube link (youtube.com/watch?v=… or youtu.be/…)');
    }
    return data;
  }

  private async leadCounts(slugs: string[]) {
    if (!slugs.length) return new Map<string, number>();
    const rows = await prisma.inquiry.groupBy({ by: ['campaign'], where: { campaign: { in: slugs } }, _count: { _all: true } });
    return new Map(rows.map((r) => [r.campaign as string, r._count._all]));
  }

  async list() {
    const pages = await prisma.landingPage.findMany({ orderBy: { updatedAt: 'desc' } });
    const leads = await this.leadCounts(pages.map((p) => p.slug));
    return pages.map((p) => ({ ...p, blocks: undefined, blockCount: Array.isArray(p.blocks) ? (p.blocks as unknown[]).length : 0, leads: leads.get(p.slug) || 0 }));
  }

  async get(id: string) {
    const page = await prisma.landingPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundError('Landing page not found');
    const leads = await this.leadCounts([page.slug]);
    return { ...page, leads: leads.get(page.slug) || 0 };
  }

  async create(input: { title?: unknown; slug?: unknown }, userId: string) {
    const data = this.parse({ title: input.title, slug: input.slug, status: 'DRAFT', blocks: starterBlocks() });
    if (await prisma.landingPage.findUnique({ where: { slug: data.slug } })) throw new BadRequestError('That link name is already used by another page');
    return prisma.landingPage.create({ data: { ...data, blocks: data.blocks as any, createdById: userId, updatedById: userId } });
  }

  async update(id: string, input: unknown, userId: string) {
    const before = await prisma.landingPage.findUnique({ where: { id } });
    if (!before) throw new NotFoundError('Landing page not found');
    const data = this.parse(input);
    if (data.slug !== before.slug && (await prisma.landingPage.findUnique({ where: { slug: data.slug } }))) {
      throw new BadRequestError('That link name is already used by another page');
    }
    const after = await prisma.landingPage.update({ where: { id }, data: { ...data, blocks: data.blocks as any, updatedById: userId } });
    return { before, after };
  }

  async duplicate(id: string, userId: string) {
    const src = await prisma.landingPage.findUnique({ where: { id } });
    if (!src) throw new NotFoundError('Landing page not found');
    let slug = `${src.slug}-copy`.slice(0, 80);
    for (let n = 2; await prisma.landingPage.findUnique({ where: { slug } }); n++) slug = `${src.slug}-copy-${n}`.slice(0, 80);
    return prisma.landingPage.create({
      data: { slug, title: `${src.title} (copy)`.slice(0, 140), status: 'DRAFT', blocks: src.blocks as any, seoTitle: src.seoTitle, seoDescription: src.seoDescription, ogImage: src.ogImage, createdById: userId, updatedById: userId },
    });
  }

  async remove(id: string) {
    const page = await prisma.landingPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundError('Landing page not found');
    await prisma.landingPage.delete({ where: { id } });
    return page;
  }

  /** Published page for the website; counts the visit. */
  async getPublic(slug: string, countView: boolean) {
    const page = await prisma.landingPage.findFirst({ where: { slug, status: 'PUBLISHED' } });
    if (!page) throw new NotFoundError('Page not found');
    if (countView) await prisma.landingPage.update({ where: { id: page.id }, data: { views: { increment: 1 } } }).catch(() => undefined);
    return { slug: page.slug, title: page.title, blocks: page.blocks, seoTitle: page.seoTitle, seoDescription: page.seoDescription, ogImage: page.ogImage, updatedAt: page.updatedAt };
  }
}

export const landingService = new LandingService();
