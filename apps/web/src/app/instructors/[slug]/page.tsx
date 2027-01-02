import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Navbar } from '../../../components/common/navbar';
import { Footer } from '../../../components/common/footer';
import { ConnectBand } from '../../../components/common/connect-band';
import { CourseCard, formatDurationShort } from '../../../components/course/course-card';
import { EnquiryForm } from '../../../components/marketing/enquiry-form';
import { fetchPublic } from '../../../lib/api';
import { CountUp } from '../../../components/motion/count-up';
import { BannerLights } from '../../../components/marketing/page-shell';
import { SITE_URL } from '../../../lib/site';
import { withSeo } from '../../../lib/site-server';
import {
  Star,
  Users,
  BookOpen,
  MonitorPlay,
  Video,
  FileQuestion,
  Radio,
  ClipboardList,
  QrCode,
  BadgeCheck,
  PlayCircle,
  Trophy,
  CheckCircle2,
  Clock3,
  Linkedin,
  Github,
  Globe,
  Youtube,
  Instagram,
  ChevronRight,
  ThumbsUp,
} from 'lucide-react';

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> };

const SOCIAL_ICONS: Record<string, any> = { linkedin: Linkedin, github: Github, website: Globe, youtube: Youtube, instagram: Instagram, behance: Globe, dribbble: Globe };

interface Profile {
  slug: string;
  name: string;
  avatar?: string | null;
  headline: string;
  bio: string;
  skills: string[];
  experienceYears?: number | null;
  experience?: { role: string; company: string; period: string; summary: string }[];
  achievements?: string[];
  stats?: { courses: number; lessons: number; videos: number; quizzes: number; assignments: number; liveSessions: number; liveMinutes: number };
  socials: Record<string, string>;
  averageRating: number | null;
  reviewsCount: number;
  learners: number;
  courses: any[];
}

async function getInstructor(slug: string) {
  return fetchPublic<Profile>(`/instructors/${slug}`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getInstructor(slug);
  if (!p) return { title: 'Instructor' };
  return withSeo(`instructor:${slug}`, {
    title: `${p.name}, ${p.headline}`,
    description: String(p.bio).slice(0, 160),
    alternates: { canonical: `/instructors/${slug}` },
    openGraph: { type: 'profile', title: p.name, description: p.headline, url: `/instructors/${slug}`, ...(p.avatar ? { images: [{ url: p.avatar, width: 512, height: 512 }] } : {}) },
  });
}

/** First sentence or two of the bio for the banner (the design's short bio), up to about 170 characters. */
function shortBio(bio: string, fallback: string) {
  const text = String(bio || '').replace(/\s+/g, ' ').trim();
  if (!text) return fallback;
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
  let out = '';
  for (const s of sentences) {
    if (out && (out + s).length > 170) break;
    out += s;
  }
  out = out.trim() || text;
  return out.length > 190 ? `${out.slice(0, 187).replace(/\s+\S*$/, '')}…` : out;
}

/** Blue + red two-tone heading from the client design. */
function Heading({ blue, red, sub }: { blue: string; red: string; sub?: string }) {
  return (
    <div>
      <h2 className="font-display font-extrabold text-2xl sm:text-[28px] 2xl:text-[36px] leading-tight text-adblue">
        {blue} <span className="text-adred">{red}</span>
      </h2>
      {sub && <p className="mt-0.5 text-[13px] 2xl:text-[15px] text-slate-500">{sub}</p>}
    </div>
  );
}

export default async function InstructorProfilePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const p = await getInstructor(slug);
  if (!p) notFound();
  const showCourses = tab === 'courses';
  // "Prof. Alex Morgan" -> "Alex": skip titles when addressing the instructor by first name
  const nameParts = p.name.split(/\s+/).filter(Boolean);
  const first = nameParts.find((w) => !/^(prof|dr|mr|mrs|ms|miss|er|sir)\.?$/i.test(w)) || nameParts[0] || p.name;
  const stats = p.stats || { courses: p.courses.length, lessons: 0, videos: 0, quizzes: 0, assignments: 0, liveSessions: 0, liveMinutes: 0 };
  const liveTime = formatDurationShort(stats.liveMinutes * 60) || '—';
  const experience = p.experience || [];
  const achievements = p.achievements || [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: p.name,
    jobTitle: p.headline,
    description: p.bio,
    url: `${SITE_URL}/instructors/${slug}`,
    image: p.avatar ? (p.avatar.startsWith('http') ? p.avatar : `${SITE_URL}${p.avatar}`) : undefined,
    worksFor: { '@type': 'Organization', name: 'ADSIGN Skill Academy' },
    knowsAbout: p.skills,
    award: achievements,
    sameAs: Object.values(p.socials || {}),
  };

  const uploaded: [any, string][] = [
    [MonitorPlay, `${stats.courses} Course${stats.courses === 1 ? '' : 's'}`],
    [Video, `${stats.videos} Video lessons`],
    [FileQuestion, `${stats.quizzes} Quiz sets`],
    [Radio, `${stats.liveSessions} Live sessions`],
    [ClipboardList, stats.assignments ? `${stats.assignments} Assignments` : 'Regular assignments'],
    [QrCode, 'Verifiable certificate with QR code'],
  ];

  const tabClass = (active: boolean) =>
    `inline-flex items-center transition-colors h-10 2xl:h-12 px-6 2xl:px-8 text-[13px] 2xl:text-[15px] font-semibold rounded-t-md border border-b-0 ${
      active ? 'bg-white text-adblue border-grey3 relative top-px' : 'bg-grey2 text-slate-500 border-transparent hover:text-adblue'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      {/* Dark hero with the instructor's photo in the background */}
      <section data-spotlight className="relative overflow-hidden bg-[#141414] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/site/courses/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover ken-burns" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/10" aria-hidden />
        <BannerLights />
        <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 2xl:pt-16 pb-28 lg:pb-[150px] 2xl:pb-[225px]">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] 2xl:text-[15px] text-white/80">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/instructors" className="hover:text-white">Instructor</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-white font-semibold">{showCourses ? 'Courses' : 'Profile'}</span>
          </nav>
          <h1 className="mt-3 2xl:mt-4 font-display font-extrabold text-3xl sm:text-[44px] 2xl:text-[52px] leading-tight animate-fade-up">{p.name}</h1>
          {/* Template: a short bio under the name */}
          <p className="mt-2 2xl:mt-3 max-w-[660px] text-sm sm:text-base 2xl:text-[18px] leading-relaxed text-white/90 animate-fade-up [animation-delay:120ms]">{shortBio(p.bio, p.headline)}</p>
        </div>
      </section>

      <div className="flex-1 bg-[linear-gradient(to_bottom,#fff_0,#fff_calc(100%-200px),#0064AE_calc(100%-200px))] pb-14">
        <div className="max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 -mt-20 lg:-mt-[80px] 2xl:-mt-[115px] relative grid grid-cols-1 lg:grid-cols-[300px_1fr] xl:grid-cols-[340px_1fr] 2xl:grid-cols-[405px_1fr] gap-6 lg:gap-8 2xl:gap-4 items-start">
          {/* Left: photo, mentorship, what they teach, enquiry */}
          <aside className="lg:col-start-1 lg:row-start-1">
            <div className="rounded-xl bg-white border border-grey3 shadow-[0_8px_24px_rgba(15,23,42,0.12)] p-3 2xl:p-5 animate-fade-up [animation-delay:150ms]">
              <div className="group/photo relative aspect-square w-full max-w-[300px] mx-auto lg:max-w-none rounded-lg overflow-hidden bg-grey1">
                {p.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.avatar} alt={p.name} className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover/photo:scale-105" />
                ) : (
                  <span className="w-full h-full flex items-center justify-center bg-adblue text-white font-display font-extrabold text-7xl">{first.charAt(0)}</span>
                )}
                <span aria-hidden className="absolute right-2.5 bottom-2.5 2xl:right-3 2xl:bottom-3 w-11 h-11 2xl:w-14 2xl:h-14 rounded-full bg-white shadow-lift flex items-center justify-center text-adblue animate-float">
                  <ThumbsUp className="w-5 h-5 2xl:w-7 2xl:h-7 fill-current" />
                </span>
              </div>
              <Link
                href={`/contact?topic=${encodeURIComponent(`1-on-1 mentorship with ${p.name}`)}`}
                className="btn-shine mt-3 flex items-center justify-center h-10 2xl:h-12 rounded-md bg-adblue text-white text-sm 2xl:text-[17px] font-button font-bold hover:brightness-110"
              >
                Personal Mentorship Request
              </Link>
              <div className="px-2 pt-4 pb-2">
                <p className="text-[13px] 2xl:text-[16px] font-bold text-adblue">Courses uploaded</p>
                <ul className="mt-2.5 space-y-2">
                  {uploaded.map(([Icon, label]) => (
                    <li key={label} className="flex items-center gap-2.5 text-xs 2xl:text-[14px] text-ink/75">
                      <Icon className="w-4 h-4 2xl:w-5 2xl:h-5 text-ink shrink-0" /> {label}
                    </li>
                  ))}
                </ul>
                {Object.keys(p.socials || {}).length > 0 && (
                  <div className="mt-4 pt-3 border-t border-grey3 flex flex-wrap gap-2">
                    {Object.entries<string>(p.socials).map(([k, url]) => {
                      const Icon = SOCIAL_ICONS[k] || Globe;
                      return (
                        <a
                          key={k}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          aria-label={`${first} on ${k}`}
                          className="w-8 h-8 rounded-full border border-grey3 flex items-center justify-center text-adblue hover:bg-adblue hover:text-white transition-colors"
                        >
                          <Icon className="w-4 h-4" />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

          </aside>

          {/* Right: stats strip, tabs, content */}
          <div className="min-w-0 space-y-8 2xl:space-y-10 lg:col-start-2 lg:row-start-1 lg:row-span-2">
            <div className="rounded-lg bg-white border border-grey3 shadow-[0_8px_24px_rgba(15,23,42,0.12)] grid grid-cols-2 sm:grid-cols-5 overflow-hidden animate-fade-up [animation-delay:200ms]">
              <div className="col-span-2 sm:col-span-1 bg-adblue text-white flex flex-col items-center justify-center gap-1.5 py-4 2xl:py-6 m-2 rounded-md">
                <span className="pulse-ring rounded-full text-white">
                  <BadgeCheck className="w-6 h-6 2xl:w-8 2xl:h-8" />
                </span>
                <p className="mt-0.5 text-sm 2xl:text-[19px] font-bold leading-none">Verified</p>
                <p className="text-[11px] 2xl:text-[13px] leading-tight text-white/85">Instructor</p>
              </div>
              {[
                [p.averageRating != null ? p.averageRating.toFixed(1) : 'New', p.reviewsCount ? `${p.reviewsCount} reviews` : 'Rating', Star],
                [String(p.learners), 'Learners', Users],
                [String(stats.lessons), 'Lessons', BookOpen],
                [liveTime, 'Live sessions', Clock3],
              ].map(([value, label, Icon]: any, i) => (
                <div key={label} className={`group/stat flex flex-col items-center justify-center gap-1.5 text-center py-5 2xl:py-7 px-2 transition-colors duration-300 hover:bg-adblue/5 ${i ? 'sm:border-l border-grey3' : ''} ${i % 2 ? 'border-l sm:border-l' : ''} border-t sm:border-t-0 border-grey3`}>
                  <Icon className={`w-6 h-6 2xl:w-8 2xl:h-8 transition-transform duration-300 group-hover/stat:-translate-y-0.5 group-hover/stat:scale-110 ${i === 0 ? 'text-amber-400 fill-amber-400' : 'text-ink group-hover/stat:text-adblue'}`} />
                  <p className={`mt-0.5 font-bold text-ink leading-none whitespace-nowrap ${String(value).length > 8 ? 'text-sm 2xl:text-[18px]' : 'text-base 2xl:text-[22px]'}`}>
                    <CountUp value={String(value)} />
                  </p>
                  <p className="text-[11px] 2xl:text-[13px] leading-tight text-adblue">{label}</p>
                </div>
              ))}
            </div>

            <div>
              <div className="flex gap-1" role="tablist" aria-label="Instructor sections">
                <Link href={`/instructors/${p.slug}`} scroll={false} role="tab" aria-selected={!showCourses} className={tabClass(!showCourses)}>
                  Profile
                </Link>
                <Link href={`/instructors/${p.slug}?tab=courses`} scroll={false} role="tab" aria-selected={showCourses} className={tabClass(showCourses)}>
                  View Courses
                </Link>
              </div>
              <div className="rounded-b-xl rounded-tr-xl bg-white border border-grey3 animate-fade-up [animation-delay:260ms] shadow-[0_8px_24px_rgba(15,23,42,0.10)] p-5 sm:p-7 2xl:p-9 space-y-8 2xl:space-y-10">
                {showCourses ? (
                  <section>
                    <Heading blue="Courses by" red={first} sub="Every course has video lessons, quizzes, mentor-reviewed projects and a verifiable certificate." />
                    {p.courses.length === 0 ? (
                      <p className="mt-5 text-sm text-slate-500">{first} has no published courses yet.</p>
                    ) : (
                      // Template: the list scrolls inside the card, so the page keeps the profile tab's height
                      <div className={`mt-5 space-y-4 ${p.courses.length > 3 ? 'max-h-[780px] 2xl:max-h-[900px] overflow-y-auto pr-2' : ''}`}>
                        {p.courses.map((c: any) => (
                          <CourseCard key={c.id} layout="row" course={{ ...c, instructor: { name: p.name } }} />
                        ))}
                      </div>
                    )}
                  </section>
                ) : (
                  <>
                    <section>
                      <Heading blue="Instructor" red="Bio" sub={[p.headline, p.experienceYears ? `${p.experienceYears}+ years in the industry` : ''].filter(Boolean).join(' · ')} />
                      <p className="mt-3 text-sm 2xl:text-[16px] leading-relaxed text-ink/75 whitespace-pre-line sm:text-justify">{p.bio}</p>
                    </section>

                    {p.skills.length > 0 && (
                      <section>
                        <Heading blue="Core" red="Expertise" sub="Tools and skills taught in the courses." />
                        <div className="mt-3 flex flex-wrap gap-2">
                          {p.skills.map((s) => (
                            <span key={s} className="rounded-full bg-adblue px-3.5 2xl:px-5 py-1 2xl:py-1.5 text-xs 2xl:text-[14px] font-semibold text-white">{s}</span>
                          ))}
                        </div>
                      </section>
                    )}

                    {experience.length > 0 && (
                      <section>
                        <Heading blue="Professional" red="Experience" sub="Where the instructor has worked." />
                        <ol className="mt-3 space-y-2.5">
                          {experience.map((x, i) => (
                            <li key={i} className="flex gap-3 rounded-md border border-grey3 px-4 2xl:px-5 py-3 2xl:py-4">
                              <PlayCircle className="w-4 h-4 2xl:w-5 2xl:h-5 text-adblue shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <p className="text-sm 2xl:text-[17px] font-bold text-adblue">{x.role}</p>
                                <p className="text-xs 2xl:text-[14px] text-ink">{[x.company, x.period].filter(Boolean).join(' · ')}</p>
                                {x.summary && <p className="mt-0.5 text-xs 2xl:text-[14px] text-slate-500">{x.summary}</p>}
                              </div>
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}

                    {achievements.length > 0 && (
                      <section className="flex items-center gap-4 rounded-md border border-grey3 bg-grey2 px-4 py-3">
                        <Trophy className="w-9 h-9 text-adblue shrink-0" />
                        <div className="border-l border-grey3 pl-4">
                          <p className="font-bold text-adblue 2xl:text-[19px]">Achievements</p>
                          <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                            {achievements.map((a) => (
                              <li key={a} className="flex items-center gap-1.5 text-xs 2xl:text-[14px] text-slate-500">
                                <CheckCircle2 className="w-3.5 h-3.5 text-adblue" /> {a}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
            <div id="enquire" className="lg:col-start-1 lg:row-start-2 rounded-xl bg-white border border-grey3 shadow-[0_8px_24px_rgba(15,23,42,0.08)] p-4 2xl:p-6 scroll-mt-24">
            <p className="font-bold text-ink text-sm 2xl:text-[16px]">Questions about {first}&apos;s courses?</p>
            <p className="text-xs text-slate-500 mb-3">Leave your number and an advisor will call you.</p>
            <EnquiryForm source="INSTRUCTOR_PAGE" campaign={`instructor:${p.slug}`} initialMessage={`I have a question about ${p.name}'s courses.`} compact />
          </div>
        </div>
      </div>

      <ConnectBand message={`Hello ADSIGN, I have a question about ${p.name}'s courses.`} />
      <Footer />
    </div>
  );
}
