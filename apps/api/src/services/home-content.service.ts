import { prisma } from '../lib/prisma.js';
import { BadRequestError } from '../lib/errors.js';
import { fileService } from './file.service.js';
import { homeContentSchema, DEFAULT_HOME_CONTENT, HomeContent } from '@academy/shared';

export { videoKind } from '@academy/shared';

/**
 * Home page content the marketing team changes from the console (Console → Home page):
 * hero photo and video, section photos, "Offer of the month" artwork, partner logos,
 * testimonials, student creatives and the headline numbers. Stored as one JSON setting;
 * anything not saved yet falls back to the client's original artwork in apps/web/public/site.
 */

const KEY = 'home.content';

export class HomeContentService {
  async get(): Promise<HomeContent> {
    const row = await prisma.setting.findUnique({ where: { key: KEY } });
    if (!row) return DEFAULT_HOME_CONTENT;
    try {
      const saved = JSON.parse(row.value);
      // Sections saved earlier keep working when new fields are added later
      const merged: any = { ...DEFAULT_HOME_CONTENT };
      for (const k of Object.keys(DEFAULT_HOME_CONTENT) as (keyof HomeContent)[]) {
        const d = DEFAULT_HOME_CONTENT[k];
        if (saved[k] === undefined) continue;
        merged[k] = Array.isArray(d) ? saved[k] : { ...(d as object), ...saved[k] };
      }
      return homeContentSchema.parse(merged);
    } catch {
      return DEFAULT_HOME_CONTENT;
    }
  }

  async save(input: unknown) {
    const parsed = homeContentSchema.safeParse(input);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new BadRequestError(`${issue.path.join(' › ') || 'Home page'}: ${issue.message}`);
    }
    const data = parsed.data;
    const ids = (arr: { id: string }[]) => new Set(arr.map((x) => x.id)).size === arr.length;
    if (!ids(data.testimonials) || !ids(data.creatives) || !ids(data.partners.logos)) throw new BadRequestError('Duplicate item ids; reload the page and try again');
    const before = await this.get();
    await prisma.setting.upsert({
      where: { key: KEY },
      create: { key: KEY, value: JSON.stringify(data), category: 'WEBSITE', description: 'Home page content (Console → Home page)' },
      update: { value: JSON.stringify(data) },
    });
    return { before, after: data };
  }

  async reset() {
    const before = await this.get();
    await prisma.setting.deleteMany({ where: { key: KEY } });
    return { before, after: DEFAULT_HOME_CONTENT };
  }

  /** Uploads a public website image (photo, artwork or logo) and returns its address. */
  async uploadImage(file: { buffer: Buffer; originalname: string; mimetype: string }, userId: string) {
    if (!file?.buffer?.length) throw new BadRequestError('Choose an image to upload');
    const stored = await fileService.save({ purpose: 'SITE_IMAGE', buffer: file.buffer, filename: file.originalname, mimetype: file.mimetype, uploadedById: userId });
    return { url: fileService.publicUrl(stored.id) };
  }
}

export const homeContentService = new HomeContentService();
