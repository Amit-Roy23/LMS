'use client';

import { mixFreeAndPaid } from '../../lib/mix-courses';
import { useTypingPlaceholder } from '../../components/motion/use-typing-placeholder';
import { RisingWords, BannerLights } from '../../components/marketing/page-shell';
import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { CourseCard, CourseCardSkeleton } from '../../components/course/course-card';
import { OfferBanner, Plans } from '../../components/marketing/home-page';
import { useCatalog, categoriesOf, catalogFailed, retryCatalog } from '../../lib/catalog';
import { Search, SearchX, X, ChevronLeft, ChevronRight, ChevronDown, SlidersHorizontal, RefreshCw } from 'lucide-react';

// A category page has no "All levels": it starts at Beginner and shows one level at a time (client walkthrough).
// The course gallery (/courses) keeps "All levels" first.
const LEVELS = [
  ['BEGINNER', 'Beginner'],
  ['INTERMEDIATE', 'Intermediate'],
  ['ADVANCED', 'Advanced'],
] as const;
const GALLERY_LEVELS = [['', 'All levels'], ...LEVELS] as const;
const PER_PAGE = 9;

export default function CoursesPage() {
  return (
    <Suspense fallback={null}>
      <Catalogue />
    </Suspense>
  );
}

/**
 * Course catalogue from the client design. Filters live in the address, so a filtered list can be
 * shared or linked from an ad or a menu. Two ways in:
 * - Category page (?category=X, from a category tile, the Categories menu or the All Categories page):
 *   one category at a time (radio buttons) and one level at a time, starting at Beginner.
 * - Course gallery (/courses, the Courses menu, a search, the free demo list): every course, category
 *   check boxes (?cats=a,b) and an "All levels" tab first.
 */
function Catalogue() {
  const router = useRouter();
  const pathname = usePathname() || '/courses';
  const params = useSearchParams() ?? new URLSearchParams();
  const catalog = useCatalog();
  // Search hint that types real category names, e.g. Search “Graphic Design”
  const [searchFocus, setSearchFocus] = useState(false);
  const hintExamples = useMemo(() => categoriesOf(catalog || []).map((c) => c.name).slice(0, 6), [catalog]);
  // The server could not be reached and there is no earlier copy to show: say so (it keeps retrying)
  const unavailable = catalog !== null && catalog.length === 0 && catalogFailed();
  const [retrying, setRetrying] = useState(false);
  // "Try a Live Demo" opens ?price=free: the free courses act as the demo courses
  // Price filter (client): All / Free / Paid. "Try a Live Demo" opens it on Free. In "All", free and paid
  // courses take turns (see `filtered` below).
  const priceParam = params.get('price');
  const price = priceParam === 'free' || priceParam === 'paid' ? priceParam : '';
  const freeOnly = price === 'free';
  const courses = useMemo(() => {
    if (!catalog) return catalog;
    const list = price === 'free' ? catalog.filter((c) => !c.price) : price === 'paid' ? catalog.filter((c) => !!c.price) : catalog;
    return list;
  }, [catalog, price]);
  const freeTotal = (catalog || []).filter((c) => !c.price).length;
  const paidTotal = (catalog || []).length - freeTotal;
  // Same category order as everywhere else (taken from the whole catalogue), counts for what is shown
  const categories = useMemo(() => {
    const counts = new Map(categoriesOf(courses || []).map((c) => [c.name, c.count]));
    return categoriesOf(catalog || []).filter((c) => counts.has(c.name)).map((c) => ({ name: c.name, count: counts.get(c.name)! }));
  }, [catalog, courses]);

  const q = params.get('q') || '';
  const levelParam = (params.get('level') || '').toUpperCase();
  // Older links may carry several categories (a,b); a category page uses the first one.
  const asked = (params.get('category') || '').split(',')[0].trim();
  const byCategory = !!asked;
  const known = categories.find((c) => c.name.toLowerCase() === asked.toLowerCase())?.name;
  const category = byCategory ? known || (!courses ? asked : categories[0]?.name || '') : '';
  // Gallery: any number of ticked categories; none ticked shows every course
  const ticked = useMemo(() => (params.get('cats') || '').split(',').map((c) => c.trim()).filter(Boolean), [params]);
  const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
  const [query, setQuery] = useState(q);
  const searchHint = useTypingPlaceholder(hintExamples, 'Search by Course / Skills / Categories / Softwares / Application', searchFocus || query.length > 0);
  const [showCats, setShowCats] = useState(false);
  useEffect(() => setQuery(q), [q]);

  const update = (next: Record<string, string | null>, resetPage = true) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    if (resetPage && !('page' in next)) sp.delete('page');
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const pickCategory = (name: string) => {
    update({ category: name });
    setShowCats(false);
  };
  const toggleCategory = (name: string) => {
    const next = ticked.includes(name) ? ticked.filter((c) => c !== name) : [...ticked, name];
    update({ cats: next.join(',') || null });
  };

  // Courses in the chosen category that match the search, before the level is applied (for the level counts)
  const inCategory = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (courses || []).filter((c) => {
      if (byCategory ? category && c.category !== category : ticked.length && !ticked.includes(c.category || '')) return false;
      if (words.length) {
        const text = `${c.title} ${c.description || ''} ${c.category || ''} ${c.instructor?.name || ''}`.toLowerCase();
        if (!words.every((w) => text.includes(w))) return false;
      }
      return true;
    });
  }, [courses, q, category, byCategory, ticked]);
  // A course marked "All levels" belongs under every level tab
  const atLevel = (c: { level?: string | null }, lv: string) => {
    const v = (c.level || '').toUpperCase();
    return v === lv || v === 'ALL_LEVELS';
  };
  const tabs = byCategory ? LEVELS : GALLERY_LEVELS;
  const levelCounts: Record<string, number> = useMemo(
    () => ({ '': inCategory.length, ...Object.fromEntries(LEVELS.map(([v]) => [v, inCategory.filter((c) => atLevel(c, v)).length])) }),
    [inCategory]
  );
  const asksLevel = LEVELS.some(([v]) => v === levelParam);
  // Category page: starts at Beginner, or the first level that has courses. Gallery: all levels.
  const level: string = asksLevel ? levelParam : byCategory ? LEVELS.find(([v]) => levelCounts[v] > 0)?.[0] || 'BEGINNER' : '';
  // Free and paid courses take turns (client), applied after the filters so the visible list always alternates
  const filtered = useMemo(() => mixFreeAndPaid(level ? inCategory.filter((c) => atLevel(c, level)) : inCategory), [inCategory, level]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const hasFilters = !!(q || params.get('level') || params.get('category') || ticked.length || price);
  const levelLabel: string = LEVELS.find(([v]) => v === level)?.[1] || '';
  const otherLevels = tabs.filter(([v]) => v !== level && levelCounts[v] > 0);

  const goPage = (n: number) => {
    update({ page: n > 1 ? String(n) : null }, false);
    document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />

      {/* Hero with search */}
      <section data-spotlight className="relative overflow-hidden bg-[#2b2b2b] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/site/courses/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover ken-burns" />
        <div className="absolute inset-0 bg-black/25" aria-hidden />
        <BannerLights />
        <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-36 lg:pt-20 lg:pb-44 2xl:pt-[88px] 2xl:pb-[180px] text-center animate-fade-up">
          <p className="text-sm 2xl:text-[19px] font-medium text-white/90">{freeOnly ? 'Live demo' : 'Popular programs'}</p>
          <h1 className="mt-2 font-display text-[32px] sm:text-[48px] lg:text-[52px] 2xl:text-[58px] leading-[1.05] font-extrabold text-white">
            <RisingWords key={freeOnly ? 'free' : 'all'} text={freeOnly ? 'Try a course for free' : 'Find the program that fits your goals'} />
          </h1>
          <p className="mt-3 text-white/90 max-w-xl 2xl:max-w-[640px] mx-auto text-sm sm:text-base 2xl:text-[19px]">
            {freeOnly
              ? 'These demo courses are free. Sign up, enrol and start learning straight away, no payment needed.'
              : 'Technology, design and marketing programs with video lessons, projects, mentor reviews and verifiable certificates.'}
          </p>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              // A new search looks across every category; a category can then be picked within the results
              update({ q: query.trim() || null, category: null, cats: null, level: null });
            }}
            className="mt-8 max-w-2xl xl:max-w-[1030px] mx-auto flex items-center gap-2 rounded-lg bg-white p-2 2xl:p-2.5 shadow-lift"
          >
            <Search className="w-6 h-6 2xl:w-9 2xl:h-9 text-slate-400 ml-2 2xl:ml-4 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur={() => setSearchFocus(false)}
              placeholder={searchHint}
              aria-label="Search courses"
              className="flex-1 min-w-0 h-11 2xl:h-[60px] bg-transparent text-sm 2xl:text-[16px] text-ink placeholder:text-slate-500 focus:outline-none"
            />
            <button type="submit" className="btn-shine h-11 2xl:h-[64px] px-5 sm:px-8 2xl:px-12 2xl:text-[21px] rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Catalogue panel overlapping the hero */}
      <section id="catalogue" className="relative scroll-mt-24">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-0 -mt-28 lg:-mt-32 2xl:-mt-[90px] relative z-10">
          <div className="rounded-xl bg-white shadow-lift border-b-[6px] 2xl:border-b-[10px] border-adblue p-4 sm:p-6 lg:p-8 2xl:px-20 2xl:pt-16 2xl:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-[210px_1fr] 2xl:grid-cols-[190px_1fr] gap-6 2xl:gap-5">
              {/* Categories */}
              <aside>
                {/* Client: the price choice sits where the blue "All Categories" heading was (every category is
                    shown by default, so that heading said nothing). */}
                <div className="relative">
                  <select
                    value={price}
                    onChange={(e) => update({ price: e.target.value || null })}
                    aria-label="Show courses"
                    className="w-full appearance-none cursor-pointer rounded-md bg-adblue pl-3 pr-9 py-2.5 2xl:py-3 text-sm 2xl:text-[14px] font-button font-bold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-adblue/40 focus:ring-offset-2"
                  >
                    <option value="" className="bg-white text-ink font-medium">All courses{catalog ? ` (${catalog.length})` : ''}</option>
                    <option value="free" className="bg-white text-ink font-medium">Free courses{catalog ? ` (${freeTotal})` : ''}</option>
                    <option value="paid" className="bg-white text-ink font-medium">Paid courses{catalog ? ` (${paidTotal})` : ''}</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white" aria-hidden />
                </div>
                {/* Phones: the category list folds away under this button */}
                <button
                  type="button"
                  onClick={() => setShowCats((v) => !v)}
                  aria-expanded={showCats}
                  className="lg:hidden mt-2 w-full flex items-center justify-between gap-2 rounded-md border border-adblue px-3 py-2.5 text-sm font-button font-bold text-adblue"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <SlidersHorizontal className="w-4 h-4 shrink-0" /> Categories
                    {category && <span className="font-medium text-ink/70 truncate">· {category}</span>}
                    {ticked.length > 0 && <span className="rounded-full bg-adblue text-white px-1.5 text-[11px]">{ticked.length}</span>}
                  </span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${showCats ? 'rotate-180' : ''}`} />
                </button>
                {byCategory ? (
                  <ul role="radiogroup" aria-label="Course category" className={`mt-2 2xl:mt-3 space-y-1.5 2xl:space-y-2 ${showCats ? 'block' : 'hidden'} lg:block`}>
                    {freeOnly && courses && (
                      <li>
                        <label className={`flex items-center gap-2.5 rounded-md border px-3 py-2 2xl:py-2.5 text-xs 2xl:text-[13px] font-semibold cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-colors ${!category ? 'border-adblue bg-adblue/5 text-adblue' : 'border-grey3 text-ink hover:border-adblue'}`}>
                          <input type="radio" name="category" checked={!category} onChange={() => { update({ category: null }); setShowCats(false); }} className="w-4 h-4 shrink-0 accent-[#0064AE]" />
                          <span className="flex-1">All free courses</span>
                          <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${!category ? 'bg-adblue text-white' : 'bg-grey2 text-slate-500'}`}>{courses.length}</span>
                        </label>
                      </li>
                    )}
                    {(categories.length || unavailable ? categories : Array.from({ length: 6 }, () => null)).map((c, i) =>
                      c ? (
                        <li key={c.name}>
                          <label className={`flex items-center gap-2.5 rounded-md border px-3 py-2 2xl:py-2.5 text-xs 2xl:text-[13px] font-semibold cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-colors ${category === c.name ? 'border-adblue bg-adblue/5 text-adblue' : 'border-grey3 text-ink hover:border-adblue'}`}>
                            <input type="radio" name="category" checked={category === c.name} onChange={() => pickCategory(c.name)} className="w-4 h-4 shrink-0 accent-[#0064AE]" />
                            <span className="flex-1">{c.name}</span>
                            <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${category === c.name ? 'bg-adblue text-white' : 'bg-grey2 text-slate-500'}`} title={`${c.count} course${c.count === 1 ? '' : 's'}`}>
                              {c.count}
                            </span>
                          </label>
                        </li>
                      ) : (
                        <li key={i} className="h-9 rounded-md skeleton" />
                      )
                    )}
                  </ul>
                ) : (
                  <ul aria-label="Course categories" className={`mt-2 2xl:mt-3 space-y-1.5 2xl:space-y-2 ${showCats ? 'block' : 'hidden'} lg:block`}>
                    {(categories.length || unavailable ? categories : Array.from({ length: 6 }, () => null)).map((c, i) =>
                      c ? (
                        <li key={c.name}>
                          <label className={`flex items-center gap-2.5 rounded-md border px-3 py-2 2xl:py-2.5 text-xs 2xl:text-[13px] font-semibold cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-colors ${ticked.includes(c.name) ? 'border-adblue bg-adblue/5 text-adblue' : 'border-grey3 text-ink hover:border-adblue'}`}>
                            <input type="checkbox" checked={ticked.includes(c.name)} onChange={() => toggleCategory(c.name)} className="w-4 h-4 shrink-0 accent-[#0064AE]" />
                            <span className="flex-1">{c.name}</span>
                            <span className="shrink-0 text-[10px] font-medium text-slate-500">{c.count}</span>
                          </label>
                        </li>
                      ) : (
                        <li key={i} className="h-9 rounded-md skeleton" />
                      )
                    )}
                  </ul>
                )}
              </aside>

              {/* Results */}
              <div className="min-w-0">
                {unavailable ? (
                  <div className="rounded-xl border border-dashed border-grey3 py-16 px-4 text-center" role="status">
                    <RefreshCw className={`w-10 h-10 text-adblue mx-auto ${retrying ? 'animate-spin' : ''}`} />
                    <h2 className="mt-4 text-lg font-bold">Courses could not be loaded right now</h2>
                    <p className="mt-1 text-sm text-slate-400">This is a temporary connection problem. The page keeps trying again by itself.</p>
                    <button
                      onClick={() => {
                        setRetrying(true);
                        retryCatalog().finally(() => setRetrying(false));
                      }}
                      disabled={retrying}
                      className="mt-4 h-9 px-4 rounded-md bg-adblue text-white text-sm font-button font-semibold hover:brightness-110 disabled:opacity-60"
                    >
                      {retrying ? 'Trying again…' : 'Try again'}
                    </button>
                  </div>
                ) : (
                <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-slate-400" aria-live="polite">
                    {courses ? (
                      <>
                        <b className="text-ink">{filtered.length}</b> {freeOnly ? 'free ' : price === 'paid' ? 'paid ' : ''}
                        {levelLabel ? `${levelLabel} ` : ''}{filtered.length === 1 ? 'course' : 'courses'}
                        {category ? (
                          <> in <b className="text-ink">{category}</b></>
                        ) : ticked.length ? (
                          <> in <b className="text-ink">{ticked.join(', ')}</b></>
                        ) : q || freeOnly ? (
                          <> in all categories</>
                        ) : null}
                        {q && <> for “<b className="text-ink">{q}</b>”</>}
                      </>
                    ) : (
                      'Loading courses…'
                    )}
                    {hasFilters && (
                      <button
                        onClick={() => {
                          setQuery('');
                          router.replace(freeOnly && (q || params.get('level') || params.get('category') || ticked.length) ? `${pathname}?price=free` : pathname, { scroll: false });
                        }}
                        className="ml-3 inline-flex items-center gap-1 text-xs font-semibold text-adred hover:underline"
                      >
                        <X className="w-3.5 h-3.5" /> Reset
                      </button>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Level">
                    {/* No "All levels" tab (client): on the course gallery every level shows until one is picked,
                        and clicking the picked level again shows every level. A category page always shows one level. */}
                    {LEVELS.map(([value, label]) => (
                      <button
                        key={label}
                        role="tab"
                        aria-selected={level === value}
                        title={!byCategory && level === value ? 'Click again to show every level' : undefined}
                        onClick={() => update({ level: !byCategory && level === value ? null : value })}
                        className={`shrink-0 h-8 px-3 rounded-md text-xs font-button font-semibold transition-colors ${level === value ? 'bg-adblue/10 text-adblue' : 'text-slate-400 hover:text-ink'}`}
                      >
                        {label}
                        {courses && <span className="ml-1 font-medium opacity-70">({levelCounts[value]})</span>}
                      </button>
                    ))}
                  </div>
                  </div>
                </div>

                <div className="mt-5">
                  {!courses ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {[1, 2, 3, 4, 5, 6].map((n) => <CourseCardSkeleton key={n} />)}
                    </div>
                  ) : visible.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-grey3 py-16 text-center">
                      <SearchX className="w-10 h-10 text-slate-500 mx-auto" />
                      {freeOnly && courses && courses.length === 0 ? (
                        <>
                          <h2 className="mt-4 text-lg font-bold">Free demo courses are coming soon</h2>
                          <p className="mt-1 text-sm text-slate-400">Meanwhile, browse every course or talk to an advisor.</p>
                          <button onClick={() => router.replace(pathname, { scroll: false })} className="mt-4 h-9 px-4 rounded-md bg-adblue text-white text-sm font-button font-semibold hover:brightness-110">
                            Browse all courses
                          </button>
                        </>
                      ) : (
                      <>
                      <h2 className="mt-4 text-lg font-bold">
                        No {levelLabel ? `${levelLabel} ` : ''}courses{category ? ` in ${category}` : ticked.length ? ` in ${ticked.join(', ')}` : ''}{q ? ` for “${q}”` : ''} yet
                      </h2>
                      {otherLevels.length > 0 ? (
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          {otherLevels.map(([v, label]) => (
                            <button key={v} onClick={() => update({ level: v || null })} className="h-9 px-4 rounded-md border border-adblue text-adblue text-sm font-button font-semibold hover:bg-adblue hover:text-white">
                              See {label} ({levelCounts[v]})
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-sm text-slate-400">Try another category{q ? ' or a different keyword' : ''}.</p>
                      )}
                      </>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {visible.map((c) => <CourseCard key={c.id} course={c} compact />)}
                    </div>
                  )}
                </div>

                {pages > 1 && (
                  <nav className="mt-8 flex justify-end items-center gap-1.5" aria-label="Pages">
                    <button aria-label="Previous page" disabled={current === 1} onClick={() => goPage(current - 1)} className="w-8 h-8 rounded-md border border-grey3 flex items-center justify-center disabled:opacity-40 hover:border-adblue">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        aria-current={n === current ? 'page' : undefined}
                        onClick={() => goPage(n)}
                        className={`w-8 h-8 rounded-md text-sm font-button font-semibold ${n === current ? 'bg-adred text-white' : 'border border-grey3 hover:border-adblue'}`}
                      >
                        {n}
                      </button>
                    ))}
                    <button aria-label="Next page" disabled={current === pages} onClick={() => goPage(current + 1)} className="w-8 h-8 rounded-md border border-grey3 flex items-center justify-center disabled:opacity-40 hover:border-adblue">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </nav>
                )}
                </>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="h-10 bg-grey1 -mt-1" aria-hidden />
      </section>

      <OfferBanner />
      <Plans />
      <Footer />
    </div>
  );
}
