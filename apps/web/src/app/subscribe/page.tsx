import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { ConnectBand } from '../../components/common/connect-band';
import { SubscribePlanner } from '../../components/marketing/subscribe-planner';
import { withSeo } from '../../lib/site-server';
import Link from 'next/link';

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
      <section className="relative overflow-hidden bg-[#1d232c] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_20%,rgba(0,100,174,0.55)_0%,transparent_60%),radial-gradient(50%_70%_at_10%_90%,rgba(220,41,12,0.25)_0%,transparent_60%)]" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-36 lg:pb-28">
          <nav aria-label="Breadcrumb" className="text-[13px] text-white/75">
            <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <Link href="/courses" className="hover:text-white">Courses</Link>{' '}
            <span aria-hidden>›</span> <span className="text-white font-semibold">Subscription</span>
          </nav>
          <h1 className="mt-2 text-[32px] sm:text-[48px] leading-[1.05] font-extrabold text-white">Choose Your Learning Plan</h1>
          <p className="mt-3 max-w-xl text-white/85">Technology, design and marketing programs with video lessons, projects, mentor reviews and verifiable certificates.</p>
        </div>
      </section>
      <Suspense fallback={<div className="h-96" />}>
        <SubscribePlanner />
      </Suspense>
      <ConnectBand message="Hello ADSIGN, I have a question about the subscription plans." />
      <Footer />
    </div>
  );
}
