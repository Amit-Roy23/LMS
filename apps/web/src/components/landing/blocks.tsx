'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Plus, Minus, Star } from 'lucide-react';
import { CourseCard } from '../course/course-card';
import { EnquiryForm } from '../marketing/enquiry-form';
import { Markdown, PROSE } from '../legal/markdown';
import { EventCard, PublicEvent } from '../events/event-bits';
import { useCatalog } from '../../lib/catalog';
import { apiClient } from '../../lib/api';

export type Block =
  | { id: string; type: 'hero'; eyebrow: string; heading: string; highlight: string; text: string; buttonText: string; buttonLink: string; image: string }
  | { id: string; type: 'text'; heading: string; body: string }
  | { id: string; type: 'features'; heading: string; items: { title: string; text: string }[] }
  | { id: string; type: 'stats'; items: { value: string; label: string }[] }
  | { id: string; type: 'courses'; heading: string; text: string; category: string; courseSlugs: string[]; limit: number }
  | { id: string; type: 'testimonials'; heading: string }
  | { id: string; type: 'faq'; heading: string; items: { q: string; a: string }[] }
  | { id: string; type: 'form'; heading: string; text: string; courseSlug: string }
  | { id: string; type: 'cta'; heading: string; text: string; buttonText: string; buttonLink: string }
  | { id: string; type: 'image'; src: string; alt: string; caption: string }
  | { id: string; type: 'video'; youtubeUrl: string; caption: string }
  | { id: string; type: 'event'; eventSlug: string };

export type BlockType = Block['type'];

const WRAP = 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8';
const STAT_COLS: Record<number, string> = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' };

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

/** Buttons go to the enquiry form (#enquire), a site page or an https link. */
function CtaLink({ href, children, light = false }: { href: string; children: React.ReactNode; light?: boolean }) {
  const cls = `inline-flex items-center justify-center h-12 px-7 rounded-md font-button font-bold transition ${light ? 'bg-white text-adblue hover:bg-grey1' : 'bg-adblue text-white hover:brightness-110'}`;
  if (!href || href.startsWith('#')) return <a href={href || '#enquire'} className={cls}>{children}</a>;
  if (href.startsWith('/')) return <Link href={href} className={cls}>{children}</Link>;
  return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>;
}

function Head({ heading, text, light = false }: { heading?: string; text?: string; light?: boolean }) {
  if (!heading && !text) return null;
  return (
    <div className="text-center max-w-2xl mx-auto mb-8">
      {heading && <h2 className={`text-[26px] sm:text-[36px] leading-[1.1] font-extrabold ${light ? 'text-white' : 'text-adblue'}`}>{heading}</h2>}
      {text && <p className={`mt-3 text-sm sm:text-base ${light ? 'text-white/85' : 'text-slate-400'}`}>{text}</p>}
    </div>
  );
}

function CoursesBlock({ b }: { b: Extract<Block, { type: 'courses' }> }) {
  const catalog = useCatalog();
  const list = (catalog || []).filter((c) => (b.courseSlugs.length ? b.courseSlugs.includes(c.slug) : !b.category || c.category === b.category));
  const ordered = b.courseSlugs.length ? b.courseSlugs.map((s) => list.find((c) => c.slug === s)).filter(Boolean) : list;
  return (
    <section className={`${WRAP} py-14`}>
      <Head heading={b.heading} text={b.text} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {(ordered as any[]).slice(0, b.limit || 3).map((c) => <CourseCard key={c.id} course={c} />)}
      </div>
    </section>
  );
}

function TestimonialsBlock({ b }: { b: Extract<Block, { type: 'testimonials' }> }) {
  const [reviews, setReviews] = useState<any[]>([]);
  useEffect(() => {
    apiClient<any[]>('/reviews/featured').then(setReviews).catch(() => setReviews([]));
  }, []);
  if (!reviews.length) return null;
  return (
    <section className="bg-grey2 py-14">
      <div className={WRAP}>
        <Head heading={b.heading} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {reviews.map((r, i) => (
            <figure key={r.id} className={`rounded-xl p-6 text-white shadow-lift ${i === 1 ? 'bg-adblue' : 'bg-[#3a3a3a]'}`}>
              <p className="flex gap-0.5 text-amber-300">{Array.from({ length: r.rating }, (_, n) => <Star key={n} className="w-4 h-4 fill-current" />)}</p>
              <blockquote className="mt-3 text-sm leading-relaxed text-white/90">“{r.comment}”</blockquote>
              <figcaption className="mt-4 font-display font-extrabold text-xl">{r.student.name}</figcaption>
              <p className="text-xs text-white/75">{r.course.title}</p>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqBlock({ b }: { b: Extract<Block, { type: 'faq' }> }) {
  const [open, setOpen] = useState(0);
  return (
    <section className={`${WRAP} py-14 max-w-3xl`}>
      <Head heading={b.heading} />
      <ul className="divide-y divide-grey3 rounded-lg border border-grey3 bg-white px-5">
        {b.items.map((f, i) => (
          <li key={i}>
            <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm font-bold text-adblue">
              {f.q} {open === i ? <Minus className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
            </button>
            {open === i && <p className="pb-4 -mt-1 text-sm leading-relaxed text-slate-400 whitespace-pre-line">{f.a}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FormBlock({ b, campaign, preview }: { b: Extract<Block, { type: 'form' }>; campaign: string; preview?: boolean }) {
  const catalog = useCatalog();
  const course = b.courseSlug ? (catalog || []).find((c) => c.slug === b.courseSlug) : null;
  return (
    <section id="enquire" className="bg-adblue py-14 scroll-mt-20">
      <div className={`${WRAP} grid grid-cols-1 lg:grid-cols-2 gap-8 items-center`}>
        <div className="text-white">
          <h2 className="text-[26px] sm:text-[36px] leading-[1.1] font-extrabold text-white">{b.heading || 'Talk to an advisor'}</h2>
          {b.text && <p className="mt-3 text-white/85">{b.text}</p>}
        </div>
        <div className="rounded-xl bg-white p-6 shadow-lift">
          {preview ? (
            <div className="space-y-3" aria-hidden>
              {['Your name', 'Mobile / WhatsApp', 'Email'].map((l) => (
                <div key={l}><p className="text-sm font-medium text-ink">{l}</p><div className="mt-1 h-11 rounded-xl border border-[#cbd5e1]" /></div>
              ))}
              {course && <p className="text-xs text-slate-500">Course: {course.title}</p>}
              <div className="h-11 rounded-xl bg-adblue/80 text-white text-sm font-bold flex items-center justify-center">Request a call back</div>
              <p className="text-[11px] text-slate-500">Preview only: the real form works on the published page.</p>
            </div>
          ) : (
            <EnquiryForm source="LANDING_PAGE" campaign={campaign} courseId={course?.id} courseTitle={course?.title} compact />
          )}
        </div>
      </div>
    </section>
  );
}

function EventBlock({ b }: { b: Extract<Block, { type: 'event' }> }) {
  const [e, setE] = useState<PublicEvent | null>(null);
  useEffect(() => {
    if (!b.eventSlug) return;
    apiClient<PublicEvent>(`/events/${encodeURIComponent(b.eventSlug)}`).then(setE).catch(() => setE(null));
  }, [b.eventSlug]);
  if (!e) return null;
  return (
    <section className={`${WRAP} py-10 max-w-3xl`}>
      <EventCard e={e} />
    </section>
  );
}

export function LandingBlock({ b, campaign, preview }: { b: Block; campaign: string; preview?: boolean }) {
  switch (b.type) {
    case 'hero':
      return (
        <section className="relative bg-grey1 overflow-hidden">
          <div className={`${WRAP} grid grid-cols-1 ${b.image ? 'lg:grid-cols-2' : ''} gap-10 items-center py-14 lg:py-20`}>
            <div className={b.image ? '' : 'text-center max-w-3xl mx-auto'}>
              {b.eyebrow && <p className="inline-flex items-center gap-2 text-sm font-semibold text-ink"><span className="w-2 h-2 rounded-full bg-adred" /> {b.eyebrow}</p>}
              <h1 className="mt-3 text-[36px] sm:text-[52px] leading-[1.05] font-extrabold">
                <span className="text-adblue">{b.heading}</span> {b.highlight && <span className="text-adred">{b.highlight}</span>}
              </h1>
              {b.text && <p className="mt-4 text-base sm:text-lg text-slate-400">{b.text}</p>}
              {b.buttonText && <div className="mt-7"><CtaLink href={b.buttonLink}>{b.buttonText}</CtaLink></div>}
            </div>
            {b.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.image} alt="" className="w-full rounded-2xl shadow-lift object-cover aspect-[4/3]" />
            )}
          </div>
        </section>
      );
    case 'text':
      return (
        <section className={`${WRAP} py-12 max-w-3xl`}>
          {b.heading && <h2 className="text-[26px] sm:text-[32px] font-extrabold text-adblue mb-4">{b.heading}</h2>}
          <div className={PROSE}><Markdown source={b.body} /></div>
        </section>
      );
    case 'features':
      return (
        <section className={`${WRAP} py-14`}>
          <Head heading={b.heading} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {b.items.map((f, i) => (
              <div key={i} className="rounded-lg border border-grey3 bg-grey2 p-6">
                <CheckCircle2 className="w-7 h-7 text-adblue" />
                <h3 className="mt-3 text-lg font-bold text-ink">{f.title}</h3>
                <p className="mt-1.5 text-sm text-slate-400">{f.text}</p>
              </div>
            ))}
          </div>
        </section>
      );
    case 'stats':
      return (
        <section className="bg-adred text-white">
          <div className={`${WRAP} grid grid-cols-2 sm:grid-cols-3 ${STAT_COLS[Math.min(Math.max(b.items.length, 1), 6)]} divide-x divide-white/25 py-8`}>
            {b.items.map((s, i) => (
              <div key={i} className="px-2 py-2 text-center">
                <p className="font-display font-extrabold text-3xl sm:text-[44px] leading-none">{s.value}</p>
                <p className="mt-2 text-xs text-white/90">{s.label}</p>
              </div>
            ))}
          </div>
        </section>
      );
    case 'courses':
      return <CoursesBlock b={b} />;
    case 'testimonials':
      return <TestimonialsBlock b={b} />;
    case 'faq':
      return <FaqBlock b={b} />;
    case 'form':
      return <FormBlock b={b} campaign={campaign} preview={preview} />;
    case 'cta':
      return (
        <section className="bg-[#1d232c] text-white">
          <div className={`${WRAP} py-14 text-center`}>
            <h2 className="text-[26px] sm:text-[36px] font-extrabold text-white">{b.heading}</h2>
            {b.text && <p className="mt-3 text-white/80 max-w-2xl mx-auto">{b.text}</p>}
            {b.buttonText && <div className="mt-6"><CtaLink href={b.buttonLink} light>{b.buttonText}</CtaLink></div>}
          </div>
        </section>
      );
    case 'image':
      return b.src ? (
        <figure className={`${WRAP} py-10 max-w-4xl`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.src} alt={b.alt} className="w-full rounded-xl shadow-soft" />
          {b.caption && <figcaption className="mt-2 text-center text-sm text-slate-500">{b.caption}</figcaption>}
        </figure>
      ) : null;
    case 'video': {
      const vid = youtubeId(b.youtubeUrl || '');
      return vid ? (
        <figure className={`${WRAP} py-10 max-w-4xl`}>
          <div className="aspect-video rounded-xl overflow-hidden shadow-lift bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${vid}`}
              title={b.caption || 'Video'}
              className="w-full h-full"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
          {b.caption && <figcaption className="mt-2 text-center text-sm text-slate-500">{b.caption}</figcaption>}
        </figure>
      ) : null;
    }
    case 'event':
      return <EventBlock b={b} />;
    default:
      return null;
  }
}

export function LandingBlocks({ blocks, campaign }: { blocks: Block[]; campaign: string }) {
  return (
    <>
      {blocks.map((b) => (
        <LandingBlock key={b.id} b={b} campaign={campaign} />
      ))}
    </>
  );
}
