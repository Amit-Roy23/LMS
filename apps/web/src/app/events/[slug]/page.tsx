import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Navbar } from '../../../components/common/navbar';
import { Footer } from '../../../components/common/footer';
import { EventFacts, PublicEvent, SeatBadge } from '../../../components/events/event-bits';
import { EventRegisterForm } from '../../../components/events/register-form';
import { Markdown, PROSE } from '../../../components/legal/markdown';
import { fetchPublic } from '../../../lib/api';
import { SITE_URL } from '../../../lib/site';
import { AlertTriangle, GraduationCap } from 'lucide-react';

export const revalidate = 30;

type Props = { params: Promise<{ slug: string }> };

const getEvent = (slug: string) => fetchPublic<PublicEvent>(`/events/${encodeURIComponent(slug)}`, 30);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  if (!e) return { title: 'Event' };
  return {
    title: `${e.title} (${e.typeLabel})`,
    description: e.summary,
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: { title: e.title, description: e.summary, url: `/events/${e.slug}`, ...(e.coverImage ? { images: [{ url: e.coverImage }] } : {}) },
  };
}

export default async function EventPage({ params }: Props) {
  const e = await getEvent((await params).slug);
  if (!e) notFound();
  const full = e.seatsLeft === 0;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    description: e.summary,
    startDate: e.startsAt,
    endDate: e.endsAt,
    eventStatus: e.status === 'CANCELLED' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode:
      e.mode === 'ONLINE' ? 'https://schema.org/OnlineEventAttendanceMode' : e.mode === 'HYBRID' ? 'https://schema.org/MixedEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
    location: e.mode === 'ONLINE' ? { '@type': 'VirtualLocation', url: `${SITE_URL}/events/${e.slug}` } : { '@type': 'Place', name: e.venue, address: e.venue },
    organizer: { '@type': 'Organization', name: 'ADSIGN Skill Academy', url: SITE_URL },
    offers: { '@type': 'Offer', price: e.fee, priceCurrency: 'INR', availability: full ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock', url: `${SITE_URL}/events/${e.slug}` },
    ...(e.coverImage ? { image: e.coverImage.startsWith('/') ? `${SITE_URL}${e.coverImage}` : e.coverImage } : {}),
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Navbar />
      <section className="relative overflow-hidden bg-[#1d232c] text-white">
        {e.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.coverImage} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover opacity-20" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#1d232c] via-[#1d232c]/90 to-[#1d232c]/50" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
          <nav className="text-xs text-white/75" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-white">Home</Link> › <Link href="/events" className="hover:text-white">Events</Link> › <span className="text-white font-semibold">{e.typeLabel}</span>
          </nav>
          <p className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-adblue px-2.5 py-0.5 text-[11px] font-semibold">{e.typeLabel}</span><SeatBadge e={e} /></p>
          <h1 className="mt-3 text-[30px] sm:text-[42px] leading-[1.1] font-extrabold text-white max-w-3xl">{e.title}</h1>
          <p className="mt-3 max-w-2xl text-white/85">{e.summary}</p>
          {e.speakerName && <p className="mt-4 text-sm text-white/80">With <strong className="text-white">{e.speakerName}</strong>{e.speakerTitle ? `, ${e.speakerTitle}` : ''}</p>}
        </div>
      </section>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 items-start">
        <div className="min-w-0 space-y-6">
          {e.status === 'CANCELLED' && (
            <p className="flex items-start gap-2 rounded-lg border border-adred/40 bg-adred/5 p-4 text-sm text-adred"><AlertTriangle className="w-5 h-5 shrink-0" /> This event has been cancelled. Registered people have been informed by email.</p>
          )}
          <div className="rounded-lg border border-grey3 p-5 lg:hidden"><EventFacts e={e} /></div>
          {e.description ? (
            <div className={PROSE}><Markdown source={e.description} /></div>
          ) : (
            <p className="text-slate-400">{e.summary}</p>
          )}
          {e.course && (
            <Link href={`/courses/${e.course.slug}`} className="flex items-center gap-3 rounded-lg border border-grey3 bg-grey2 p-4 hover:border-adblue">
              <GraduationCap className="w-8 h-8 text-adblue shrink-0" />
              <span>
                <span className="block text-xs text-slate-500">Part of the programme</span>
                <span className="block font-bold text-adblue">{e.course.title}</span>
              </span>
            </Link>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 space-y-5">
          <div className="hidden lg:block rounded-lg border border-grey3 p-5 shadow-soft"><EventFacts e={e} /></div>
          <div id="register" className="rounded-lg border border-grey3 p-5 shadow-lift scroll-mt-24">
            {e.registrationOpen ? (
              <>
                <h2 className="text-lg font-bold text-ink mb-3">{full ? 'Join the waiting list' : 'Register for this event'}</h2>
                <EventRegisterForm slug={e.slug} title={e.title} full={full} />
              </>
            ) : (
              <p className="text-sm text-slate-400">{e.status === 'CANCELLED' ? 'Registration is closed because the event was cancelled.' : 'Registration for this event has closed.'} <Link href="/events" className="font-semibold text-adblue">See other events</Link></p>
            )}
          </div>
        </aside>
      </main>
      <Footer />
    </div>
  );
}
