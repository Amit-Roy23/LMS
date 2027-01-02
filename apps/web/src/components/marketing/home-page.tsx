'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { SubscriptionPolicyLink } from '../legal/subscription-policy-modal';
import { planPriceFor, type HomeContent } from '@academy/shared';
import { Navbar } from '../common/navbar';
import { Footer } from '../common/footer';
import { CountUp } from '../motion/count-up';
import { RisingWords } from './page-shell';
import { MediaModal } from '../common/media-modal';
import { Reveal } from '../motion/reveal';
import { CourseCard, CourseCardSkeleton } from '../course/course-card';
import { EnquiryForm } from './enquiry-form';
import { PublicEvent } from '../events/event-bits';
import { apiClient } from '../../lib/api';
import { useCatalog, categoriesOf, catalogFailed } from '../../lib/catalog';
import { useSiteConfig, contactFrom, whatsappLink } from '../../lib/site-config';
import { useHomeContent } from '../../lib/home-content-client';
import { BENEFITS, PATH_STEPS, FEATURES, INSTRUCTOR_POINTS, PLANS, FAQS } from '../../lib/home-content';
import {
  ArrowRight,
  ExternalLink,
  Play,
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
  Crown,
  CalendarDays,
  Clock3,
  MapPin,
  MessageCircle,
  Image as ImageIcon,
  Star,
  GraduationCap,
  Link2,
  BookOpen,
  FileText,
  Gift,
} from 'lucide-react';

const WRAP = 'max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8';
/** Template grid at 1920: bands and white cards are 1400px wide, text inside them starts 80px in. */
const WIDE = 'max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-20';
const CARD = 'max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-0';
/** Body copy: dark enough to read comfortably (the client found the light grey too faint). */
const BODY = 'text-ink/75';

/** Section heading from the design: small eyebrow, two-colour title on one line on computers, short intro. */
export function SectionHead({ eyebrow, blue, red, text, light = false, align = 'center' }: { eyebrow: string; blue: string; red?: string; text?: string; light?: boolean; align?: 'center' | 'left' }) {
  return (
    <div data-reveal className={align === 'center' ? 'text-center mx-auto max-w-5xl' : 'max-w-xl'}>
      <p className={`text-xs sm:text-sm 2xl:text-[19px] font-medium ${light ? 'text-white/85' : 'text-ink'}`}>{eyebrow}</p>
      <h2 className={`mt-1.5 2xl:mt-2 font-display text-[28px] sm:text-[36px] lg:text-[40px] 2xl:text-[46px] leading-[1.12] font-extrabold tracking-[-0.01em] ${light ? 'text-white' : 'text-adblue'}`}>
        {blue} {red && <span className={light ? 'text-white marker marker-light' : 'text-adred marker'}>{red}</span>}
      </h2>
      {text && <p className={`mt-3 2xl:mt-4 text-[15px] sm:text-base xl:text-[17px] 2xl:text-[19px] leading-relaxed 2xl:leading-[1.6] ${align === 'center' ? 'max-w-2xl 2xl:max-w-[780px] mx-auto' : ''} ${light ? 'text-white/90' : BODY}`}>{text}</p>}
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

  // Free and paid courses take turns (free, paid, free, paid…), so visitors see both; leftovers follow in order
  const popular = useMemo(() => {
    if (!catalog) return null;
    const free = catalog.filter((c) => !c.price);
    const paid = catalog.filter((c) => !!c.price);
    const mixed: typeof catalog = [];
    for (let i = 0; i < free.length; i++) {
      mixed.push(free[i]);
      // The paid course placed next should not share a category with its neighbours (a free starter and its
      // full course share a picture, so they would look like duplicates side by side)
      const avoid = [free[i].category, free[i + 1]?.category];
      const pick = paid.findIndex((c) => !avoid.includes(c.category));
      if (paid.length) mixed.push(paid.splice(pick === -1 ? 0 : pick, 1)[0]);
    }
    return [...mixed, ...paid];
  }, [catalog]);
  const freeCourses = useMemo(() => (catalog || []).filter((c) => !c.price), [catalog]);

  const { hero } = content;
  const instructorVideo = content.instructors.videoUrl || hero.videoUrl;
  const playHero = () => hero.videoUrl && setMedia({ title: hero.videoTitle || 'ADSIGN Skill Academy', videoUrl: hero.videoUrl });

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <MediaModal open={!!media} onClose={() => setMedia(null)} title={media?.title || ''} videoUrl={media?.videoUrl} imageUrl={media?.imageUrl} />

      {/* ───────── Hero (template at 1920: text | play button at the page centre | "learn from anywhere anytime" + photo standing on the red band) ───────── */}
      <section data-depth-root className="relative bg-grey1 overflow-hidden">
        <div className={`${WIDE} relative lg:min-h-[560px] xl:min-h-[600px] 2xl:min-h-[674px]`}>
          <div className="relative z-10 animate-fade-up pt-10 lg:pt-14 2xl:pt-16 lg:pb-16 2xl:pb-[60px] lg:max-w-[46%] xl:max-w-[500px] 2xl:max-w-[540px]">
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm 2xl:text-[19px] font-medium text-ink">
              <span className="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full bg-adred" /> New programs in Design, Marketing &amp; Cloud
            </p>
            <h1 className="mt-4 2xl:mt-5 text-[36px] sm:text-[48px] lg:text-[46px] xl:text-[54px] 2xl:text-[60px] leading-[0.9] font-extrabold tracking-[-0.01em]">
              <span className="text-adblue"><RisingWords text="Build job-ready skills." /></span>
              <br />
              <span className="text-adred"><RisingWords text="Prove them with a certificate." start={420} /></span>
            </h1>
            <p className="mt-4 2xl:mt-5 text-[28px] sm:text-[36px] xl:text-[44px] 2xl:text-[50px] leading-[0.95] font-light text-ink">Entrance Test and Scholarship</p>
            <p className={`mt-4 2xl:mt-6 max-w-lg 2xl:max-w-[520px] text-[15px] sm:text-base xl:text-[17px] 2xl:text-[18px] leading-relaxed 2xl:leading-[1.6] ${BODY}`}>
              Structured courses in technology, design and marketing, with video lessons, quizzes, mentor-reviewed projects and
              certificates employers can verify instantly.
            </p>
            <div className="mt-7 2xl:mt-10 flex flex-wrap gap-3">
              <Link href="/courses" className="btn-shine inline-flex items-center justify-center gap-2 h-12 px-6 2xl:min-w-[192px] rounded-md bg-adblue text-white font-button font-medium text-[15px] 2xl:text-[17px] border-2 border-white/40 shadow-soft hover:brightness-110">
                Explore Courses
              </Link>
              <Link href="/courses?price=free" className="btn-shine inline-flex items-center justify-center gap-2 h-12 px-6 2xl:min-w-[192px] rounded-md bg-adblue text-white font-button font-medium text-[15px] 2xl:text-[17px] border-2 border-white/40 shadow-soft hover:brightness-110">
                Try a Live Demo
              </Link>
            </div>
          </div>

          {/* Play button: centred on the page on wide screens; on the photo below that */}
          {hero.videoUrl && (
            <div className="hidden xl:block absolute left-1/2 top-[52%] 2xl:top-[55%] -translate-x-1/2 -translate-y-1/2 z-10">
              <PlayButton onClick={playHero} label={`Play video: ${hero.videoTitle || 'ADSIGN Skill Academy'}`} />
            </div>
          )}

          {/* Right block, as in the template: the words sit at 62% of the content box and the photo is a separate
              600 px panel at the box's right edge, standing on the red band with its top just below "Know more". */}
          <div className="relative mt-8 lg:mt-0 lg:static">
            <div className="relative z-10 lg:absolute lg:top-3 xl:top-2 2xl:top-[6px] lg:left-[57%] xl:left-[62%]">
              <p aria-hidden data-depth="34" className="font-display font-extrabold text-[84px] sm:text-[120px] xl:text-[150px] 2xl:text-[202px] leading-[0.78] tracking-[-0.02em] text-ink/[0.06] select-none">learn</p>
              <p aria-hidden data-depth="18" className="mt-1 2xl:mt-0 font-extrabold text-[26px] sm:text-[34px] xl:text-[38px] 2xl:text-[48px] leading-none text-ink/[0.12] select-none">from anywhere</p>
              <p className="font-extrabold text-[32px] sm:text-[42px] xl:text-[42px] 2xl:text-[50px] leading-tight text-adred"><span className="text-shimmer">anytime</span></p>
              <Link href={hero.knowMoreLink || '/about'} className="mt-1 inline-flex items-center gap-2 text-sm 2xl:text-[19px] font-medium text-ink hover:text-adred">
                <span className="w-4 h-4 2xl:w-5 2xl:h-5 rounded-full border-2 border-adred text-adred inline-flex items-center justify-center"><ArrowRight className="w-2.5 h-2.5" /></span> Know more
              </Link>
            </div>
            <div className="relative -mt-4 sm:-mt-10 lg:mt-0 lg:absolute lg:bottom-0 lg:right-0 ml-auto w-[88%] sm:w-[70%] lg:w-[46%] xl:w-[44%] 2xl:w-[600px]">
              {/* the template photo's soft white backdrop, fading out to the left */}
              <div aria-hidden className="hidden lg:block absolute left-[9%] right-0 -top-[14%] bottom-0 bg-gradient-to-r from-white/0 via-white/70 to-white [mask-image:linear-gradient(to_bottom,transparent,#000_28%)]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hero.image} alt={hero.imageAlt || 'Students learning online'} fetchPriority="high" width={559} height={400} className="relative block w-full h-auto object-contain object-bottom" />
              {hero.videoUrl && (
                <div className="xl:hidden absolute inset-0 flex items-center justify-center">
                  <PlayButton onClick={playHero} label={`Play video: ${hero.videoTitle || 'ADSIGN Skill Academy'}`} small />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Stats band ───────── */}
      <section className="sheen bg-adred text-white">
        <div className={`${CARD} relative grid grid-cols-3 lg:grid-cols-6 gap-y-4 lg:divide-x divide-white/25 py-8 lg:pt-10 lg:pb-12 2xl:pt-11 2xl:pb-[52px]`}>
          {stats.map((s) => (
            <div key={s.label} data-reveal="zoom" className="px-2 py-2 text-center">
              <p className="font-display font-extrabold text-[34px] sm:text-[48px] xl:text-[64px] 2xl:text-[86px] leading-[0.85] tracking-[-0.02em]">
                {statsReady ? <CountUp value={s.value} duration={1600} /> : <span className="inline-block h-[0.8em] w-[1.6em] rounded-md bg-white/25 animate-pulse align-middle" aria-label="Loading" />}
              </p>
              <p className="mt-2 2xl:mt-1 text-xs sm:text-[14px] xl:text-[17px] 2xl:text-[21px] leading-tight text-white max-w-[11rem] mx-auto">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── Popular programs (white card over red/blue band) ───────── */}
      <section id="programs" className="relative">
        <div className="absolute inset-x-0 top-0 h-16 lg:h-40 2xl:h-[225px] bg-adred" aria-hidden />
        {/* Blue band behind the bottom of the card, about 80–90px as in the template (client: it was ~190px of plain blue).
            The categories picture continues into it, so the band and the section below read as one background. */}
        <div className="absolute inset-x-0 bottom-0 h-10 lg:h-20 2xl:h-[88px] bg-adblue overflow-hidden" aria-hidden>
          {content.categories.background && (
            // Same picture, same scale and place as in the categories section (its top is 4vw above that section)
            // eslint-disable-next-line @next/next/no-img-element
            <img src={content.categories.background} alt="" loading="lazy" className="hidden md:block absolute inset-x-0 top-[calc(100%-4vw)] w-full h-auto max-w-none" />
          )}
        </div>
        <div className={`${CARD} relative`}>
          <div className="rounded-xl bg-white shadow-lift px-4 sm:px-10 2xl:px-20 py-10 sm:py-12 2xl:pt-[78px] 2xl:pb-16">
            <SectionHead
              eyebrow="Popular programs"
              blue="Learn What"
              red="Employers Hire For"
              text="Structured courses in technology, design and marketing, with video lessons, quizzes, mentor-reviewed projects and certificates employers can verify instantly."
            />
            {/* Free courses: a spotlight above the carousel, and they lead it. Trying one needs a free account
                (name, email, mobile), so the team gets a lead to follow up (Console → Enrolments → Free course learners). */}
            {freeCourses.length > 0 && <FreeSpotlight courses={freeCourses} />}
            <PopularCarousel courses={popular} />
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/courses" className="btn-shine min-w-[15rem] sm:min-w-0 justify-center inline-flex items-center gap-2 h-11 2xl:h-[52px] px-7 2xl:px-9 2xl:text-[18px] rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
                <Plus className="w-4 h-4" /> Explore all courses
              </Link>
              {freeCourses.length > 0 && (
                <Link href="/courses?price=free" className="btn-shine min-w-[15rem] sm:min-w-0 justify-center inline-flex items-center gap-2 h-11 2xl:h-[52px] px-7 2xl:px-9 2xl:text-[18px] rounded-md bg-adred text-white font-button font-bold hover:brightness-110">
                  <Gift className="w-4 h-4" /> Free courses
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Categories: watermark background with the "WOW" model, as in the design ───────── */}
      <section id="categories" data-spotlight className="relative bg-adblue text-white overflow-hidden">
        <span aria-hidden className="spotlight z-[1]" />
        {content.categories.background && (
          // eslint-disable-next-line @next/next/no-img-element
          // Scales with the screen width so the model keeps her place: moved up by the empty sky above the
          // "WOW" bubble (she sits just under the courses card; client: "looks perfect"), and faded out at the
          // bottom into the blue.
          <img src={content.categories.background} alt="" aria-hidden loading="lazy" className="hidden md:block absolute inset-x-0 -top-[4vw] w-full h-auto [mask-image:linear-gradient(to_bottom,#000_80%,transparent)]" />
        )}
        {/* The blue band stops part-way down the card, as in the design */}
        <div className="absolute inset-x-0 bottom-0 h-10 lg:h-14 bg-grey1" aria-hidden />
        <div className={`${CARD} relative pt-6 md:pt-0`}>
          {/* Phones: the model cut-out (the wide background would be cropped); computers: space for the background,
              so the card starts at the model's hips as in the template */}
          <div className={`relative mx-auto flex items-end justify-center ${content.categories.background ? 'h-60 sm:h-72 md:h-[40vw]' : 'h-60 sm:h-72'}`}>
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
          <div className="relative -mt-2 rounded-xl bg-adblue px-4 sm:px-10 2xl:px-20 pt-10 pb-12 2xl:pt-16 2xl:pb-20 shadow-[0_14px_36px_rgba(0,0,0,0.28)]">
            <SectionHead
              light
              eyebrow="Course categories"
              blue={`${Math.max(categories.length, 1)}+ Skills. One Platform. One Subscription.`}
              text="Pick a category to see its courses. A subscription covers every course of your level in the category you choose."
            />
            <CategoryPager categories={catalog === null ? null : categories} />
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/subscribe" className="inline-flex items-center justify-center h-11 2xl:h-[60px] px-7 2xl:min-w-[222px] rounded 2xl:text-[21px] bg-white text-adblue font-button font-bold hover:bg-grey1">Subscribe Skills</Link>
              <Link href="/categories" className="inline-flex items-center justify-center gap-1.5 h-11 2xl:h-[60px] px-7 2xl:min-w-[222px] rounded 2xl:text-[21px] border border-white text-white font-button font-bold hover:bg-white/10">
                <Plus className="w-4 h-4" /> All Categories
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── One subscription, more ways to grow ───────── */}
      <section className="relative z-[1] bg-grey1 bg-[radial-gradient(ellipse_45%_40%_at_50%_12%,#ffffff_0%,rgba(255,255,255,0)_100%)] py-16 lg:py-20 2xl:pt-20 2xl:pb-24 shadow-[0_6px_10px_-4px_rgba(0,0,0,0.22)]">
        <div className={WRAP}>
          <SectionHead
            eyebrow="Learning access"
            blue="One Subscription."
            red="More Ways to Grow."
            text="Everything you need to learn a skill, practise it and prove it, in one place."
          />
          <div className="mt-10 2xl:mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={i * 100} className="rounded-sm bg-white p-6 sm:p-7 2xl:px-6 2xl:pt-3 2xl:pb-10 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.2)]">
                <BulbIcon className="w-14 h-14 xl:w-20 xl:h-20 2xl:w-[100px] 2xl:h-[100px] text-ink" />
                <p className="mt-3 2xl:mt-5 font-display font-extrabold text-6xl xl:text-[88px] 2xl:text-[112px] text-[#e6e2db] leading-[0.8] tracking-[-0.03em]">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-3 2xl:mt-6 font-display text-lg xl:text-[22px] 2xl:text-[26px] font-extrabold leading-[1.05] 2xl:max-w-[290px]">{b.title}</h3>
                <p className={`mt-2 2xl:mt-5 text-sm 2xl:text-[15px] leading-relaxed ${BODY}`}>{b.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── A clear path ───────── */}
      <section className="relative py-16 lg:py-20 2xl:py-[100px] border-b border-grey3/70 shadow-[0_6px_10px_-6px_rgba(0,0,0,0.18)]">
        <div className={WRAP}>
          <SectionHead
            eyebrow="How it works"
            blue="A clear path from"
            red="first lesson to certificate"
            text="Every course follows the same simple steps, and the platform makes sure each one is really done."
          />
          <div className="mt-10 2xl:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 2xl:gap-5">
            {PATH_STEPS.map((s, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <Reveal key={s.title} delay={i * 80} className="relative rounded-lg bg-[#f4f7fb] border border-[#e3e9f1] p-5 2xl:px-7 2xl:pt-9 2xl:pb-8 2xl:min-h-[228px] shadow-[0_8px_18px_-8px_rgba(16,40,80,0.22)]">
                  <span className="absolute top-3 right-4 2xl:top-4 2xl:right-6 font-display font-extrabold text-5xl xl:text-[68px] 2xl:text-[88px] text-[#dcdcdc] leading-none tracking-[-0.03em]">{String(i + 1).padStart(2, '0')}</span>
                  <Icon className="w-8 h-8 2xl:w-11 2xl:h-11 text-adblue" strokeWidth={1.4} />
                  <h3 className="mt-5 2xl:mt-9 font-display text-lg 2xl:text-[21px] font-extrabold text-adblue">{s.title}</h3>
                  <p className={`mt-1.5 text-sm 2xl:text-[16px] leading-snug ${BODY}`}>{s.text}</p>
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
          <div className="px-6 sm:px-12 lg:pl-[max(3rem,calc((100vw-1240px)/2))] py-10 lg:py-12 2xl:pt-16 2xl:pb-20">
            <p className="text-xs sm:text-sm 2xl:text-[19px] font-medium">Built for academies</p>
            <h2 className="mt-1.5 font-display text-[28px] sm:text-[36px] lg:text-[40px] 2xl:text-[44px] leading-[1.08] font-extrabold text-adblue max-w-[600px]">
              Everything You Need to Succeed in <span className="text-adred">Online Learning</span>
            </h2>
            <p className={`mt-3 2xl:mt-5 text-[15px] 2xl:text-[19px] leading-relaxed max-w-md 2xl:max-w-[520px] ${BODY}`}>
              Students get a focused learning experience. Admins and instructors get the tools to run courses, review work and grow
              enrolments.
            </p>
          </div>
        </div>
        <div className="bg-adblue px-6 sm:px-12 2xl:pl-[100px] py-10 lg:py-14 2xl:py-[60px] flex items-center">
          {/* White cards; the one under the pointer turns blue (highlight only, not a link) */}
          <ol className="w-full max-w-md 2xl:max-w-[504px] mx-auto lg:mx-0 space-y-3 2xl:space-y-2.5">
            {FEATURES.map((f, i) => {
              const Icon = FEATURE_ICONS[i];
              return (
                <li
                  data-reveal="left"
                  key={f.title}
                  className="group relative rounded-md p-4 2xl:px-5 2xl:py-[18px] pr-14 2xl:pr-20 bg-white text-ink border border-transparent transition-colors duration-200 hover:bg-adblue hover:border-white/50 hover:text-white"
                >
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-display font-extrabold text-3xl 2xl:text-[58px] text-grey3 group-hover:text-white/40 transition-colors">{String(i + 1).padStart(2, '0')}</span>
                  <p className="flex items-center gap-2 font-display text-[15px] 2xl:text-[22px] font-extrabold text-adblue group-hover:text-white transition-colors">
                    <Icon className="w-4 h-4 2xl:w-6 2xl:h-6 shrink-0" /> {f.title}
                  </p>
                  <p className="mt-1 text-[13px] 2xl:text-[15px] 2xl:pl-8 leading-snug text-ink/75 group-hover:text-white/90 transition-colors">{f.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <OfferBanner offer={content.offer} />

      {/* ───────── Learners experience (Console → Home page testimonials; student reviews as a fallback) ───────── */}
      <Testimonials items={content.testimonials.filter((t) => t.showOnHome).slice(0, 5)} reviews={reviews} onPlay={(t) => setMedia(testimonialMedia(t))} total={content.testimonials.length} />

      {/* ───────── Expert instructors ───────── */}
      <section className="grid grid-cols-1 lg:grid-cols-[44%_56%] border-y border-grey3/60">
        <div className="relative min-h-[360px] lg:min-h-[520px] 2xl:min-h-[720px] bg-adred overflow-hidden">
          {content.instructors.background && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={content.instructors.background} alt="" aria-hidden loading="lazy" className="absolute inset-0 w-full h-full object-cover object-center lg:object-[8%_50%]" />
          )}
          {content.instructors.person ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={content.instructors.person}
              alt="An ADSIGN instructor at work"
              loading="lazy"
              width={458}
              height={700}
              // Template: the photo fills the panel height and meets its right edge (no padding around it)
              className="absolute bottom-0 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-0 h-full w-auto max-w-none object-contain object-bottom"
            />
          ) : !content.instructors.background ? (
            <InstructorsGraphic instructors={instructors} />
          ) : null}
          {/* Play button kept near the photo (towards the centre line), not at the screen edge */}
          {/* The play button always plays a video in the pop-up (YouTube or MP4): the instructors' own video,
              or the hero video until one is set. "View All Instructors" is the way to the Instructors page. */}
          {instructorVideo ? (
            <button
              onClick={() => setMedia({ title: content.instructors.videoUrl ? 'Meet our instructors' : hero.videoTitle || 'ADSIGN Skill Academy', videoUrl: instructorVideo })}
              aria-label="Play video: meet our instructors"
              className="absolute left-[12%] lg:left-[24%] bottom-[12%] w-20 h-20 2xl:w-24 2xl:h-24 rounded-full bg-adred flex items-center justify-center text-white shadow-lift ring-[6px] ring-white hover:brightness-110 hover:scale-105 transition-transform"
            >
              <Play className="w-8 h-8 ml-1 fill-current" />
            </button>
          ) : (
            <Link
              href="/instructors"
              aria-label="Meet our instructors"
              className="absolute left-[12%] lg:left-[24%] bottom-[12%] w-20 h-20 2xl:w-24 2xl:h-24 rounded-full bg-adred flex items-center justify-center text-white shadow-lift ring-[6px] ring-white hover:brightness-110 hover:scale-105 transition-transform"
            >
              <Play className="w-8 h-8 ml-1 fill-current" />
            </Link>
          )}
        </div>
        <div className="bg-grey2 px-6 sm:px-10 lg:pl-12 lg:pr-[max(2rem,calc((100vw-1240px)/2))] 2xl:pl-12 py-12 lg:py-14 flex flex-col justify-center">
          <div className="max-w-xl 2xl:max-w-[640px]">
            <p className="text-xs sm:text-sm 2xl:text-[17px] font-medium">Research team</p>
            <h2 className="mt-1.5 font-display text-[28px] sm:text-[36px] lg:text-[40px] 2xl:text-[46px] leading-[1.05] font-extrabold text-adblue">
              Learn From Our <br />
              <span className="text-adred">Expert Instructors</span>
            </h2>
            <p className={`mt-3 2xl:mt-5 text-[15px] 2xl:text-[17px] leading-relaxed ${BODY}`}>
              Learn from industry-experienced mentors through practical lessons, interactive live sessions, real-world projects and
              personalised guidance. Develop in-demand skills, build your portfolio and earn certificates that move your career forward.
            </p>
            <p className="mt-6 text-[15px] 2xl:text-[18px] font-bold text-adblue">Key Features &amp; Opportunities:</p>
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
              {INSTRUCTOR_POINTS.map((p) => (
                <li key={p} className={`flex items-start gap-2 text-sm 2xl:text-[15px] ${BODY}`}>
                  <CheckCircle2 className="w-4 h-4 2xl:w-5 2xl:h-5 text-adblue shrink-0 mt-0.5" /> {p}
                </li>
              ))}
            </ul>
            <Link href="/instructors" className="mt-7 inline-flex items-center gap-1.5 h-11 2xl:h-[52px] px-7 2xl:px-9 2xl:text-[18px] rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              <Plus className="w-4 h-4" /> View All Instructors
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── Student project showcase ───────── */}
      <Showcase items={content.creatives.filter((c) => c.showOnHome).slice(0, 5)} onOpen={setMedia} />

      {/* ───────── Learning plans ───────── */}
      <Plans content={content} />

      {/* ───────── Upcoming live classes ───────── */}
      <section id="live-classes" className="relative pt-16 lg:pt-20 2xl:pt-24 scroll-mt-20 border-t border-grey3/60">
        {/* The schedule sits in a white card that runs into the blue FAQ band, as in the design */}
        <div className="absolute inset-x-0 bottom-0 h-16 2xl:h-24 bg-[#3462c8]" aria-hidden />
        <div className={`${CARD} relative`}>
          <div className="rounded-b-xl bg-white px-0 sm:px-4 2xl:px-20 pb-12 2xl:pb-16 shadow-[0_10px_20px_-10px_rgba(0,0,0,0.25)]">
          <SectionHead eyebrow="Programme schedule" blue="Upcoming" red="Live Classes & Events" text="Live classes run every week for batch students. Book your seat to join the next one." />
          <div className="mt-10 2xl:mt-12 space-y-5 2xl:space-y-6 max-w-4xl xl:max-w-[1100px] 2xl:max-w-[1240px] mx-auto">
            {/* At most two items (events first, then live classes), so the section never looks long or empty */}
            {events.slice(0, 2).map(eventCard)}
            {sessions === null ? (
              [1, 2].map((n) => <div key={n} className="h-40 rounded-lg skeleton" />)
            ) : sessions.length === 0 && events.length === 0 ? (
              <p className={`text-center text-[15px] ${BODY}`}>New live classes and events will be announced soon.</p>
            ) : (
              sessions.slice(0, Math.max(0, 2 - Math.min(events.length, 2))).map(sessionCard)
            )}
          </div>
          <div className="mt-8 text-center">
            <Link href="/events" className="inline-flex items-center gap-1.5 h-11 2xl:h-[52px] px-7 2xl:px-9 2xl:text-[18px] rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              <Plus className="w-4 h-4" /> View All Schedule
            </Link>
          </div>
          </div>
        </div>
      </section>

      {/* ───────── FAQ + advisor ───────── */}
      <section id="faq" className="bg-[#3462c8] pt-6 pb-14 2xl:pt-8 2xl:pb-20 scroll-mt-20">
        <div className={CARD}>
          <div className="rounded-lg bg-white px-5 sm:px-10 2xl:px-20 py-10 2xl:py-14 grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10 2xl:gap-16">
            <div>
              <p className="text-xs sm:text-sm 2xl:text-[17px] font-medium">FAQ</p>
              <h2 className="mt-1.5 font-display text-[28px] sm:text-[36px] 2xl:text-[46px] leading-[1.05] font-extrabold text-adblue">
                Got Questions? <br />
                <span className="text-adred">We Have Answers.</span>
              </h2>
              <p className={`mt-3 text-[15px] 2xl:text-[17px] leading-relaxed ${BODY}`}>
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

/** Light bulb with rays (the design's benefit icon). */
function BulbIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M32 4v6M10 12l4.5 4.5M54 12l-4.5 4.5M4 32h6M54 32h6M13 50l3.5-3M51 50l-3.5-3" />
      <path d="M22 41c-3.8-3.2-6-7.6-6-12.5C16 19.9 23.2 14 32 14s16 5.9 16 14.5c0 4.9-2.2 9.3-6 12.5-1.7 1.4-2.5 3.2-2.5 5.2V48h-15v-1.8c0-2-.8-3.8-2.5-5.2Z" />
      <path d="M26.5 48v4h11v-4M28 56h8M28.5 40l3.5-11 3.5 11M29.5 35h5" />
    </svg>
  );
}

/** Red-ring play button from the design. */
/** Course categories, four at a time on computers (two on phones) with page dots, as in the design. */
function CategoryPager({ categories }: { categories: { name: string; count: number }[] | null }) {
  const [page, setPage] = useState(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const [perPage, setPerPage] = useState(4);
  useEffect(() => {
    const update = () => setPerPage(window.innerWidth < 1024 ? 2 : 4);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  if (categories && categories.length === 0) {
    return <p className="mt-8 text-center text-[15px] text-white/90 py-6">Categories appear here as soon as courses are published.</p>;
  }
  const pages = categories ? Math.max(1, Math.ceil(categories.length / perPage)) : 1;
  const current = Math.min(page, pages - 1);
  const visible = categories ? categories.slice(current * perPage, current * perPage + perPage) : null;
  // Phones and tablets: a row you swipe with the finger (two tiles in view); the dots follow the swipe
  if (perPage === 2 && categories) {
    return (
      <>
        <div
          ref={rowRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            setPage(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="mt-8 -mx-4 px-4 pb-3 sm:mx-0 sm:px-0 flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {categories.map((c) => (
            <div key={c.name} className="snap-start shrink-0 w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1rem)/2)] flex">
              <CategoryTile c={c} />
            </div>
          ))}
        </div>
        {pages > 1 && (
          <div className="mt-6 flex justify-center gap-1.5">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                aria-label={`Show categories page ${i + 1}`}
                aria-current={i === current}
                onClick={() => rowRef.current?.scrollTo({ left: i * rowRef.current.clientWidth, behavior: 'smooth' })}
                className={`h-1.5 w-8 rounded-full transition-colors ${i === current ? 'bg-sky-300' : 'bg-white/80'}`}
              />
            ))}
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <div className="mt-8 2xl:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {visible
          ? visible.map((c) => <CategoryTile key={c.name} c={c} />)
          : Array.from({ length: perPage }, (_, i) => <div key={i} className="h-28 2xl:h-[205px] rounded-md bg-white/20 animate-pulse" />)}
      </div>
      {pages > 1 && (
        <div className="mt-6 2xl:mt-10 flex justify-center gap-1.5">
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} aria-label={`Show categories page ${i + 1}`} aria-current={i === current} onClick={() => setPage(i)} className={`h-1.5 2xl:h-2 w-8 2xl:w-9 rounded-full transition-colors ${i === current ? 'bg-sky-300' : 'bg-white/80 hover:bg-white'}`} />
          ))}
        </div>
      )}
    </>
  );
}

/** One category tile (name, course count, icon, "Start Learning"), shared by the home page and the categories page. */
export function CategoryTile({ c }: { c: { name: string; count: number } }) {
  return (
    <Link
      href={`/courses?category=${encodeURIComponent(c.name)}`}
      data-tilt="7"
      className="group relative w-full rounded-md bg-white text-ink overflow-hidden flex flex-col shadow-[0_4px_10px_rgba(0,0,0,0.25)] hover:-translate-y-0.5 transition-transform"
    >
      <div className="flex items-start justify-between gap-2 p-4 2xl:px-6 2xl:pt-6 2xl:pb-5">
        <div className="min-w-0">
          <h3 className={`font-display font-extrabold text-base sm:text-lg leading-[1.05] ${c.name.split(' ').some((w) => w.length > 10) ? 'text-[15px] 2xl:text-[23px]' : '2xl:text-[29px]'}`}>{c.name}</h3>
          <p className="mt-2 2xl:mt-4 text-[13px] 2xl:text-[20px] text-ink/80">{String(c.count).padStart(2, '0')} Course{c.count === 1 ? '' : 's'}</p>
        </div>
        {React.createElement(iconFor(c.name), { className: 'w-8 h-8 2xl:w-[64px] 2xl:h-[64px] text-adblue shrink-0', strokeWidth: 1.4 })}
      </div>
      <span className="mt-auto flex items-center gap-2 bg-grey1 px-4 2xl:px-6 py-2 2xl:py-3.5 text-[13px] 2xl:text-[15px] font-medium text-ink group-hover:bg-adred group-hover:text-white transition-colors">
        <ExternalLink className="w-3.5 h-3.5 2xl:w-5 2xl:h-5 text-adred group-hover:text-white" /> Start Learning
      </span>
    </Link>
  );
}

function PlayButton({ onClick, label, small = false }: { onClick: () => void; label: string; small?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`group shrink-0 rounded-full border-[3px] border-adred bg-white/90 flex items-center justify-center text-adred shadow-soft hover:scale-105 hover:bg-white transition-transform ${small ? 'w-20 h-20' : 'w-32 h-32 2xl:w-[146px] 2xl:h-[146px] !border-[7px] 2xl:!border-[8px] !bg-transparent !shadow-none'}`}
    >
      <Play className={`${small ? 'w-8 h-8' : 'w-14 h-14 2xl:w-[68px] 2xl:h-[68px]'} ml-1.5`} strokeWidth={small ? 2 : 2.4} />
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
      <img src={p.logo} alt={p.name} loading="lazy" className="max-h-12 2xl:max-h-14 max-w-full w-auto object-contain" />
    );
    return (
      <div key={key} className="h-20 w-44 2xl:h-[90px] 2xl:w-[200px] shrink-0 rounded-md bg-white border border-grey3/60 flex items-center justify-center px-4" title={p.name}>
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
    <section id="partners" className="bg-grey2 py-14 2xl:py-24 border-y border-grey3/60">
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
      <div className="absolute inset-x-0 top-0 h-[42%] bg-grey1" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-[58%] bg-adblue" aria-hidden />
      <div className={`${WRAP} relative py-10 2xl:pt-12 2xl:pb-[88px]`}>
        <p className={`text-sm 2xl:text-[17px] mb-3 2xl:mb-4 ${BODY}`}>Offer of the month</p>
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
    <section id="testimonials" className="bg-grey2 py-16 lg:py-20 2xl:py-24 scroll-mt-20">
      <div className={WRAP}>
        <SectionHead eyebrow="Testimonial" blue="Learners" red="Experience" text="Stories from learners who built their skills and careers with ADSIGN." />
        <div className={`mt-10 ${cards.length > 3 ? 'flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 sm:mx-0 sm:px-0' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 2xl:gap-6'}`}>
          {cards.map((t, i) => <TestimonialCard key={t.id} t={t} blue={i % 3 === 1} onPlay={() => onPlay(t)} wide={cards.length > 3} />)}
        </div>
        {total > items.length && items.length > 0 && (
          <div className="mt-8 text-center">
            <Link href="/testimonials" className="inline-flex items-center gap-1.5 h-11 2xl:h-[52px] px-7 2xl:px-9 2xl:text-[18px] rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              <Plus className="w-4 h-4" /> View All Stories
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

/** What a testimonial's YouTube button opens: the video story, or the photo with the learner's words until a video is added. */
export function testimonialMedia(t: HomeContent['testimonials'][number]): Media {
  return t.videoUrl ? { title: `${t.name}'s story`, videoUrl: t.videoUrl } : { title: `${t.name}: “${t.quote}”`, imageUrl: t.photo };
}

export function TestimonialCard({ t, blue, onPlay, wide = false }: { t: HomeContent['testimonials'][number]; blue: boolean; onPlay: () => void; wide?: boolean }) {
  const [first, ...rest] = t.name.split(' ');
  return (
    // With a video story, the whole card opens it in the pop-up (vertical reels play upright); the YouTube button marks it.
    // Square card (client); clip-path rounds the corners instead of overflow-hidden, so a long quote makes the card a
    // little taller rather than being cut off.
    <article
      data-reveal
      onClick={t.videoUrl ? onPlay : undefined}
      className={`relative aspect-square rounded-xl [clip-path:inset(0_round_0.75rem)] p-5 2xl:p-6 flex flex-col text-white shadow-lift ${blue ? 'bg-adblue' : 'bg-[#3a3a3a]'} ${wide ? 'snap-start shrink-0 w-[84%] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]' : ''} ${t.videoUrl ? 'group cursor-pointer' : ''}`}
    >
      <p className="relative z-10 text-[14px] sm:text-[13px] 2xl:text-[16px] leading-snug text-white/90">“{t.quote}”</p>
      <p className="relative z-10 mt-4 font-display font-extrabold text-[32px] 2xl:text-[44px] leading-none">{first}</p>
      {rest.length > 0 && <p className="relative z-10 font-display font-extrabold text-[26px] 2xl:text-[38px] leading-[0.95]">{rest.join(' ')}</p>}
      {(t.program || t.year) && (
        <p className="relative z-10 mt-3 2xl:mt-5 max-w-[50%] sm:max-w-[48%] text-[13px] 2xl:text-[18px] font-bold leading-snug">
          {t.program}
          {t.year && <span className="block">{t.year}</span>}
        </p>
      )}
      {t.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={t.photo} alt={t.name} loading="lazy" className="absolute right-0 bottom-0 h-[61%] max-w-[50%] object-contain object-right-bottom" />
      ) : (
        <span className="absolute -right-4 -bottom-4 w-32 h-32 rounded-full bg-white/10 flex items-center justify-center font-display font-extrabold text-4xl text-white/60" aria-hidden>
          {first.charAt(0)}
          {rest[0]?.charAt(0)}
        </span>
      )}
      {/* Template: the YouTube button is on every card. With a video it plays the story; until one is added it opens the learner's photo and words. */}
      {(t.videoUrl || t.photo) && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPlay();
          }}
          aria-label={t.videoUrl ? `Watch ${t.name}'s story` : `Open ${t.name}'s story`}
          className="relative z-10 mt-auto self-start inline-flex w-11 h-8 2xl:w-[52px] 2xl:h-9 rounded-[10px] bg-[#ff0000] items-center justify-center shadow-md group-hover:scale-110 transition-transform"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 2xl:w-5 2xl:h-5 fill-white" aria-hidden>
            <path d="M8 5.5v13l10.5-6.5z" />
          </svg>
        </button>
      )}
    </article>
  );
}

// A website project shows the link mark (client asked for it) and opens the site in a new tab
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
      {/* Template: a clear play button on videos, a plain picture / link mark on the others */}
      {c.type === 'video' ? (
        <span aria-hidden className="absolute right-3 bottom-3 2xl:right-4 2xl:bottom-4 w-11 h-11 2xl:w-14 2xl:h-14 rounded-full bg-white/95 shadow-lift flex items-center justify-center text-ink transition-transform group-hover:scale-110">
          <Play className="w-5 h-5 2xl:w-6 2xl:h-6 ml-0.5 fill-current" />
        </span>
      ) : (
        <span aria-hidden className="absolute right-3 bottom-3 2xl:right-4 2xl:bottom-4 text-white [filter:drop-shadow(0_1px_3px_rgba(0,0,0,.6))]">
          <Icon className="w-6 h-6 2xl:w-7 2xl:h-7" strokeWidth={1.8} />
        </span>
      )}
    </>
  );
  const cls = `group relative block overflow-hidden rounded-md bg-grey1 ${className || ''}`;
  if (c.type === 'link') {
    return (
      <a data-reveal="wipe" href={c.url} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`${label} (opens in a new tab)`}>
        {inner}
      </a>
    );
  }
  return (
    <button data-reveal="wipe" onClick={() => onOpen(c.type === 'video' ? { title: label, videoUrl: c.url } : { title: label, imageUrl: c.image })} className={cls} aria-label={`Open ${label}`}>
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
    <section id="showcase" className="py-16 lg:py-20 2xl:py-24 scroll-mt-20">
      <div className={WRAP}>
        <SectionHead eyebrow="Portfolio" blue="Student" red="Project Showcase" text="Work our students create during their courses: illustrations, photography, video and design." />
        <div className="mt-10 2xl:mt-12 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 2xl:gap-5">
          {items.map((c, i) => <CreativeTile key={c.id} c={c} className={shape(i)} onOpen={onOpen} />)}
        </div>
        <div className="mt-8 text-center">
          <Link href="/creatives" className="inline-flex items-center gap-1.5 h-11 2xl:h-[52px] px-7 2xl:px-9 2xl:text-[18px] rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
            <Plus className="w-4 h-4" /> View All Creatives
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Popular courses in one sideways-scrolling row (three at a time on laptops, two on tablets, one on phones). */
function PopularCarousel({ courses }: { courses: ReturnType<typeof useCatalog> }) {
  if (!courses) {
    return (
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3].map((n) => <CourseCardSkeleton key={n} />)}
      </div>
    );
  }
  if (courses.length === 0) {
    // No courses: the catalogue is empty, or the server could not be reached and there is no earlier copy
    // (see /api/v1/health). The list keeps retrying in the background and appears by itself.
    return (
      <div className="mt-8 rounded-lg border border-dashed border-grey3 bg-grey2 px-6 py-10 text-center">
        <BookOpen className="w-9 h-9 mx-auto text-adblue" strokeWidth={1.5} />
        <p className="mt-3 font-bold text-ink">{catalogFailed() ? 'Courses could not be loaded right now' : 'New courses are being added'}</p>
        <p className="mt-1 text-sm text-ink/70">
          {catalogFailed() ? 'A temporary connection problem. The page keeps trying again by itself.' : 'Check back soon, or talk to an advisor about the next batch.'}{' '}
          <Link href="/contact?topic=Upcoming%20courses" className="font-semibold text-adblue hover:underline">Talk to an advisor</Link>
        </p>
      </div>
    );
  }
  return <SwipeRow courses={courses.slice(0, 9)} />;
}

/**
 * Cards in one row that scrolls sideways on every screen: swipe on phones and trackpads, drag with the
 * mouse, or use the arrows and dots. Cards snap into place; the dots follow the scroll.
 */
function SwipeRow({ courses }: { courses: NonNullable<ReturnType<typeof useCatalog>> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [stops, setStops] = useState(courses.length);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  const step = () => {
    const el = ref.current;
    const first = el?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + parseFloat(getComputedStyle(el!).columnGap || '20') : 1;
  };
  // How many dot positions there are: one per card that can sit at the left edge
  const measure = () => {
    const el = ref.current;
    if (!el) return;
    const perView = Math.max(1, Math.round(el.clientWidth / step()));
    setStops(Math.max(1, courses.length - perView + 1));
    setActive(Math.min(courses.length - 1, Math.round(el.scrollLeft / step())));
  };
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses.length]);

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const target = ((i % stops) + stops) % stops; // past the end wraps round to the start
    el.scrollTo({ left: target * step(), behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  // Mouse drag to scroll (touch and trackpads scroll natively)
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !ref.current) return;
    drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = ref.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    setDragging(false);
    const el = ref.current;
    if (el) go(Math.round(el.scrollLeft / step()));
    // the click that ends a drag must not open the card under the mouse
    const stop = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    window.addEventListener('click', stop, { capture: true, once: true });
    window.setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 50);
  };

  const dots = Math.min(stops, courses.length);
  return (
    <div className="mt-8 relative">
      <div className="-mx-4 sm:-mx-2">
        <div
          ref={ref}
          onScroll={() => setActive(Math.min(dots - 1, Math.round((ref.current?.scrollLeft || 0) / step())))}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          role="region"
          aria-label="Popular courses (scroll sideways for more)"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
          }}
          className={`flex gap-4 sm:gap-5 overflow-x-auto scroll-px-4 sm:scroll-px-2 px-4 sm:px-2 pt-2 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-adblue/40 rounded-xl ${
            dragging ? 'cursor-grabbing snap-none' : 'snap-x snap-mandatory sm:cursor-grab'
          }`}
        >
          {courses.map((c) => (
            <div key={c.id} className="snap-start shrink-0 w-[84%] sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-40px)/3)]">
              <CourseCard course={c} />
            </div>
          ))}
        </div>
      </div>
      {dots > 1 && (
        <>
          <button aria-label="Previous courses" onClick={() => go(active - 1)} className="hidden sm:flex absolute -left-5 top-1/3 z-10 w-10 h-10 rounded-full bg-white shadow-lift items-center justify-center text-adblue hover:bg-adblue hover:text-white transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button aria-label="Next courses" onClick={() => go(active + 1)} className="hidden sm:flex absolute -right-5 top-1/3 z-10 w-10 h-10 rounded-full bg-white shadow-lift items-center justify-center text-adblue hover:bg-adblue hover:text-white transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="mt-4 sm:mt-6 flex justify-center gap-1.5">
            {Array.from({ length: dots }, (_, i) => (
              <button key={i} aria-label={`Show course ${i + 1}`} aria-current={i === active} onClick={() => go(i)} className={`h-1.5 rounded-full transition-all ${i === active ? 'w-8 bg-adred' : 'w-3 bg-grey3'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Plan cards. Each plan is for one category; prices come from Console → Home page → Plan prices. */
export function Plans({ content: initial }: { content?: HomeContent }) {
  const content = useHomeContent(initial);
  const [term, setTerm] = useState<Record<string, 'annual' | 'twoYear'>>({});
  return (
    <section id="plans" className="relative py-16 lg:py-20 2xl:py-24 scroll-mt-20 overflow-hidden border-t border-grey3/60">
      {/* low-poly blue backdrop from the design */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/site/home/plans-lowpoly.webp" alt="" aria-hidden loading="lazy" className="absolute inset-x-0 top-24 lg:top-32 w-full h-[calc(68%-6rem)] lg:h-[calc(66%-8rem)] object-cover [mask-image:linear-gradient(to_bottom,transparent,#000_14%)]" />
      <div className={`${WRAP} relative`}>
        <SectionHead eyebrow="Membership" blue="Choose Your" red="Learning Plan" text="The right learning experience for every stage of your journey." />
        <div className="mt-10 2xl:mt-14 grid grid-cols-1 md:grid-cols-3 gap-5 2xl:gap-7 max-w-5xl 2xl:max-w-[1240px] mx-auto">
          {PLANS.map((p) => {
            const t = term[p.name] || 'annual';
            const std = planPriceFor(content.plans, p.key);
            // A category can have its own price: then the card says "From" the lowest one.
            const special = (content.plans?.byCategory || []).map((r) => r[p.key]?.[t] || 0).filter((n) => n > 0 && n !== std[t]);
            const price = Math.min(std[t], ...special);
            const from = special.length > 0;
            const other = t === 'annual' ? std.twoYear : std.annual;
            return (
              <div key={p.name} data-reveal data-tilt="4" className={`relative rounded-xl bg-white overflow-hidden shadow-lift flex flex-col ${p.highlight ? 'glow-border md:-translate-y-2' : ''}`}>
                <div className={`px-5 pt-4 text-center ${p.highlight ? 'bg-adblue text-white' : 'bg-grey3/70 text-ink'}`}>
                  <h3 className="font-display text-2xl 2xl:text-[34px] font-extrabold">{p.name}</h3>
                  <p className={`text-[11px] 2xl:text-[14px] ${p.highlight ? 'text-white/85' : 'text-slate-400'}`}>{p.tagline}</p>
                  <div className="mt-3 grid grid-cols-2 text-xs 2xl:text-[15px] font-semibold" role="tablist" aria-label={`${p.name} plan length`}>
                    {(['annual', 'twoYear'] as const).map((k) => (
                      <button
                        key={k}
                        role="tab"
                        aria-selected={t === k}
                        onClick={() => setTerm({ ...term, [p.name]: k })}
                        className={`py-2 2xl:py-3 rounded-t-md transition-colors ${t === k ? (p.highlight ? 'bg-white text-adblue' : 'bg-white text-ink') : p.highlight ? 'text-white/70 hover:text-white' : 'text-slate-500 hover:text-ink'}`}
                      >
                        {k === 'annual' ? 'Annual' : '24 Months'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="px-5 pt-5 pb-6 2xl:px-8 2xl:pt-7 2xl:pb-8 flex-1 flex flex-col">
                  <p className="flex items-baseline gap-3">
                    {from && <span className="text-sm 2xl:text-[17px] font-semibold text-slate-500">From</span>}
                    <span key={`${t}-${price}`} className={`num-roll font-display font-extrabold text-4xl 2xl:text-[52px] ${p.highlight ? 'text-adblue' : 'text-ink'}`}>{inr(price)}</span>
                    {!from && <span className="font-display font-bold text-2xl 2xl:text-[32px] text-grey3 line-through decoration-2">{inr(other)}</span>}
                  </p>
                  <p className="text-[11px] 2xl:text-[13px] text-slate-500">{t === 'annual' ? 'per year' : 'for 24 months'}, for one category</p>
                  <p className="mt-4 text-sm 2xl:text-[18px] font-bold text-adblue">{p.heading}</p>
                  <ul className="mt-2 divide-y divide-grey3/70 text-[13px] 2xl:text-[16px] text-ink/75 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 py-2 2xl:py-3">
                        <CheckCircle2 className="w-3.5 h-3.5 text-adblue shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/subscribe?plan=${encodeURIComponent(p.name.toLowerCase())}&term=${t === 'annual' ? '12' : '24'}`}
                    className={`btn-shine mt-5 inline-flex items-center justify-center gap-1.5 h-11 2xl:h-14 2xl:text-[18px] rounded-md font-button font-bold transition-all ${p.highlight ? 'bg-adblue text-white hover:brightness-110' : 'border border-adblue text-adblue hover:bg-adblue hover:text-white'}`}
                  >
                    {p.name === 'Master' && <Crown className="w-4 h-4" />} Choose {p.name}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        {/* Client: the policy link must be easy to see, not small print */}
        <div className="mt-6 2xl:mt-8 max-w-5xl 2xl:max-w-[1240px] mx-auto flex justify-center sm:justify-end">
          <SubscriptionPolicyLink
            className="inline-flex items-center gap-2 rounded-full border-2 border-adred bg-white px-5 py-2.5 2xl:px-6 2xl:py-3 text-sm sm:text-base 2xl:text-[18px] font-button font-bold text-adred shadow-card hover:bg-adred hover:text-white transition-colors"
          >
            <FileText className="w-4 h-4 2xl:w-5 2xl:h-5" /> Read the Subscription Policy <ChevronRight className="w-4 h-4" />
          </SubscriptionPolicyLink>
        </div>
      </div>
    </section>
  );
}

/** Bright "start free" band: says how many courses are free, names them, and leads to the free list. */
function FreeSpotlight({ courses }: { courses: { slug: string; title: string }[] }) {
  const one = courses.length === 1;
  return (
    <div data-reveal className="sheen relative mt-8 2xl:mt-10 mb-2 overflow-hidden rounded-xl bg-gradient-to-r from-adred via-[#d62a14] to-[#e0452a] text-white shadow-lift">
      {/* soft circles for depth */}
      <span className="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-white/10" aria-hidden />
      <span className="absolute -bottom-20 left-1/3 w-64 h-64 rounded-full bg-white/[0.07]" aria-hidden />
      <div className="relative flex flex-col lg:flex-row lg:items-center gap-5 lg:gap-8 p-5 sm:p-6 2xl:px-10 2xl:py-8">
        <span className="hidden sm:flex shrink-0 w-16 h-16 2xl:w-20 2xl:h-20 rounded-2xl bg-white text-adred items-center justify-center shadow-md rotate-[-6deg]">
          <Gift className="wiggle w-8 h-8 2xl:w-10 2xl:h-10" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] 2xl:text-[13px] font-bold uppercase tracking-wider">
            <span className="relative flex w-2 h-2" aria-hidden>
              <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-70 animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-white" />
            </span>
            Start for free · No payment
          </p>
          <h3 className="mt-2 font-display text-[22px] sm:text-[28px] 2xl:text-[36px] font-extrabold leading-tight">
            {one ? 'Try a course free today' : `Try ${courses.length} courses free today`}
          </h3>
          <p className="mt-1 text-sm 2xl:text-[17px] text-white/90 max-w-2xl">
            Real video lessons from our trainers, at no cost. Create your free account in a minute and start learning now.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {courses.slice(0, 3).map((c) => (
              <Link
                key={c.slug}
                href={`/courses/${c.slug}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 hover:bg-white hover:text-adred px-3 py-1.5 text-xs 2xl:text-[14px] font-semibold transition-colors"
              >
                <PlayCircle className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{c.title}</span>
              </Link>
            ))}
            {courses.length > 3 && <span className="inline-flex items-center px-2 text-xs font-semibold text-white/85">+{courses.length - 3} more</span>}
          </div>
        </div>
        <Link
          href={one ? `/courses/${courses[0].slug}` : '/courses?price=free'}
          className="btn-shine shrink-0 inline-flex items-center justify-center gap-2 h-12 2xl:h-[58px] px-7 2xl:px-9 rounded-md bg-white text-adred font-button font-extrabold text-base 2xl:text-[19px] shadow-md hover:scale-[1.03] transition-transform"
        >
          Start Learning Free <ChevronRight className="w-5 h-5" />
        </Link>
      </div>
    </div>
  );
}

/** Schedule row from the design: picture | category, "Live", title, summary, mode and place | date block, More Details, Book Your Seat. */
function ScheduleCard({
  image,
  tag,
  live,
  title,
  text,
  mode,
  place,
  startsAt,
  endsAt,
  href,
}: {
  image?: string | null;
  tag: string;
  live: boolean;
  title: string;
  text: string;
  mode: string;
  place?: string | null;
  startsAt: string;
  endsAt: string;
  href: string;
}) {
  const d = new Date(startsAt);
  const time = (x: Date) => x.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr_150px] xl:grid-cols-[230px_1fr_200px] 2xl:grid-cols-[280px_1fr_216px] gap-4 2xl:gap-6 rounded-lg bg-grey2 border border-grey3/70 p-3 2xl:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
      <div className="aspect-[2/1] sm:aspect-auto sm:min-h-[150px] 2xl:min-h-[260px] rounded-md overflow-hidden bg-adblue">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" loading="lazy" className="w-full h-full object-cover" />
        )}
      </div>
      <div className="min-w-0 py-1 flex flex-col">
        <p className="flex items-center gap-2 text-[11px] 2xl:text-[14px]">
          <span className="rounded-full bg-adblue px-2.5 2xl:px-4 py-0.5 font-semibold text-white truncate">{tag}</span>
          {live && <span className="font-bold text-adred 2xl:text-[19px]">Live</span>}
          {/* Phones: the mode sits here instead of the strip below */}
          <span className="sm:hidden ml-auto inline-flex items-center gap-1 text-ink/70">{mode === 'Online' ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />} {mode}</span>
        </p>
        <h3 className="mt-2 font-display text-lg xl:text-[22px] 2xl:text-[27px] font-bold leading-tight text-ink line-clamp-2">{title}</h3>
        <p className="mt-1 2xl:mt-2 text-xs 2xl:text-[16px] text-slate-500 line-clamp-2 sm:line-clamp-3">{text}</p>
        {place && <p className="sm:hidden mt-1 text-xs text-ink/70">Live from: {place}</p>}
        <div className="hidden sm:block mt-auto pt-3">
          <p className="flex flex-wrap gap-x-10 gap-y-1 rounded-t-md bg-white px-4 py-2 2xl:py-3 text-xs 2xl:text-[18px] text-ink/85 shadow-[0_-2px_8px_rgba(15,23,42,0.05)]">
            <span className="inline-flex items-center gap-1.5">{mode === 'Online' ? <Video className="w-3.5 h-3.5 2xl:w-4 2xl:h-4" /> : <MapPin className="w-3.5 h-3.5 2xl:w-4 2xl:h-4" />} {mode}</span>
            {place && <span>Live from: {place}</span>}
          </p>
          <span className="block h-1.5 rounded-b bg-adblue" aria-hidden />
        </div>
      </div>
      <div className="grid grid-cols-[auto_1fr] sm:flex sm:flex-col items-center gap-x-4 gap-y-3 sm:gap-2 sm:justify-center border-t border-grey3 pt-3 sm:pt-0 sm:border-t-0 sm:border-l sm:pl-4">
        <div className="rounded-md bg-adblue text-white text-center px-4 py-2 2xl:py-3 min-w-[96px] sm:min-w-0 sm:w-full">
          <p className="font-display font-extrabold text-4xl 2xl:text-[80px] leading-none">{d.toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'Asia/Kolkata' })}</p>
          <p className="text-sm 2xl:text-[26px] font-semibold">{d.toLocaleDateString('en-IN', { month: 'long', timeZone: 'Asia/Kolkata' })}</p>
        </div>
        <div className="space-y-0.5 text-[13px] sm:text-[11px] 2xl:text-[16px] text-ink/80 sm:text-center">
          <p className="inline-flex items-center gap-1 font-semibold text-adblue"><Clock3 className="w-3 h-3 2xl:w-4 2xl:h-4" /> {time(d)} – {time(new Date(endsAt))}</p>
          <p className="flex sm:justify-center items-center gap-1"><CalendarDays className="w-3 h-3 2xl:w-4 2xl:h-4" /> {d.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' })}</p>
          <Link href={href} className="mt-1 inline-block font-medium text-ink hover:text-adblue hover:underline">More Details</Link>
        </div>
        <Link href={href} className="col-span-2 w-full inline-flex items-center justify-center h-10 2xl:h-[52px] px-4 rounded-md bg-adblue text-white text-sm 2xl:text-[18px] font-button font-bold hover:brightness-110">
          Book Your Seat
        </Link>
      </div>
    </div>
  );
}

const eventCard = (e: PublicEvent) => (
  <ScheduleCard
    key={e.id}
    image={e.coverImage}
    tag={e.typeLabel}
    live={e.mode !== 'OFFLINE'}
    title={e.title}
    text={e.summary}
    mode={e.mode === 'ONLINE' ? 'Online' : e.mode === 'HYBRID' ? 'In person + online' : 'In person'}
    place={e.mode === 'ONLINE' ? null : e.venue}
    startsAt={e.startsAt}
    endsAt={e.endsAt}
    href={`/events/${e.slug}`}
  />
);

const sessionCard = (s: UpcomingSession) => (
  <ScheduleCard
    key={s.id}
    image={s.course.thumbnail}
    tag={s.course.category}
    live
    title={s.title}
    text={`${s.course.title}${s.course.instructor?.name ? ` · with ${s.course.instructor.name}` : ''} · ${s.batchName}`}
    mode="Online"
    startsAt={s.startsAt}
    endsAt={new Date(new Date(s.startsAt).getTime() + s.durationMinutes * 60000).toISOString()}
    href={`/courses/${s.course.slug}`}
  />
);

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <ul className="divide-y divide-grey3">
      {FAQS.map((f, i) => (
        <li key={f.q}>
          <button
            onClick={() => setOpen(open === i ? -1 : i)}
            aria-expanded={open === i}
            className="w-full flex items-center justify-between gap-4 py-4 2xl:py-5 text-left text-sm 2xl:text-[18px] font-bold text-adblue"
          >
            {f.q}
            <Plus className={`w-4 h-4 shrink-0 transition-transform duration-300 ${open === i ? 'rotate-[135deg] text-adred' : ''}`} />
          </button>
          <div className="accordion-panel" data-open={open === i} aria-hidden={open !== i}>
            <div>
              <p className="pb-4 -mt-1 text-sm 2xl:text-[16px] leading-relaxed text-ink/75">{f.a}</p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Red instructor panel built from the real public instructor profiles until a photo is added. */
function InstructorsGraphic({ instructors }: { instructors: PublicInstructor[] }) {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(135deg,#c11001_0%,#9c0d01_100%)] p-8 flex items-center justify-center" aria-hidden>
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

