import type { Metadata } from 'next';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { PageHero, PagePanel } from '../../components/marketing/page-shell';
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
      <PageHero
        eyebrow="Programme schedule"
        title="Events, workshops & live sessions"
        text="Workshops, seminars and programmes open to everyone, plus the live classes running for our batches."
      />
      <PagePanel>
        <EventsTabs upcoming={upcoming} sessions={sessions || []} past={past} />
      </PagePanel>
      <Footer />
    </div>
  );
}
