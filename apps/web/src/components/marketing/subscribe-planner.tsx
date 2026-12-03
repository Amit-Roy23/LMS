'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BookCopy, Users, Clock3, Hammer, CheckCircle2, ChevronDown, ChevronRight, X } from 'lucide-react';
import { CourseCard } from '../course/course-card';
import { useCatalog, categoriesOf, catalogFailed } from '../../lib/catalog';
import { PLANS } from '../../lib/home-content';

const PERKS: [React.ElementType, string, string][] = [
  [BookCopy, 'Multiple Courses,', 'One Subscription'],
  [Users, 'Expert-Led Content', 'Learn from Professionals'],
  [Clock3, 'Flexible Learning', 'Learn at Your Own Pace'],
  [Hammer, 'Practical Projects', 'Learn by Doing'],
];
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/**
 * Subscription planner from the client's design: choose a category and a plan, see the features,
 * the price for 12 or 24 months and every course included, then send it to admissions.
 */
export function SubscribePlanner() {
  const sp = useSearchParams() ?? new URLSearchParams();
  const catalog = useCatalog();
  const categories = useMemo(() => categoriesOf(catalog || []), [catalog]);
  const planFromUrl = PLANS.findIndex((p) => p.name.toLowerCase() === (sp.get('plan') || '').toLowerCase());
  const [planIdx, setPlanIdx] = useState(planFromUrl >= 0 ? planFromUrl : 0);
  const [months, setMonths] = useState<12 | 24>(sp.get('term') === '24' ? 24 : 12);
  const [picked, setPicked] = useState<string | null>(sp.get('category'));
  const [showCourses, setShowCourses] = useState(true);
  const [catsOpen, setCatsOpen] = useState(true);

  const plan = PLANS[planIdx];
  const category = picked && categories.some((c) => c.name === picked) ? picked : categories[0]?.name || null;
  const allAccess = plan.name === 'Master';
  const included = (catalog || []).filter((c) => allAccess || c.category === category);
  const price = months === 12 ? plan.annual : plan.twoYear;
  const selection = `${plan.name} (${months} months)${allAccess ? ', all categories' : category ? `, ${category}` : ''}`;

  return (
    <div className="bg-white">
      <div className="max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 -mt-28 lg:-mt-20 2xl:-mt-[115px] relative grid grid-cols-1 lg:grid-cols-[260px_1fr] 2xl:grid-cols-[295px_1fr] gap-6 lg:gap-8 2xl:gap-5 items-start pb-16 2xl:pb-24">
        {/* Categories */}
        <aside className="rounded-xl bg-white border border-grey3 shadow-[0_8px_24px_rgba(15,23,42,0.12)] p-3 2xl:p-4 lg:mt-[92px] 2xl:mt-0 lg:row-span-2">
          <button
            onClick={() => setCatsOpen((o) => !o)}
            aria-expanded={catsOpen}
            className="w-full flex items-center gap-2 h-10 2xl:h-11 px-3 rounded-md bg-adblue text-white text-sm 2xl:text-[14px] font-bold"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${catsOpen ? '' : '-rotate-90'}`} /> Choose Categories
          </button>
          {catsOpen && (
            <div className="mt-2 space-y-1.5" role="radiogroup" aria-label="Category">
              {catalog === null ? (
                [1, 2, 3, 4].map((n) => <div key={n} className="h-9 rounded-md skeleton" />)
              ) : categories.length === 0 ? (
                <p className="px-2 py-3 text-sm text-ink/70">{catalogFailed() ? 'Categories could not be loaded. Please refresh.' : 'Categories appear when courses are published.'}</p>
              ) : (
                categories.map((c) => {
                  const on = !allAccess && c.name === category;
                  return (
                    <label
                      key={c.name}
                      className={`flex items-center gap-2.5 h-10 2xl:h-11 px-3 rounded-md border text-[13px] 2xl:text-[14px] font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08)] cursor-pointer transition-colors ${on ? 'border-adblue bg-adblue/5 text-adblue' : 'border-grey3 text-ink hover:border-adblue'} ${allAccess ? 'opacity-60' : ''}`}
                    >
                      <input type="radio" name="category" className="w-4 h-4 accent-[#0064AE]" checked={on || allAccess} disabled={allAccess} onChange={() => setPicked(c.name)} />
                      <span className="truncate">{c.name}</span>
                      <span className="ml-auto text-[11px] text-ink/60">{c.count}</span>
                    </label>
                  );
                })
              )}
              {allAccess && <p className="px-2 pt-1 text-xs text-ink/70">The Master plan includes every category.</p>}
            </div>
          )}
        </aside>

        {/* Perks strip */}
        <div className="rounded-lg bg-white border border-grey3 shadow-[0_8px_24px_rgba(15,23,42,0.12)] grid grid-cols-2 sm:grid-cols-4 overflow-hidden">
          {PERKS.map(([Icon, a, b], i) => (
            <div key={a} className={`flex flex-col items-center justify-center text-center gap-1 px-2 py-3 2xl:py-4 ${i === 0 ? 'bg-adblue text-white m-1.5 rounded-md' : 'border-l border-grey3 first:border-l-0'}`}>
              <Icon className="w-6 h-6 2xl:w-7 2xl:h-7" strokeWidth={1.6} />
              <p className="text-[13px] 2xl:text-[16px] font-bold leading-tight">{a}</p>
              <p className={`text-[11px] 2xl:text-[13px] leading-tight ${i === 0 ? 'text-white/85' : 'text-adblue'}`}>{b}</p>
            </div>
          ))}
        </div>

        <div className="min-w-0 space-y-6">
          {/* Plan tabs */}
          <div>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Plan">
              {PLANS.map((p, i) => (
                <button
                  key={p.name}
                  role="tab"
                  aria-selected={i === planIdx}
                  onClick={() => setPlanIdx(i)}
                  className={`h-11 2xl:h-12 px-5 2xl:px-7 rounded-t-md text-sm sm:text-base 2xl:text-[18px] font-bold border border-b-0 transition-colors ${i === planIdx ? 'bg-adred text-white border-adred' : 'bg-white text-adblue border-grey3 hover:text-adred'}`}
                >
                  {p.name} Plan
                </button>
              ))}
            </div>
            <div className="rounded-b-xl rounded-tr-xl overflow-hidden shadow-lift">
              <div className="bg-adblue text-white px-5 sm:px-8 2xl:px-10 py-7 2xl:py-10 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6">
                <div>
                  <p className="text-sm 2xl:text-[16px] text-white/85">You have selected the</p>
                  <p className="font-display font-extrabold text-[28px] sm:text-[34px] 2xl:text-[40px] leading-tight">{allAccess ? 'All categories' : category || 'Choose a category'}</p>
                  <p className="text-sm 2xl:text-[16px]">
                    <span className="font-bold">{plan.name} Package</span> <span className="text-white/85">Enjoy all these features</span>
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-[14px] 2xl:text-[15px]">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-white/90" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="md:w-60 2xl:w-72 flex flex-col justify-center gap-5">
                  <div className="flex gap-5" role="radiogroup" aria-label="Validity">
                    {([12, 24] as const).map((m) => (
                      <label key={m} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="validity" checked={months === m} onChange={() => setMonths(m)} className="w-5 h-5 accent-[#DC290C]" />
                        <span className="leading-tight">
                          <span className="block font-bold 2xl:text-[19px]">{m} Months</span>
                          <span className="block text-[11px] text-white/80">Validity</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <div>
                    <p className="text-sm 2xl:text-[17px] font-semibold">{included.length > 0 ? `${included.length} course${included.length === 1 ? '' : 's'} at` : 'Price'}</p>
                    <p className="font-display font-extrabold text-[44px] 2xl:text-[56px] leading-none">{inr(price)}</p>
                    <p className="mt-1 text-[11px] text-white/80">for {months} months, including access to new courses in {allAccess ? 'every category' : 'this category'}</p>
                  </div>
                </div>
              </div>
              <Link
                href={`/contact?plan=${encodeURIComponent(selection)}`}
                className="flex items-center justify-end gap-1.5 bg-adred text-white px-6 2xl:px-10 h-14 2xl:h-16 text-lg 2xl:text-[21px] font-bold hover:brightness-110"
              >
                Proceed Next <ChevronRight className="w-5 h-5" />
              </Link>
            </div>
            <p className="mt-2 text-xs text-ink/70">
              Proceed Next sends your choice to our admissions team, who confirm the categories and activate your subscription.{' '}
              <Link href="/refund-policy" className="text-adred font-semibold hover:underline">Subscription policy</Link>
            </p>
          </div>

          {/* Included courses */}
          {showCourses ? (
            <section className="rounded-xl border border-grey3 p-5 sm:p-7 2xl:p-9">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-ink 2xl:text-[17px]">Following courses are included</h2>
                <button onClick={() => setShowCourses(false)} aria-label="Hide the course list" className="w-8 h-8 rounded-full text-ink/60 hover:bg-grey1 flex items-center justify-center">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {catalog === null ? (
                <div className="mt-4 space-y-4">{[1, 2].map((n) => <div key={n} className="h-36 rounded-xl skeleton" />)}</div>
              ) : included.length === 0 ? (
                <p className="mt-4 text-sm text-ink/70">Courses for this category are being added. Admissions can tell you what is coming next.</p>
              ) : (
                <div className="mt-4 space-y-4 max-h-[720px] overflow-y-auto pr-1">
                  {included.map((c) => <CourseCard key={c.id} course={c} layout="row" />)}
                </div>
              )}
            </section>
          ) : (
            <button onClick={() => setShowCourses(true)} className="text-sm font-semibold text-adblue hover:underline">
              Show the courses included
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
