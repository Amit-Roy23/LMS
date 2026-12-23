import { z } from 'zod';

/**
 * Home page content managed in Console → Home page: hero photo and video, section photos,
 * "Offer of the month" artwork, partner logos, testimonials, student creatives and headline
 * numbers. Shared by the API (validation) and the website (types and the default artwork).
 */
/** Our own files (/site/..., /api/v1/files/<id>, /media/...) or a secure web address. */
const IMAGE_RE = /^(\/(site|media|brand)\/[\w\-./]+\.(png|jpe?g|webp|svg)|\/api\/v1\/files\/[0-9a-f-]{36}|https:\/\/[^\s"'<>]+)$/i;
/** Site paths, page anchors or secure web addresses; never javascript: or data: links. */
const LINK_RE = /^(\/[\w\-./?=&%#]*|#[\w-]+|https:\/\/[^\s"'<>]+)$/i;

export function videoKind(url: string): 'youtube' | 'vimeo' | 'file' | null {
  if (/^(\/media\/[\w\-./]+|https:\/\/[^\s"'<>]+)\.(mp4|webm)(\?[^\s"'<>]*)?$/i.test(url)) return 'file';
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') return 'youtube';
  if (host === 'vimeo.com' || host === 'player.vimeo.com') return 'vimeo';
  return null;
}

const image = z.string().trim().max(400).regex(IMAGE_RE, 'Use an uploaded image or an https:// image address');
const optImage = z.union([image, z.literal('')]).default('');
const link = z.union([z.string().trim().max(400).regex(LINK_RE, 'Links must start with / or https://'), z.literal('')]).default('');
const video = z
  .union([
    z
      .string()
      .trim()
      .max(400)
      .refine((v) => videoKind(v) !== null, 'Use a YouTube or Vimeo link, or a direct .mp4 / .webm video address'),
    z.literal(''),
  ])
  .default('');
const text = (max: number) => z.string().trim().max(max).default('');
const id = z.string().trim().min(1).max(40);

/** Rupees, whole numbers. In a category row, 0 means "same as the standard price". */
const rupees = z.number().int('Use whole rupees').min(0).max(10_000_000);
const planPrice = z.object({ annual: rupees, twoYear: rupees }).strict();
export const PLAN_KEYS = ['learner', 'innovator', 'master'] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];
/** Standard subscription prices (client, video 6): the same for every category unless a category row changes them. */
export const DEFAULT_PLAN_PRICES = {
  learner: { annual: 4999, twoYear: 8999 },
  innovator: { annual: 6999, twoYear: 11999 },
  master: { annual: 11999, twoYear: 13999 },
  byCategory: [] as { category: string; learner: { annual: number; twoYear: number }; innovator: { annual: number; twoYear: number }; master: { annual: number; twoYear: number } }[],
};

export const homeContentSchema = z.object({
  hero: z
    .object({
      image,
      imageAlt: text(160),
      videoUrl: video,
      videoTitle: text(120),
      knowMoreLink: link,
    })
    .strict(),
  categories: z
    .object({
      /** Full section background with the model (desktop look from the design) */
      background: optImage,
      /** Model cut-out used on phones, where the wide background would be cropped */
      person: optImage,
    })
    .strict(),
  features: z
    .object({
      /** Wide crop for computers */
      image,
      /** Taller crop for phones and tablets */
      imageTall: optImage,
      imageAlt: text(160),
    })
    .strict(),
  instructors: z
    .object({
      background: optImage,
      person: optImage,
      videoUrl: video,
    })
    .strict(),
  offer: z
    .object({
      visible: z.boolean().default(true),
      desktopImage: optImage,
      mobileImage: optImage,
      alt: text(200),
      link,
      openInNewTab: z.boolean().default(false),
    })
    .strict(),
  partners: z
    .object({
      visible: z.boolean().default(false),
      /** e.g. "14+": shown as "Trusted by more than 14+ institutes" */
      countLabel: text(12),
      logos: z
        .array(z.object({ id, name: z.string().trim().min(1, 'Add the institute name').max(80), logo: image, link }).strict())
        .max(40)
        .default([]),
    })
    .strict(),
  stats: z
    .array(z.object({ value: z.string().trim().min(1).max(8), label: z.string().trim().min(1).max(40) }).strict())
    .max(6)
    .default([]),
  testimonials: z
    .array(
      z
        .object({
          id,
          name: z.string().trim().min(2, 'Add the learner name').max(80),
          photo: optImage,
          quote: z.string().trim().min(10, 'Add what the learner said').max(300),
          program: text(80),
          year: text(10),
          videoUrl: video,
          showOnHome: z.boolean().default(true),
        })
        .strict()
    )
    .max(60)
    .default([]),
  creatives: z
    .array(
      z
        .object({
          id,
          title: z.string().trim().min(1, 'Add a title').max(100),
          student: text(80),
          image,
          type: z.enum(['image', 'video', 'link']).default('image'),
          url: z.string().trim().max(400).default(''),
          showOnHome: z.boolean().default(true),
        })
        .strict()
        .superRefine((c, ctx) => {
          if (c.type === 'video' && !videoKind(c.url)) ctx.addIssue({ code: 'custom', path: ['url'], message: `"${c.title}": add a YouTube, Vimeo or .mp4 link` });
          if (c.type === 'link' && !(c.url && LINK_RE.test(c.url))) ctx.addIssue({ code: 'custom', path: ['url'], message: `"${c.title}": add a link starting with https://` });
        })
    )
    .max(200)
    .default([]),
  /** Subscription prices (Console → Home page → Plan prices). A plan covers one category, so a category row can set its own price. */
  plans: z
    .object({
      learner: planPrice,
      innovator: planPrice,
      master: planPrice,
      byCategory: z
        .array(z.object({ category: z.string().trim().min(1, 'Choose a category').max(80), learner: planPrice, innovator: planPrice, master: planPrice }).strict())
        .max(60)
        .default([]),
    })
    .strict()
    .superRefine((p, ctx) => {
      for (const k of PLAN_KEYS) {
        if (!p[k].annual || !p[k].twoYear) ctx.addIssue({ code: 'custom', path: [k], message: 'Set both standard prices (12 and 24 months)' });
      }
      const seen = new Set<string>();
      for (const row of p.byCategory) {
        const key = row.category.toLowerCase();
        if (seen.has(key)) ctx.addIssue({ code: 'custom', path: ['byCategory'], message: `"${row.category}" has two price rows; keep one` });
        seen.add(key);
      }
    })
    .default(DEFAULT_PLAN_PRICES),
});

/**
 * Price of a plan for a category: the category's own price when the team set one (non-zero),
 * otherwise the standard price.
 */
export function planPriceFor(plans: HomeContent['plans'] | undefined, plan: PlanKey, category?: string | null): { annual: number; twoYear: number } {
  const p = plans || DEFAULT_PLAN_PRICES;
  const std = p[plan] || DEFAULT_PLAN_PRICES[plan];
  const row = category ? p.byCategory?.find((r) => r.category.toLowerCase() === category.toLowerCase()) : undefined;
  return { annual: row?.[plan]?.annual || std.annual, twoYear: row?.[plan]?.twoYear || std.twoYear };
}

export type HomeContent = z.infer<typeof homeContentSchema>;

const sampleQuote =
  'The power of innovation and mentorship by industry leaders at ADSIGN shaped my successful creative journey.';

/** The client's artwork from the design (apps/web/public/site); used until the team saves its own. */
export const DEFAULT_HOME_CONTENT: HomeContent = {
  hero: {
    image: '/site/home/hero.webp',
    imageAlt: 'Two students learning together on a laptop',
    videoUrl: '/media/lessons/graphic-design-branding/1-1-elements-principles-of-design.mp4',
    videoTitle: 'Learn from anywhere, anytime',
    knowMoreLink: '/about',
  },
  categories: { background: '/site/home/categories-bg.webp', person: '/site/home/categories-person.webp' },
  features: { image: '/site/home/features-wide.webp', imageTall: '/site/home/features.webp', imageAlt: 'Students learning together in a computer lab' },
  instructors: { background: '/site/home/instructors-bg.webp', person: '/site/home/instructors-person.webp', videoUrl: '' },
  offer: {
    visible: true,
    desktopImage: '/site/offer/offer-desktop.webp',
    mobileImage: '/site/offer/offer-mobile.webp',
    alt: 'Transform Future Through Online Skill Building. MIIT: get 1 year online subscription free. Admissions open 2027.',
    link: '/contact?topic=Admissions%202027',
    openInNewTab: false,
  },
  partners: {
    visible: false,
    countLabel: '14+',
    logos: [{ id: 'miit', name: 'MIIT, Mastertech Institute of Information Technology', logo: '/site/offer/logo.webp', link: '' }],
  },
  stats: [],
  testimonials: [
    { id: 't1', name: 'Abhilipsa Panda', photo: '/site/learners/learner-1.webp', quote: sampleQuote, program: 'BTECH Computer Science', year: '2025', videoUrl: '', showOnHome: true },
    { id: 't2', name: 'Sougata Sinha', photo: '/site/learners/learner-2.webp', quote: sampleQuote, program: 'BTECH Computer Science', year: '2025', videoUrl: '', showOnHome: true },
    { id: 't3', name: 'Riya Sen', photo: '/site/learners/learner-3.webp', quote: sampleQuote, program: 'BTECH Computer Science', year: '2025', videoUrl: '', showOnHome: true },
  ],
  creatives: [
    { id: 'c1', title: 'Cyber ninja illustration', student: '', image: '/site/showcase/project-1.webp', type: 'image', url: '', showOnHome: true },
    { id: 'c2', title: 'Portrait retouch', student: '', image: '/site/showcase/project-2.webp', type: 'image', url: '', showOnHome: true },
    { id: 'c3', title: 'Neon portrait', student: '', image: '/site/showcase/project-3.webp', type: 'image', url: '', showOnHome: true },
    { id: 'c4', title: 'Butterfly concept art', student: '', image: '/site/showcase/project-5.webp', type: 'image', url: '', showOnHome: true },
    { id: 'c5', title: 'Golden hour landscape', student: '', image: '/site/showcase/project-4.webp', type: 'image', url: '', showOnHome: true },
  ],
  plans: DEFAULT_PLAN_PRICES,
};

