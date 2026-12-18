import type { Metadata } from 'next';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import type { PublicEvent } from '../../components/events/event-bits';
import { EventsTabs, type UpcomingSession } from '../../components/events/events-tabs';
import { fetchPublic } from '../../lib/api';
import { withSeo } from '../../lib/site-server';

export const revalidate = 30;

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/events', {
    title: 'Events, workshops & live sessions',
    description: 'Free and paid workshops, seminars, webinars and programmes from ADSIGN Skill Academy, plus upcoming live classes.',
    alternates: { canonical: '/events' },
  });
}

export default async function EventsPage() {
  const [events, sessions] = await Promise.all([
    fetchPublic<{ upcoming: PublicEvent[]; past: PublicEvent[] }>('/events', 30),
    fetchPublic<UpcomingSession[]>('/live-sessions/upcoming', 60),
  ]);
  const upcoming = events?.upcoming || [];
  const past = events?.past || [];

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <section className="relative overflow-hidden bg-[#1d232c] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_20%,rgba(0,100,174,0.55)_0%,transparent_60%),radial-gradient(50%_70%_at_10%_90%,rgba(220,41,12,0.25)_0%,transparent_60%)]" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <p className="text-sm font-semibold text-white/85">Programme schedule</p>
          <h1 className="mt-2 text-[32px] sm:text-[48px] leading-[1.05] font-extrabold text-white">Events, workshops &amp; live sessions</h1>
          <p className="mt-3 max-w-2xl text-white/80">Workshops, seminars and programmes open to everyone, plus the live classes running for our batches.</p>
        </div>
      </section>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <EventsTabs upcoming={upcoming} sessions={sessions || []} past={past} />
      </main>
      <Footer />
    </div>
  );
}
