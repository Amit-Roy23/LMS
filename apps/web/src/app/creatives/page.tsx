import type { Metadata } from 'next';
import { DEFAULT_HOME_CONTENT, type HomeContent } from '@academy/shared';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { PageHero, PagePanel } from '../../components/marketing/page-shell';
import { CreativesGallery } from '../../components/marketing/galleries';
import { fetchPublic } from '../../lib/api';
import { withSeo } from '../../lib/site-server';
import { ImageOff } from 'lucide-react';

export const revalidate = 30;

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/creatives', {
    title: 'Student creatives',
    description: 'Illustrations, photography, video and design projects created by ADSIGN Skill Academy students.',
    alternates: { canonical: '/creatives' },
  });
}

export default async function CreativesPage() {
  const content = (await fetchPublic<HomeContent>('/home-content', 30)) || DEFAULT_HOME_CONTENT;
  const items = content.creatives;
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <PageHero
        eyebrow="All creatives"
        title="Student Project Showcase"
        text="Work our students create during their courses: illustrations, photography, video and design."
      />
      <PagePanel>
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-grey3 p-10 text-center">
            <ImageOff className="w-10 h-10 text-ink/50 mx-auto" />
            <p className="mt-3 font-semibold">Student creatives will be published here soon.</p>
          </div>
        ) : (
          <CreativesGallery items={items} />
        )}
      </PagePanel>
      <Footer />
    </div>
  );
}
