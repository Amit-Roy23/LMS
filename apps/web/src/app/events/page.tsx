import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { EventCard, PublicEvent } from '../../components/events/event-bits';
import { fetchPublic } from '../../lib/api';
import { withSeo } from '../../lib/site-server';
import { CalendarX2, Radio } from 'lucide-react';

export const revalidate = 30;

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/events', {
    title: 'Events, workshops & live sessions',
    description: 'Free and paid workshops, seminars, webinars and programmes from ADSIGN Skill Academy, plus upcoming live classes.',
    alternates: { canonical: '/events' },
  });
}

interface UpcomingSession {
  id: string;
  title: string;
  startsAt: string;
  durationMinutes: number;
  batchName: string;
  course: { title: string; slug: string; category: string };
}

export default async function EventsPage() {
  const [events, sessions] = await Promise.all([
    fetchPublic<{ upcoming: PublicEvent[]; past: PublicEvent[] }>('/events', 30),
    fetchPublic<UpcomingSession[]>('/live-sessions/upcoming', 60),
  ]);
  const upcoming = events?.upcoming || [];
  const past = events?.past || [];
  const t = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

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

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        <section>
          <h2 className="text-[26px] sm:text-[32px] font-extrabold text-adblue">Upcoming <span className="text-adred">events</span></h2>
          {upcoming.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-grey3 p-10 text-center">
              <CalendarX2 className="w-10 h-10 text-slate-500 mx-auto" />
              <p className="mt-3 font-semibold">No events are scheduled right now.</p>
              <p className="text-sm text-slate-400">New workshops are announced here. <Link href="/contact" className="text-adblue font-semibold">Ask us</Link> about the next one.</p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">{upcoming.map((e) => <EventCard key={e.id} e={e} />)}</div>
          )}
        </section>

        <section id="live">
          <h2 className="text-[26px] sm:text-[32px] font-extrabold text-adblue">Upcoming <span className="text-adred">live classes</span></h2>
          <p className="text-sm text-slate-400">For students enrolled in a live batch. Enrol in the course to join.</p>
          {!sessions?.length ? (
            <p className="mt-4 text-sm text-slate-500">New live classes will be announced soon.</p>
          ) : (
            <ul className="mt-5 divide-y divide-grey3 rounded-lg border border-grey3">
              {sessions.map((s) => (
                <li key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-adred shrink-0 w-40"><Radio className="w-3.5 h-3.5" /> {t(s.startsAt)}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-ink">{s.title}</span>
                    <span className="block text-xs text-slate-500">{s.course.title} · {s.batchName}</span>
                  </span>
                  <Link href={`/courses/${s.course.slug}`} className="text-xs font-bold text-adblue hover:underline shrink-0">View course →</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {past.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-ink">Past events</h2>
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 opacity-80">{past.map((e) => <EventCard key={e.id} e={e} />)}</div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
