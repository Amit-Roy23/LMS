import type { Metadata } from 'next';
import { DEFAULT_HOME_CONTENT, type HomeContent } from '@academy/shared';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { PageHero, PagePanel } from '../../components/marketing/page-shell';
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
      <PageHero
        eyebrow="Learner stories"
        title="Learners Experience"
        text="Stories from learners who built their skills and careers with ADSIGN."
      />
      <PagePanel>
        {content.testimonials.length === 0 ? (
          <p className="text-center text-ink/70 py-10">Learner stories will be published here soon.</p>
        ) : (
          <TestimonialsGrid items={content.testimonials} />
        )}
      </PagePanel>
      <Footer />
    </div>
  );
}
