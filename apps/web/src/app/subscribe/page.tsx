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
      <section className="relative overflow-hidden bg-[#2b2b2b] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/site/courses/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/10" aria-hidden />
        <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 2xl:pt-16 pb-36 lg:pb-28 2xl:pb-[180px]">
          <nav aria-label="Breadcrumb" className="text-[13px] 2xl:text-[15px] text-white/80">
            <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <Link href="/courses" className="hover:text-white">Courses</Link>{' '}
            <span aria-hidden>›</span> <span className="text-white font-semibold">Subscription</span>
          </nav>
          <h1 className="mt-2 2xl:mt-4 font-display text-[32px] sm:text-[48px] 2xl:text-[56px] leading-[1.05] font-extrabold text-white">Choose Your Learning Plan</h1>
          <p className="mt-3 max-w-xl 2xl:max-w-[640px] 2xl:text-[18px] text-white/90">Technology, design and marketing programs with video lessons, projects, mentor reviews and verifiable certificates.</p>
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
