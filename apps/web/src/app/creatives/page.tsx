import type { Metadata } from 'next';
import Link from 'next/link';
import { DEFAULT_HOME_CONTENT, type HomeContent } from '@academy/shared';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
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
      <section className="relative overflow-hidden bg-[#1d232c] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_20%,rgba(0,100,174,0.55)_0%,transparent_60%),radial-gradient(50%_70%_at_10%_90%,rgba(220,41,12,0.25)_0%,transparent_60%)]" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <nav aria-label="Breadcrumb" className="text-[13px] text-white/75">
            <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <span className="text-white font-semibold">All creatives</span>
          </nav>
          <h1 className="mt-2 text-[32px] sm:text-[48px] leading-[1.05] font-extrabold text-white">Student Project Showcase</h1>
          <p className="mt-3 max-w-2xl text-white/85">Work our students create during their courses: illustrations, photography, video and design.</p>
        </div>
      </section>
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-grey3 p-10 text-center">
            <ImageOff className="w-10 h-10 text-ink/50 mx-auto" />
            <p className="mt-3 font-semibold">Student creatives will be published here soon.</p>
          </div>
        ) : (
          <CreativesGallery items={items} />
        )}
      </main>
      <Footer />
    </div>
  );
}
