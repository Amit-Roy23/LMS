'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { HomeContent } from '@academy/shared';
import { Navbar } from '../common/navbar';
import { Footer } from '../common/footer';
import { MediaModal } from '../common/media-modal';
import { Reveal } from '../motion/reveal';
import { CourseCard, CourseCardSkeleton } from '../course/course-card';
import { EnquiryForm } from './enquiry-form';
import { EventCard, PublicEvent } from '../events/event-bits';
import { apiClient } from '../../lib/api';
import { useCatalog, categoriesOf, catalogFailed } from '../../lib/catalog';
import { useSiteConfig, contactFrom, whatsappLink } from '../../lib/site-config';
import { useHomeContent } from '../../lib/home-content-client';
import { BENEFITS, PATH_STEPS, FEATURES, INSTRUCTOR_POINTS, PLANS, FAQS } from '../../lib/home-content';
import {
  ArrowRight,
  Play,
  Lightbulb,
  PlayCircle,
  ClipboardCheck,
  MessageSquareText,
  Award,
  Lock,
  Video,
  ListChecks,
  Users,
  BarChart3,
  QrCode,
  CheckCircle2,
  Palette,
  Monitor,
  Megaphone,
  Clapperboard,
  Code2,
  Brain,
  ShieldCheck,
  Cloud,
  Smartphone,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Lock as LockIcon,
  CalendarDays,
  Clock3,
  MapPin,
  MessageCircle,
  Image as ImageIcon,
  Star,
  GraduationCap,
  Link2,
  BookOpen,
} from 'lucide-react';

const WRAP = 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8';
/** Body copy: dark enough to read comfortably (the client found the light grey too faint). */
const BODY = 'text-ink/75';

/** Section heading from the design: small eyebrow, two-colour title on one line on computers, short intro. */
export function SectionHead({ eyebrow, blue, red, text, light = false, align = 'center' }: { eyebrow: string; blue: string; red?: string; text?: string; light?: boolean; align?: 'center' | 'left' }) {
  return (
    <div className={align === 'center' ? 'text-center mx-auto max-w-5xl' : 'max-w-xl'}>
      <p className={`text-xs sm:text-sm font-semibold ${light ? 'text-white/85' : 'text-ink'}`}>{eyebrow}</p>
      <h2 className={`mt-1.5 text-[28px] sm:text-[36px] lg:text-[40px] leading-[1.12] font-extrabold tracking-[-0.01em] ${light ? 'text-white' : 'text-adblue'}`}>
        {blue} {red && <span className={light ? 'text-white' : 'text-adred'}>{red}</span>}
      </h2>
      {text && <p className={`mt-3 text-[15px] sm:text-base leading-relaxed ${align === 'center' ? 'max-w-2xl mx-auto' : ''} ${light ? 'text-white/90' : BODY}`}>{text}</p>}
    </div>
  );
}

const CATEGORY_ICONS: [RegExp, React.ElementType][] = [
  [/graphic|brand|design/i, Palette],
  [/ui|ux|product/i, Monitor],
  [/market|seo|growth|social/i, Megaphone],
  [/video|motion|animation|film|photo/i, Clapperboard],
  [/web|full.?stack|develop|code|programm/i, Code2],
  [/data|ai|machine|python/i, Brain],
  [/security|cyber/i, ShieldCheck],
  [/cloud|devops/i, Cloud],
  [/mobile|app|android|ios/i, Smartphone],
];
const iconFor = (name: string) => CATEGORY_ICONS.find(([re]) => re.test(name))?.[1] || LayoutGrid;

const FEATURE_ICONS = [Lock, Video, ListChecks, Users, BarChart3, QrCode];
const STEP_ICONS = [PlayCircle, ClipboardCheck, MessageSquareText, Award];

interface UpcomingSession {
  id: string;
  title: string;
  startsAt: string;
  durationMinutes: number;
  provider: string;
  batchName: string;
  course: { title: string; slug: string; thumbnail?: string | null; category: string; instructor?: { name: string } | null };
}

interface FeaturedReview {
  id: string;
  rating: number;
  comment: string;
  student: { name: string; avatar?: string | null };
  course: { title: string; slug: string };
}

interface PublicInstructor {
  slug: string;
  name: string;
  avatar?: string | null;
  headline: string;
}

type Media = { title: string; videoUrl?: string; imageUrl?: string } | null;

export function HomePage({ content: initial }: { content?: HomeContent }) {
  const content = useHomeContent(initial);
  const catalog = useCatalog();
  const contact = contactFrom(useSiteConfig().settings);
  const categories = useMemo(() => categoriesOf(catalog || []), [catalog]);
  const [sessions, setSessions] = useState<UpcomingSession[] | null>(null);
  const [reviews, setReviews] = useState<FeaturedReview[]>([]);
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [instructors, setInstructors] = useState<PublicInstructor[]>([]);
  const [media, setMedia] = useState<Media>(null);

  useEffect(() => {
    apiClient<UpcomingSession[]>('/live-sessions/upcoming').then(setSessions).catch(() => setSessions([]));
    apiClient<FeaturedReview[]>('/reviews/featured').then(setReviews).catch(() => setReviews([]));
    apiClient<{ upcoming: PublicEvent[] }>('/events').then((r) => setEvents(r.upcoming.filter((e) => e.status === 'PUBLISHED'))).catch(() => setEvents([]));
    apiClient<PublicInstructor[]>('/instructors').then(setInstructors).catch(() => setInstructors([]));
  }, []);

  const totalLessons = (catalog || []).reduce((n, c) => n + (c.lessonsCount || 0), 0);
  const modules = (catalog || []).reduce((n, c) => n + (c.modulesCount || 0), 0);
  // Headline numbers: the ones set in Console → Home page, otherwise counted from the live catalogue
  const liveStats = [
    { value: `${categories.length}+`, label: 'Creative & IT Categories' },
    { value: `${catalog?.length || 0}+`, label: 'Courses & Programs' },
    { value: `${totalLessons}+`, label: 'Recorded Video Lessons' },
    { value: `${modules}+`, label: 'Practical Assignments' },
    { value: `${modules}+`, label: 'Module Quizzes' },
    { value: '1:1', label: 'Personalised Guidance' },
  ];
  const stats = content.stats.length ? content.stats : liveStats;
  const statsReady = content.stats.length > 0 || (catalog !== null && catalog.length > 0);

  const { hero } = content;
  const playHero = () => hero.videoUrl && setMedia({ title: hero.videoTitle || 'ADSIGN Skill Academy', videoUrl: hero.videoUrl });

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <MediaModal open={!!media} onClose={() => setMedia(null)} title={media?.title || ''} videoUrl={media?.videoUrl} imageUrl={media?.imageUrl} />

      {/* ───────── Hero: text | play button | "learn from anywhere anytime" + photo (template grid) ───────── */}
      <section className="relative bg-grey1 overflow-hidden">
        <div className={`${WRAP} grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_auto_minmax(0,1fr)] lg:gap-6 items-center pt-10 lg:pt-12`}>
          <div className="relative z-10 animate-fade-up lg:pb-16">
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink">
              <span className="w-2 h-2 rounded-full bg-adred" /> New programs in design, marketing &amp; cloud
            </p>
            <h1 className="mt-4 text-[36px] sm:text-[48px] xl:text-[56px] leading-[1.02] font-extrabold">
              <span className="text-adblue">Build job-ready skills.</span>
              <br />
              <span className="text-adred">Prove them with a certificate.</span>
            </h1>
            <p className="mt-4 text-2xl sm:text-[32px] leading-tight font-display font-medium text-ink/80">Entrance Test and Scholarship</p>
            <p className={`mt-4 max-w-lg text-[15px] sm:text-base leading-relaxed ${BODY}`}>
              Structured courses in technology, design and marketing, with video lessons, quizzes, mentor-reviewed projects and
              certificates employers can verify instantly.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/courses" className="inline-flex items-center gap-2 h-12 px-6 rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
                Explore Courses <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/login" className="inline-flex items-center gap-2 h-12 px-6 rounded-md bg-white text-adblue border border-adblue font-button font-bold hover:bg-adblue hover:text-white transition-colors">
                Try a Live Demo
              </Link>
            </div>
          </div>

          {/* Play button: centred between the text and the photo on computers */}
          {hero.videoUrl && (
            <div className="hidden lg:flex items-center justify-center lg:pb-16">
              <PlayButton onClick={playHero} label={`Play video: ${hero.videoTitle || 'ADSIGN Skill Academy'}`} />
            </div>
          )}

          <div className="relative mt-10 lg:mt-0 self-stretch flex flex-col">
            <div className="relative">
              <p aria-hidden className="font-display font-extrabold text-[84px] sm:text-[120px] leading-[0.8] text-ink/[0.07] select-none">learn</p>
              <p aria-hidden className="-mt-3 sm:-mt-5 font-display font-extrabold text-[26px] sm:text-[34px] leading-none text-ink/[0.14] select-none">from anywhere</p>
              <p className="font-display font-extrabold text-[32px] sm:text-[42px] leading-tight text-adred">anytime</p>
              <Link href={hero.knowMoreLink || '/about'} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-adred">
                <span className="w-4 h-4 rounded-full border border-adred text-adred inline-flex items-center justify-center"><ArrowRight className="w-2.5 h-2.5" /></span> Know more
              </Link>
            </div>
            <div className="relative mt-2 lg:-mt-16 ml-auto w-[88%] sm:w-[70%] lg:w-[94%] max-w-[520px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hero.image} alt={hero.imageAlt || 'Students learning online'} fetchPriority="high" width={559} height={400} className="w-full h-auto object-contain object-bottom" />
              {hero.videoUrl && (
                <div className="lg:hidden absolute inset-0 flex items-center justify-center">
                  <PlayButton onClick={playHero} label={`Play video: ${hero.videoTitle || 'ADSIGN Skill Academy'}`} small />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Stats band ───────── */}
      <section className="bg-adred text-white">
        <div className={`${WRAP} grid grid-cols-3 lg:grid-cols-6 divide-x divide-white/25 py-8 lg:py-10`}>
          {stats.map((s) => (
            <div key={s.label} className="px-2 py-2 text-center">
              <p className="font-display font-extrabold text-3xl sm:text-[44px] leading-none">{statsReady ? s.value : '—'}</p>
              <p className="mt-2 text-xs sm:text-[13px] leading-snug text-white/95 max-w-[9rem] mx-auto">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── Popular programs (white card over red/blue band) ───────── */}
      <section id="programs" className="relative">
        <div className="absolute inset-x-0 top-0 h-16 bg-adred" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-adblue" aria-hidden />
        <div className={`${WRAP} relative`}>
          <div className="rounded-xl bg-white shadow-lift px-4 sm:px-10 py-10 sm:py-12">
            <SectionHead
              eyebrow="Popular programs"
              blue="Learn What"
              red="Employers Hire For"
              text="Structured courses in technology, design and marketing, with video lessons, quizzes, mentor-reviewed projects and certificates employers can verify instantly."
            />
            <PopularCarousel courses={catalog} />
            <div className="mt-8 text-center">
              <Link href="/courses" className="inline-flex items-center gap-2 h-11 px-7 rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
                <Plus className="w-4 h-4" /> Explore all courses
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Categories: watermark background with the "WOW" model, as in the design ───────── */}
      <section id="categories" className="relative bg-adblue text-white overflow-hidden">
        {content.categories.background && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={content.categories.background} alt="" aria-hidden loading="lazy" className="hidden md:block absolute inset-x-0 top-0 w-full h-[560px] lg:h-[640px] object-cover object-top" />
        )}
        <div className={`${WRAP} relative pt-10`}>
          {/* Phones: the model cut-out (the wide background would be cropped); computers: space for the background */}
          <div className={`relative mx-auto flex items-end justify-center ${content.categories.background ? 'h-60 sm:h-72 md:h-[330px] lg:h-[390px]' : 'h-60 sm:h-72'}`}>
            {content.categories.person && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={content.categories.person}
                alt=""
                aria-hidden
                loading="lazy"
                className={`h-full w-auto object-contain object-bottom ${content.categories.background ? 'md:hidden' : ''}`}
              />
            )}
          </div>
          <div className="relative -mt-2 rounded-t-xl bg-[#0a5a9c]/95 px-4 sm:px-10 pt-10 pb-12 shadow-lift">
            <SectionHead
              light
              eyebrow="Course categories"
              blue={`${Math.max(categories.length, 1)}+ Skills. One Platform. One Subscription.`}
              text="Pick a category to see its courses. One subscription covers learning across categories."
            />
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {catalog !== null && categories.length === 0 ? (
                <p className="col-span-2 lg:col-span-4 text-center text-[15px] text-white/90 py-6">Categories appear here as soon as courses are published.</p>
              ) : (
                (categories.length ? categories : Array.from({ length: 4 }, () => null)).slice(0, 8).map((c, i) =>
                  c ? (
                    <Link
                      key={c.name}
                      href={`/courses?category=${encodeURIComponent(c.name)}`}
                      className="group rounded-lg bg-white text-ink overflow-hidden flex flex-col shadow-soft hover:-translate-y-0.5 transition-transform"
                    >
                      <div className="flex items-start justify-between gap-2 p-4">
                        <div className="min-w-0">
                          <h3 className="font-bold text-base leading-tight">{c.name}</h3>
                          <p className="mt-2 text-[13px] text-ink/70">{String(c.count).padStart(2, '0')} Course{c.count === 1 ? '' : 's'}</p>
                        </div>
                        {React.createElement(iconFor(c.name), { className: 'w-8 h-8 text-adblue shrink-0', strokeWidth: 1.5 })}
                      </div>
                      <span className="mt-auto flex items-center gap-1.5 bg-grey1 px-4 py-2 text-[13px] font-semibold text-ink/75 group-hover:bg-adred group-hover:text-white transition-colors">
                        <ArrowRight className="w-3.5 h-3.5" /> Start learning
                      </span>
                    </Link>
                  ) : (
                    <div key={i} className="h-28 rounded-lg bg-white/20 animate-pulse" />
                  )
                )
              )}
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/subscribe" className="inline-flex items-center h-11 px-7 rounded-md bg-white text-adblue font-button font-bold hover:bg-grey1">Subscribe Skills</Link>
              <Link href="/courses" className="inline-flex items-center gap-1.5 h-11 px-7 rounded-md border border-white text-white font-button font-bold hover:bg-white/10">
                <Plus className="w-4 h-4" /> All Categories
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── One subscription, more ways to grow ───────── */}
      <section className="bg-grey1 py-16 lg:py-20">
        <div className={WRAP}>
          <SectionHead
            eyebrow="Learning access"
            blue="One Subscription."
            red="More Ways to Grow."
            text="Everything you need to learn a skill, practise it and prove it, in one place."
          />
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={i * 100} className="rounded-lg bg-white p-6 sm:p-7">
                <Lightbulb className="w-12 h-12 text-ink" strokeWidth={1.2} />
                <p className="mt-3 font-display font-extrabold text-6xl text-grey3 leading-none">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-3 text-lg font-bold leading-snug">{b.title}</h3>
                <p className={`mt-2 text-sm leading-relaxed ${BODY}`}>{b.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── A clear path ───────── */}
      <section className="py-16 lg:py-20">
        <div className={WRAP}>
          <SectionHead
            eyebrow="How it works"
            blue="A clear path from"
            red="first lesson to certificate"
            text="Every course follows the same simple steps, and the platform makes sure each one is really done."
          />
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PATH_STEPS.map((s, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <Reveal key={s.title} delay={i * 80} className="relative rounded-lg bg-grey2 border border-grey3/60 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
                  <span className="absolute top-3 right-4 font-display font-extrabold text-5xl text-grey3 leading-none">{String(i + 1).padStart(2, '0')}</span>
                  <Icon className="w-8 h-8 text-adblue" strokeWidth={1.5} />
                  <h3 className="mt-5 text-lg font-bold text-adblue">{s.title}</h3>
                  <p className={`mt-1.5 text-sm leading-relaxed ${BODY}`}>{s.text}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── Associate institutes (Console → Home page: shown when switched on) ───────── */}
      <Partners partners={content.partners} />

      {/* ───────── Everything you need (photo + blue feature list) ───────── */}
      <section className="grid grid-cols-1 lg:grid-cols-2">
        <div className="bg-white">
          <picture className="block bg-grey1 overflow-hidden aspect-[16/10] lg:aspect-[972/461]">
            {content.features.imageTall && <source media="(max-width: 1023px)" srcSet={content.features.imageTall} />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={content.features.image} alt={content.features.imageAlt || 'Students learning together'} loading="lazy" className="w-full h-full object-cover" />
          </picture>
          <div className="px-6 sm:px-12 lg:pl-[max(3rem,calc((100vw-72rem)/2+2rem))] py-10 lg:py-12">
            <p className="text-xs sm:text-sm font-semibold">Built for academies</p>
            <h2 className="mt-1.5 text-[28px] sm:text-[36px] lg:text-[40px] leading-[1.12] font-extrabold text-adblue">
              Everything You Need to Succeed in <span className="text-adred">Online Learning</span>
            </h2>
            <p className={`mt-3 text-[15px] leading-relaxed max-w-md ${BODY}`}>
              Students get a focused learning experience. Admins and instructors get the tools to run courses, review work and grow
              enrolments.
            </p>
          </div>
        </div>
        <div className="bg-adblue px-6 sm:px-12 py-10 lg:py-14 flex items-center">
          {/* White cards; the one under the pointer turns blue (highlight only, not a link) */}
          <ol className="w-full max-w-md mx-auto lg:mx-0 space-y-3">
            {FEATURES.map((f, i) => {
              const Icon = FEATURE_ICONS[i];
              return (
                <li
                  key={f.title}
                  className="group relative rounded-md p-4 pr-14 bg-white text-ink border border-transparent transition-colors duration-200 hover:bg-adblue hover:border-white/50 hover:text-white"
                >
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-display font-extrabold text-3xl text-grey3 group-hover:text-white/40 transition-colors">{String(i + 1).padStart(2, '0')}</span>
                  <p className="flex items-center gap-2 text-[15px] font-bold text-adblue group-hover:text-white transition-colors">
                    <Icon className="w-4 h-4 shrink-0" /> {f.title}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink/75 group-hover:text-white/90 transition-colors">{f.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <OfferBanner offer={content.offer} />

      {/* ───────── Learners experience (Console → Home page testimonials; student reviews as a fallback) ───────── */}
      <Testimonials items={content.testimonials.filter((t) => t.showOnHome).slice(0, 5)} reviews={reviews} onPlay={(t) => setMedia({ title: `${t.name}'s story`, videoUrl: t.videoUrl })} total={content.testimonials.length} />

      {/* ───────── Expert instructors ───────── */}
      <section className="grid grid-cols-1 lg:grid-cols-2 border-y border-grey3/60">
        <div className="relative min-h-[360px] lg:min-h-[460px] bg-adred overflow-hidden">
          {content.instructors.background && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={content.instructors.background} alt="" aria-hidden loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
          )}
          {content.instructors.person ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={content.instructors.person}
              alt="An ADSIGN instructor at work"
              loading="lazy"
              width={458}
              height={700}
              className="absolute bottom-0 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-[6%] h-[94%] w-auto object-contain object-bottom"
            />
          ) : !content.instructors.background ? (
            <InstructorsGraphic instructors={instructors} />
          ) : null}
          {/* Play button kept near the photo (towards the centre line), not at the screen edge */}
          {content.instructors.videoUrl ? (
            <button
              onClick={() => setMedia({ title: 'Meet our instructors', videoUrl: content.instructors.videoUrl })}
              aria-label="Play video: meet our instructors"
              className="absolute left-[12%] lg:left-[24%] bottom-[12%] w-20 h-20 rounded-full bg-white flex items-center justify-center text-adred shadow-lift ring-4 ring-white/40 hover:scale-105 transition-transform"
            >
              <Play className="w-8 h-8 ml-1 fill-current" />
            </button>
          ) : (
            <Link
              href="/instructors"
              aria-label="Meet our instructors"
              className="absolute left-[12%] lg:left-[24%] bottom-[12%] w-20 h-20 rounded-full bg-white flex items-center justify-center text-adred shadow-lift ring-4 ring-white/40 hover:scale-105 transition-transform"
            >
              <Play className="w-8 h-8 ml-1 fill-current" />
            </Link>
          )}
        </div>
        <div className="bg-grey2 px-6 sm:px-10 lg:pl-12 lg:pr-[max(2rem,calc((100vw-72rem)/2+2rem))] py-12 lg:py-14 flex flex-col justify-center">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm font-semibold">Research team</p>
            <h2 className="mt-1.5 text-[28px] sm:text-[36px] lg:text-[40px] leading-[1.12] font-extrabold text-adblue">
              Learn From Our <br />
              <span className="text-adred">Expert Instructors</span>
            </h2>
            <p className={`mt-3 text-[15px] leading-relaxed ${BODY}`}>
              Learn from industry-experienced mentors through practical lessons, interactive live sessions, real-world projects and
              personalised guidance. Develop in-demand skills, build your portfolio and earn certificates that move your career forward.
            </p>
            <p className="mt-6 text-[15px] font-bold text-adblue">Key Features &amp; Opportunities:</p>
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
              {INSTRUCTOR_POINTS.map((p) => (
                <li key={p} className={`flex items-start gap-2 text-sm ${BODY}`}>
                  <CheckCircle2 className="w-4 h-4 text-adblue shrink-0 mt-0.5" /> {p}
                </li>
              ))}
            </ul>
            <Link href="/instructors" className="mt-7 inline-flex items-center gap-1.5 h-11 px-7 rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              <Plus className="w-4 h-4" /> View All Instructors
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── Student project showcase ───────── */}
      <Showcase items={content.creatives.filter((c) => c.showOnHome).slice(0, 5)} onOpen={setMedia} />

      {/* ───────── Learning plans ───────── */}
      <Plans />

      {/* ───────── Upcoming live classes ───────── */}
      <section id="live-classes" className="py-16 lg:py-20 scroll-mt-20 border-t border-grey3/60">
        <div className={WRAP}>
          <SectionHead eyebrow="Programme schedule" blue="Upcoming" red="Live Classes & Events" text="Live classes run every week for batch students. Book your seat to join the next one." />
          <div className="mt-10 space-y-5 max-w-4xl mx-auto">
            {events.slice(0, 2).map((e) => <EventCard key={e.id} e={e} />)}
            {sessions === null ? (
              [1, 2].map((n) => <div key={n} className="h-40 rounded-lg skeleton" />)
            ) : sessions.length === 0 && events.length === 0 ? (
              <p className={`text-center text-[15px] ${BODY}`}>New live classes and events will be announced soon.</p>
            ) : (
              sessions.slice(0, Math.max(0, 3 - Math.min(events.length, 2))).map((s) => <LiveEventCard key={s.id} s={s} />)
            )}
          </div>
          <div className="mt-8 text-center">
            <Link href="/events" className="inline-flex items-center gap-1.5 h-11 px-7 rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              <Plus className="w-4 h-4" /> View All Schedule
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── FAQ + advisor ───────── */}
      <section id="faq" className="bg-[#2a8fbd] py-14 scroll-mt-20">
        <div className={WRAP}>
          <div className="rounded-lg bg-white px-5 sm:px-10 py-10 grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10">
            <div>
              <p className="text-xs sm:text-sm font-semibold">FAQ</p>
              <h2 className="mt-1.5 text-[28px] sm:text-[36px] leading-[1.1] font-extrabold text-adblue">
                Got Questions? <br />
                <span className="text-adred">We Have Answers.</span>
              </h2>
              <p className={`mt-3 text-[15px] leading-relaxed ${BODY}`}>
                Still not sure? Leave your number and an admissions advisor will call or WhatsApp you, usually within one working day.
              </p>
              <div className="mt-6 rounded-lg border border-grey3 p-4">
                <p className="mb-3 text-sm font-bold text-ink">Have a question? Talk to an advisor</p>
                <EnquiryForm source="HOME_PAGE" compact />
              </div>
              {contact.whatsapp && (
                <a href={whatsappLink(contact.whatsapp, 'Hi, I have a question about a course.')} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-adblue">
                  <MessageCircle className="w-4 h-4 text-emerald-500" /> Chat on WhatsApp: {contact.whatsapp}
                </a>
              )}
            </div>
            <Faq />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

/** Red-ring play button from the design. */
function PlayButton({ onClick, label, small = false }: { onClick: () => void; label: string; small?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`group shrink-0 rounded-full border-[3px] border-adred bg-white/90 flex items-center justify-center text-adred shadow-soft hover:scale-105 hover:bg-white transition-transform ${small ? 'w-20 h-20' : 'w-24 h-24 xl:w-28 xl:h-28'}`}
    >
      <Play className={`${small ? 'w-8 h-8' : 'w-10 h-10 xl:w-12 xl:h-12'} ml-1`} />
    </button>
  );
}

/** "Trusted by more than 14+ institutes": logo strip, hidden until switched on in Console → Home page. */
function Partners({ partners }: { partners: HomeContent['partners'] }) {
  if (!partners.visible || partners.logos.length === 0) return null;
  const scroll = partners.logos.length >= 5;
  const tile = (p: HomeContent['partners']['logos'][number], key: string) => {
    const img = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={p.logo} alt={p.name} loading="lazy" className="max-h-12 max-w-full w-auto object-contain" />
    );
    return (
      <div key={key} className="h-20 w-44 shrink-0 rounded-md bg-white border border-grey3/60 flex items-center justify-center px-4" title={p.name}>
        {p.link ? (
          <a href={p.link} target={p.link.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="flex items-center justify-center w-full h-full">
            {img}
          </a>
        ) : (
          img
        )}
      </div>
    );
  };
  return (
    <section id="partners" className="bg-grey2 py-14 border-y border-grey3/60">
      <div className={WRAP}>
        <SectionHead
          eyebrow="Associate Guideline"
          blue="Trusted by more than"
          red={`${partners.countLabel || `${partners.logos.length}+`} institutes`}
          text="Colleges and training institutes that work with ADSIGN Skill Academy."
        />
      </div>
      {scroll ? (
        <div className="mt-8 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <div className="flex gap-4 w-max animate-[marquee_40s_linear_infinite] hover:[animation-play-state:paused]">
            {[...partners.logos, ...partners.logos].map((p, i) => tile(p, `${p.id}-${i}`))}
          </div>
        </div>
      ) : (
        <div className={`${WRAP} mt-8 flex flex-wrap justify-center gap-4`}>{partners.logos.map((p) => tile(p, p.id))}</div>
      )}
    </section>
  );
}

/** "Offer of the month": the artwork uploaded in Console → Home page; a separate phone version when provided. */
export function OfferBanner({ offer: given }: { offer?: HomeContent['offer'] }) {
  const content = useHomeContent();
  const offer = given || content.offer;
  if (!offer.visible || !offer.desktopImage) return null;
  const external = offer.link.startsWith('http');
  const art = (
    <picture className="block">
      {offer.mobileImage && <source media="(max-width: 767px)" srcSet={offer.mobileImage} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={offer.desktopImage} alt={offer.alt || 'Offer of the month'} loading="lazy" className="w-full h-auto rounded-lg" />
    </picture>
  );
  return (
    <section className="relative">
      <div className="absolute inset-x-0 top-0 h-1/2 bg-grey1" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-adblue" aria-hidden />
      <div className={`${WRAP} relative py-10`}>
        <p className={`text-sm mb-3 ${BODY}`}>Offer of the month</p>
        <div className="rounded-lg bg-white shadow-lift overflow-hidden">
          {offer.link ? (
            <a
              href={offer.link}
              target={offer.openInNewTab || external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="block hover:opacity-[0.97] transition-opacity"
            >
              {art}
            </a>
          ) : (
            art
          )}
        </div>
      </div>
    </section>
  );
}

/** Testimonial cards from the design: quote, name, programme and year, learner photo and a video button. */
function Testimonials({
  items,
  reviews,
  onPlay,
  total,
}: {
  items: HomeContent['testimonials'];
  reviews: FeaturedReview[];
  onPlay: (t: HomeContent['testimonials'][number]) => void;
  total: number;
}) {
  const cards = items.length
    ? items
    : reviews.map((r) => ({ id: r.id, name: r.student.name, photo: r.student.avatar || '', quote: r.comment, program: r.course.title, year: '', videoUrl: '', showOnHome: true }));
  if (cards.length === 0) return null;
  return (
    <section id="testimonials" className="bg-grey2 py-16 lg:py-20 scroll-mt-20">
      <div className={WRAP}>
        <SectionHead eyebrow="Testimonial" blue="Learners" red="Experience" text="Stories from learners who built their skills and careers with ADSIGN." />
        <div className={`mt-10 ${cards.length > 3 ? 'flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 sm:mx-0 sm:px-0' : 'grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-4xl mx-auto'}`}>
          {cards.map((t, i) => <TestimonialCard key={t.id} t={t} blue={i % 3 === 1} onPlay={() => onPlay(t)} wide={cards.length > 3} />)}
        </div>
        {total > items.length && items.length > 0 && (
          <div className="mt-8 text-center">
            <Link href="/testimonials" className="inline-flex items-center gap-1.5 h-11 px-7 rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              <Plus className="w-4 h-4" /> View All Stories
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export function TestimonialCard({ t, blue, onPlay, wide = false }: { t: HomeContent['testimonials'][number]; blue: boolean; onPlay: () => void; wide?: boolean }) {
  const [first, ...rest] = t.name.split(' ');
  return (
    <article className={`relative min-h-[400px] rounded-xl overflow-hidden p-5 flex flex-col text-white shadow-lift ${blue ? 'bg-adblue' : 'bg-[#3a3a3a]'} ${wide ? 'snap-start shrink-0 w-[80%] sm:w-[calc((100%-2.5rem)/3)]' : ''}`}>
      <p className="relative z-10 text-[13px] leading-relaxed text-white/90">“{t.quote}”</p>
      <p className="relative z-10 mt-4 font-display font-extrabold text-[32px] leading-none">{first}</p>
      {rest.length > 0 && <p className="relative z-10 font-display font-extrabold text-[26px] leading-tight">{rest.join(' ')}</p>}
      {(t.program || t.year) && (
        <p className="relative z-10 mt-3 max-w-[48%] text-[13px] font-bold leading-snug">
          {t.program}
          {t.year && <span className="block">{t.year}</span>}
        </p>
      )}
      {t.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={t.photo} alt={t.name} loading="lazy" className="absolute right-0 bottom-0 h-[58%] max-w-[62%] object-contain object-bottom" />
      ) : (
        <span className="absolute -right-4 -bottom-4 w-32 h-32 rounded-full bg-white/10 flex items-center justify-center font-display font-extrabold text-4xl text-white/60" aria-hidden>
          {first.charAt(0)}
          {rest[0]?.charAt(0)}
        </span>
      )}
      {t.videoUrl && (
        <button onClick={onPlay} aria-label={`Watch ${t.name}'s story`} className="relative z-10 mt-auto self-start inline-flex w-12 h-9 rounded-lg bg-[#ff0000] items-center justify-center hover:brightness-110">
          <Play className="w-5 h-5 fill-white" />
        </button>
      )}
    </article>
  );
}

const CREATIVE_ICON = { image: ImageIcon, video: Play, link: Link2 } as const;

/** Opens a creative: picture in the viewer, video in the player, links in a new tab. */
export function CreativeTile({ c, className, onOpen }: { c: HomeContent['creatives'][number]; className?: string; onOpen: (m: Media) => void }) {
  const Icon = CREATIVE_ICON[c.type];
  const label = `${c.title}${c.student ? ` by ${c.student}` : ''}`;
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.image} alt={label} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute inset-x-0 bottom-0 p-3 pr-14 bg-gradient-to-t from-black/70 to-transparent text-left text-white text-xs font-semibold opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
        {label}
      </span>
      <span className="absolute right-3 bottom-3 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center text-ink">
        <Icon className={`w-4 h-4 ${c.type === 'video' ? 'ml-0.5 fill-current' : ''}`} />
      </span>
    </>
  );
  const cls = `group relative block overflow-hidden rounded-md bg-grey1 ${className || ''}`;
  if (c.type === 'link') {
    return (
      <a href={c.url} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`${label} (opens in a new tab)`}>
        {inner}
      </a>
    );
  }
  return (
    <button onClick={() => onOpen(c.type === 'video' ? { title: label, videoUrl: c.url } : { title: label, imageUrl: c.image })} className={cls} aria-label={`Open ${label}`}>
      {inner}
    </button>
  );
}

/** Student project showcase: five creatives in the design's layout, then "+View All Creatives". */
function Showcase({ items, onOpen }: { items: HomeContent['creatives']; onOpen: (m: Media) => void }) {
  if (items.length === 0) return null;
  // Design: three squares, then one wide and one square (phones: pair, wide, pair)
  const shape = (i: number) =>
    items.length === 5
      ? i === 2
        ? 'col-span-2 sm:col-span-1 aspect-[2/1] sm:aspect-square'
        : i === 3
          ? 'aspect-square sm:col-span-2 sm:aspect-[2/1]'
          : 'aspect-square'
      : 'aspect-square';
  return (
    <section id="showcase" className="py-16 lg:py-20 scroll-mt-20">
      <div className={WRAP}>
        <SectionHead eyebrow="Portfolio" blue="Student" red="Project Showcase" text="Work our students create during their courses: illustrations, photography, video and design." />
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {items.map((c, i) => <CreativeTile key={c.id} c={c} className={shape(i)} onOpen={onOpen} />)}
        </div>
        <div className="mt-8 text-center">
          <Link href="/creatives" className="inline-flex items-center gap-1.5 h-11 px-7 rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
            <Plus className="w-4 h-4" /> View All Creatives
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Three-up carousel of popular courses with page dots, as in the design. */
function PopularCarousel({ courses }: { courses: ReturnType<typeof useCatalog> }) {
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(3);
  useEffect(() => {
    const update = () => setPerPage(window.innerWidth < 640 ? 1 : window.innerWidth < 1024 ? 2 : 3);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  if (!courses) {
    return (
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3].map((n) => <CourseCardSkeleton key={n} />)}
      </div>
    );
  }
  if (courses.length === 0) {
    // No courses: the catalogue is empty, or the server could not be reached (see /api/v1/health/db)
    return (
      <div className="mt-8 rounded-lg border border-dashed border-grey3 bg-grey2 px-6 py-10 text-center">
        <BookOpen className="w-9 h-9 mx-auto text-adblue" strokeWidth={1.5} />
        <p className="mt-3 font-bold text-ink">{catalogFailed() ? 'Courses could not be loaded right now' : 'New courses are being added'}</p>
        <p className="mt-1 text-sm text-ink/70">
          {catalogFailed() ? 'Please refresh the page in a moment.' : 'Check back soon, or talk to an advisor about the next batch.'}{' '}
          <Link href="/contact?topic=Upcoming%20courses" className="font-semibold text-adblue hover:underline">Talk to an advisor</Link>
        </p>
      </div>
    );
  }
  const list = courses.slice(0, 9);
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const current = Math.min(page, pages - 1);
  const visible = list.slice(current * perPage, current * perPage + perPage);
  return (
    <div className="mt-8">
      <div className="relative">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
        {pages > 1 && (
          <>
            <button aria-label="Previous courses" onClick={() => setPage((current - 1 + pages) % pages)} className="hidden sm:flex absolute -left-5 top-1/3 w-10 h-10 rounded-full bg-white shadow-lift items-center justify-center text-adblue hover:bg-adblue hover:text-white">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button aria-label="Next courses" onClick={() => setPage((current + 1) % pages)} className="hidden sm:flex absolute -right-5 top-1/3 w-10 h-10 rounded-full bg-white shadow-lift items-center justify-center text-adblue hover:bg-adblue hover:text-white">
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
      {pages > 1 && (
        <div className="mt-6 flex justify-center gap-1.5">
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} aria-label={`Show courses page ${i + 1}`} aria-current={i === current} onClick={() => setPage(i)} className={`h-1.5 rounded-full transition-all ${i === current ? 'w-8 bg-adred' : 'w-4 bg-grey3'}`} />
          ))}
        </div>
      )}
    </div>
  );
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function Plans() {
  const [term, setTerm] = useState<Record<string, 'annual' | 'twoYear'>>({});
  return (
    <section id="plans" className="relative py-16 lg:py-20 scroll-mt-20 overflow-hidden border-t border-grey3/60">
      {/* low-poly blue backdrop from the design */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-40 bottom-24 bg-[linear-gradient(135deg,#dbeefa_0%,#7cc0ea_25%,#1f7fc4_50%,#9bd0f0_75%,#e6f4fc_100%)] opacity-80 [clip-path:polygon(0_8%,20%_0,45%_10%,70%_2%,100%_9%,100%_92%,75%_100%,50%_93%,25%_100%,0_91%)]"
      />
      <div className={`${WRAP} relative`}>
        <SectionHead eyebrow="Membership" blue="Choose Your" red="Learning Plan" text="The right learning experience for every stage of your journey." />
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {PLANS.map((p) => {
            const t = term[p.name] || 'annual';
            const price = t === 'annual' ? p.annual : p.twoYear;
            const other = t === 'annual' ? p.twoYear : p.annual;
            return (
              <div key={p.name} className={`rounded-xl bg-white overflow-hidden shadow-lift flex flex-col ${p.highlight ? 'ring-2 ring-adblue md:-translate-y-2' : ''}`}>
                <div className={`px-5 pt-4 text-center ${p.highlight ? 'bg-adblue text-white' : 'bg-grey3/70 text-ink'}`}>
                  <h3 className="text-2xl font-bold">{p.name}</h3>
                  <p className={`text-[11px] ${p.highlight ? 'text-white/85' : 'text-slate-400'}`}>{p.tagline}</p>
                  <div className="mt-3 grid grid-cols-2 text-xs font-semibold" role="tablist" aria-label={`${p.name} plan length`}>
                    {(['annual', 'twoYear'] as const).map((k) => (
                      <button
                        key={k}
                        role="tab"
                        aria-selected={t === k}
                        onClick={() => setTerm({ ...term, [p.name]: k })}
                        className={`py-2 rounded-t-md transition-colors ${t === k ? (p.highlight ? 'bg-white text-adblue' : 'bg-white text-ink') : p.highlight ? 'text-white/70 hover:text-white' : 'text-slate-500 hover:text-ink'}`}
                      >
                        {k === 'annual' ? 'Annual' : '24 Months'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="px-5 pt-5 pb-6 flex-1 flex flex-col">
                  <p className="flex items-baseline gap-3">
                    <span className={`font-display font-extrabold text-4xl ${p.highlight ? 'text-adblue' : 'text-ink'}`}>{inr(price)}</span>
                    <span className="font-display font-bold text-2xl text-grey3">{inr(other)}</span>
                  </p>
                  <p className="text-[11px] text-slate-500">{t === 'annual' ? 'per year' : 'for 24 months'}</p>
                  <p className="mt-4 text-sm font-bold text-adblue">{p.heading}</p>
                  <ul className="mt-2 divide-y divide-grey3/70 text-[13px] text-ink/75 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 py-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-adblue shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/subscribe?plan=${encodeURIComponent(p.name.toLowerCase())}&term=${t === 'annual' ? '12' : '24'}`}
                    className={`mt-5 inline-flex items-center justify-center gap-1.5 h-11 rounded-md font-button font-bold transition-colors ${p.highlight ? 'bg-adblue text-white hover:brightness-110' : 'border border-adblue text-adblue hover:bg-adblue hover:text-white'}`}
                  >
                    {p.name === 'Master' && <LockIcon className="w-4 h-4" />} {p.name === 'Master' ? 'Unlock' : 'Choose'} {p.name}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 max-w-5xl mx-auto text-right text-[11px]">
          <Link href="/refund-policy" className="text-adred hover:underline">*Subscription Policy</Link>
        </p>
      </div>
    </section>
  );
}

function LiveEventCard({ s }: { s: UpcomingSession }) {
  const d = new Date(s.startsAt);
  const end = new Date(d.getTime() + s.durationMinutes * 60000);
  const time = (x: Date) => x.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr_150px] gap-4 rounded-lg bg-grey2 border border-grey3/70 p-3 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
      <div className="aspect-[16/10] sm:aspect-auto rounded-md overflow-hidden bg-adblue">
        {s.course.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.course.thumbnail} alt="" className="w-full h-full object-cover" />
        )}
      </div>
      <div className="min-w-0 py-1 flex flex-col">
        <p className="flex items-center gap-2 text-[11px]">
          <span className="rounded-full bg-adblue px-2.5 py-0.5 font-semibold text-white">{s.course.category}</span>
          <span className="font-bold text-adred">Live</span>
        </p>
        <h3 className="mt-2 text-lg font-bold leading-snug text-ink line-clamp-2">{s.title}</h3>
        <p className="mt-1 text-xs text-slate-400 line-clamp-2">
          {s.course.title}
          {s.course.instructor?.name ? ` · with ${s.course.instructor.name}` : ''}
        </p>
        <p className="mt-auto pt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Online</span>
          <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {s.batchName}</span>
        </p>
        <span className="mt-3 block h-1 rounded-full bg-adblue" aria-hidden />
      </div>
      <div className="grid grid-cols-[auto_1fr] sm:flex sm:flex-col items-center gap-3 sm:gap-2 sm:justify-center">
        <div className="rounded-md bg-adblue text-white text-center px-4 py-2 sm:w-full">
          <p className="font-display font-extrabold text-4xl leading-none">{d.toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'Asia/Kolkata' })}</p>
          <p className="text-sm font-semibold">{d.toLocaleDateString('en-IN', { month: 'long', timeZone: 'Asia/Kolkata' })}</p>
        </div>
        <div className="text-[11px] text-slate-500 sm:text-center">
          <p className="inline-flex items-center gap-1"><Clock3 className="w-3 h-3" /> {time(d)} – {time(end)}</p>
          <p className="inline-flex items-center gap-1"><CalendarDays className="w-3 h-3" /> {d.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' })}</p>
        </div>
        <Link href={`/courses/${s.course.slug}`} className="col-span-2 w-full inline-flex items-center justify-center h-10 px-4 rounded-md bg-adblue text-white text-sm font-button font-bold hover:brightness-110">
          Book Your Seat
        </Link>
      </div>
    </div>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <ul className="divide-y divide-grey3">
      {FAQS.map((f, i) => (
        <li key={f.q}>
          <button
            onClick={() => setOpen(open === i ? -1 : i)}
            aria-expanded={open === i}
            className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm font-bold text-adblue"
          >
            {f.q}
            {open === i ? <Minus className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
          </button>
          {open === i && <p className="pb-4 -mt-1 text-sm leading-relaxed text-ink/75 animate-fade-in">{f.a}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Red instructor panel built from the real public instructor profiles until a photo is added. */
function InstructorsGraphic({ instructors }: { instructors: PublicInstructor[] }) {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(135deg,#dc290c_0%,#b8220a_100%)] p-8 flex items-center justify-center" aria-hidden>
      <div className="absolute right-6 top-6 w-40 h-40 rotate-12 rounded-3xl border-[18px] border-white/10" />
      <div className="relative grid grid-cols-2 gap-3 w-full max-w-sm">
        {(instructors.length ? instructors.slice(0, 4) : Array.from({ length: 4 }, () => null)).map((ins, i) => (
          <div key={i} className="rounded-xl bg-white/95 p-3 flex items-center gap-3 shadow-lift">
            {ins?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ins.avatar} alt="" className="w-11 h-11 rounded-full object-cover" />
            ) : (
              <span className="w-11 h-11 rounded-full bg-adblue text-white font-bold flex items-center justify-center shrink-0">
                {ins ? ins.name.replace(/^(Prof\.|Dr\.)\s*/, '').charAt(0) : <GraduationCap className="w-5 h-5" />}
              </span>
            )}
            <span className="min-w-0">
              <span className="block text-xs font-bold text-ink truncate">{ins?.name || 'Instructor'}</span>
              <span className="block text-[10px] text-slate-500 truncate">{ins?.headline || ''}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

