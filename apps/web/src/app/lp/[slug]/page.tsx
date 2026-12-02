import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchPublic } from '../../../lib/api';
import { BrandLogo } from '../../../components/common/brand-logo';
import { LandingBlocks, Block } from '../../../components/landing/blocks';
import { ViewBeacon } from './view-beacon';

export const revalidate = 30;

interface LandingData {
  slug: string;
  title: string;
  blocks: Block[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  ogImage?: string | null;
}

type Props = { params: Promise<{ slug: string }> };

const getPage = (slug: string) => fetchPublic<LandingData>(`/landing-pages/${encodeURIComponent(slug)}`, 30);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug);
  if (!page) return { title: 'Page not found' };
  const title = page.seoTitle || page.title;
  return {
    title: { absolute: title },
    description: page.seoDescription || undefined,
    alternates: { canonical: `/lp/${page.slug}` },
    openGraph: { title, description: page.seoDescription || undefined, url: `/lp/${page.slug}`, ...(page.ogImage ? { images: [{ url: page.ogImage, width: 1200, height: 630 }] } : {}) },
  };
}

/** Marketing landing page built in Console → Landing Pages. Minimal header so visitors focus on the offer. */
export default async function LandingPage({ params }: Props) {
  const page = await getPage((await params).slug);
  if (!page) notFound();
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <ViewBeacon slug={page.slug} />
      <header className="sticky top-0 z-40 bg-white border-b border-grey3/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" aria-label="ADSIGN Skill Academy home"><BrandLogo caption="Skill & Art Academy" /></Link>
          <a href="#enquire" className="inline-flex items-center h-10 px-4 sm:px-5 rounded-md bg-adred text-white text-sm font-button font-bold hover:brightness-110">Talk to an advisor</a>
        </div>
      </header>
      <main className="flex-1">
        <LandingBlocks blocks={Array.isArray(page.blocks) ? page.blocks : []} campaign={page.slug} />
      </main>
      <footer className="border-t border-grey3 bg-grey1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} ADSIGN Skill Academy</p>
          <p className="flex gap-4">
            <Link href="/courses" className="hover:text-adblue">All courses</Link>
            <Link href="/terms" className="hover:text-adblue">Terms</Link>
            <Link href="/privacy" className="hover:text-adblue">Privacy</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
