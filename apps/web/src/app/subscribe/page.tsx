import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { PageHero } from '../../components/marketing/page-shell';
import { ConnectBand } from '../../components/common/connect-band';
import { SubscribePlanner } from '../../components/marketing/subscribe-planner';
import { withSeo } from '../../lib/site-server';

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/subscribe', {
    title: 'Choose your learning plan',
    description: 'Learner, Innovator and Master subscriptions: choose a category, see every course included and the price for 12 or 24 months.',
    alternates: { canonical: '/subscribe' },
  });
}

export default function SubscribePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <PageHero
        eyebrow="Subscription"
        title="Choose Your Learning Plan"
        text="Technology, design and marketing programs with video lessons, projects, mentor reviews and verifiable certificates."
      />
      <Suspense fallback={<div className="h-96" />}>
        <SubscribePlanner />
      </Suspense>
      <ConnectBand message="Hello ADSIGN, I have a question about the subscription plans." />
      <Footer />
    </div>
  );
}
