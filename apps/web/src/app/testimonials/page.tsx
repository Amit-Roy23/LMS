import type { Metadata } from 'next';
import Link from 'next/link';
import { DEFAULT_HOME_CONTENT, type HomeContent } from '@academy/shared';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { TestimonialsGrid } from '../../components/marketing/galleries';
import { fetchPublic } from '../../lib/api';
import { withSeo } from '../../lib/site-server';

export const revalidate = 30;

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/testimonials', {
    title: 'Learner stories',
    description: 'What ADSIGN Skill Academy learners say about their courses, mentors and careers.',
    alternates: { canonical: '/testimonials' },
  });
}

export default async function TestimonialsPage() {
  const content = (await fetchPublic<HomeContent>('/home-content', 30)) || DEFAULT_HOME_CONTENT;
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <section className="relative overflow-hidden bg-[#1d232c] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_20%,rgba(0,100,174,0.55)_0%,transparent_60%),radial-gradient(50%_70%_at_10%_90%,rgba(220,41,12,0.25)_0%,transparent_60%)]" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <nav aria-label="Breadcrumb" className="text-[13px] text-white/75">
            <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <span className="text-white font-semibold">Learner stories</span>
          </nav>
          <h1 className="mt-2 text-[32px] sm:text-[48px] leading-[1.05] font-extrabold text-white">Learners Experience</h1>
          <p className="mt-3 max-w-2xl text-white/85">Stories from learners who built their skills and careers with ADSIGN.</p>
        </div>
      </section>
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        {content.testimonials.length === 0 ? (
          <p className="text-center text-ink/70 py-10">Learner stories will be published here soon.</p>
        ) : (
          <TestimonialsGrid items={content.testimonials} />
        )}
      </main>
      <Footer />
    </div>
  );
}
