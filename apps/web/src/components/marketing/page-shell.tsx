import React from 'react';

/**
 * The page layout from the Courses page, shared by every public page so they all look the same:
 * a photo banner with a small line, a big white heading and a short text (centred), and a white
 * card that overlaps the bottom of the banner. Heights, gaps and the overlap match the Courses
 * page exactly; change them here and every page follows.
 */
export function PageHero({
  eyebrow,
  title,
  text,
  children,
  image = '/site/courses/hero-bg.webp',
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  text?: React.ReactNode;
  /** Extra content under the text, e.g. a search box or buttons */
  children?: React.ReactNode;
  image?: string;
}) {
  return (
    <section data-spotlight className="relative overflow-hidden bg-[#2b2b2b] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover ken-burns" />
      <div className="absolute inset-0 bg-black/25" aria-hidden />
      <BannerLights />
      <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-36 lg:pt-20 lg:pb-44 2xl:pt-[88px] 2xl:pb-[180px] text-center">
        {eyebrow ? <p className="text-sm 2xl:text-[19px] font-medium text-white/90 animate-fade-up">{eyebrow}</p> : null}
        <h1 className="mt-2 font-display text-[32px] sm:text-[48px] lg:text-[52px] 2xl:text-[58px] leading-[1.05] font-extrabold text-white">
          <RisingWords text={title} />
        </h1>
        {text ? <p className="mt-3 text-white/90 max-w-xl 2xl:max-w-[640px] mx-auto text-sm sm:text-base 2xl:text-[19px] animate-fade-up [animation-delay:350ms]">{text}</p> : null}
        {children ? <div className="animate-fade-up [animation-delay:450ms]">{children}</div> : null}
      </div>
    </section>
  );
}

/**
 * The card that overlaps the banner. `bare` drops the white card for content that brings its own
 * cards (e.g. two side-by-side cards), keeping the same width and overlap.
 */
export function PagePanel({
  children,
  id,
  bare = false,
  className = '',
  after = true,
}: {
  children: React.ReactNode;
  id?: string;
  bare?: boolean;
  className?: string;
  /** Space under the card before the next section or the footer */
  after?: boolean;
}) {
  return (
    <section id={id} className={`relative flex-1 scroll-mt-24 ${after ? 'pb-14 2xl:pb-20' : ''}`}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-0 -mt-28 lg:-mt-32 2xl:-mt-[90px] relative z-10">
        {bare ? (
          <div className="animate-fade-up [animation-delay:150ms]">{children}</div>
        ) : (
          <div className={`rounded-xl bg-white shadow-lift border-b-[6px] 2xl:border-b-[10px] border-adblue p-4 sm:p-6 lg:p-8 2xl:px-20 2xl:pt-16 2xl:pb-20 animate-fade-up [animation-delay:150ms] ${className}`}>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * A heading whose words rise in one after another. Screen readers and search engines read the
 * plain heading; non-text titles are shown as they are.
 */
export function RisingWords({ text, delay = 80, start = 120 }: { text: React.ReactNode; delay?: number; start?: number }) {
  if (typeof text !== 'string') return <>{text}</>;
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <React.Fragment key={i}>
            <span className="word-rise" style={{ animationDelay: `${start + i * delay}ms` }}>{w}</span>
            {i < words.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </span>
    </>
  );
}

/** Floating brand-colour glows, rising sparks and a pointer spotlight for dark banners (decorative). */
export function BannerLights() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      <span className="orb w-72 h-72 bg-adblue -left-16 top-6" />
      <span className="orb orb-b w-80 h-80 bg-adred right-[-60px] -top-10" />
      <span className="orb orb-c w-64 h-64 bg-[#0077BF] left-1/2 bottom-[-80px]" />
      {SPARKS.map(([left, delay, size], i) => (
        <span key={i} className="spark" style={{ left: `${left}%`, animationDelay: `${delay}s`, width: size, height: size }} />
      ))}
      <span className="spotlight" />
    </div>
  );
}

// [left %, delay s, size px]: fixed values so the server and browser draw the same thing
const SPARKS: [number, number, number][] = [
  [8, 0, 5], [18, -3.5, 4], [29, -6.2, 6], [41, -1.4, 4], [53, -7.8, 5], [64, -2.6, 6], [76, -5.1, 4], [87, -8.4, 5], [95, -4.2, 4],
];
