'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { SubscriptionPolicyLink } from '../legal/subscription-policy-modal';
import { useSearchParams } from 'next/navigation';
import { BookCopy, Users, Clock3, Hammer, CheckCircle2, ChevronDown, ChevronRight, X, FileText } from 'lucide-react';
import { CourseCard } from '../course/course-card';
import { useCatalog, categoriesOf, catalogFailed } from '../../lib/catalog';
import { PLANS } from '../../lib/home-content';
import { useHomeContent } from '../../lib/home-content-client';
import { planPriceFor } from '@academy/shared';

const PERKS: [React.ElementType, string, string][] = [
  [BookCopy, 'Multiple Courses,', 'One Subscription'],
  [Users, 'Expert-Led Content', 'Learn from Professionals'],
  [Clock3, 'Flexible Learning', 'Learn at Your Own Pace'],
  [Hammer, 'Practical Projects', 'Learn by Doing'],
];
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/**
 * Subscription planner (client, video 6): choose ONE category with the radio buttons and a plan.
 * The plan sets the levels: Learner = Beginner, Innovator = Beginner + Intermediate, Master = every
 * level. The list shows every course the plan includes in that category, and the price is the
 * category's price for 12 or 24 months (Console → Home page → Plan prices). Proceed Next sends
 * the choice to admissions.
 */
export function SubscribePlanner() {
  const sp = useSearchParams() ?? new URLSearchParams();
  const catalog = useCatalog();
  const content = useHomeContent();
  const categories = useMemo(() => categoriesOf(catalog || []), [catalog]);
  const planFromUrl = PLANS.findIndex((p) => p.name.toLowerCase() === (sp.get('plan') || '').toLowerCase());
  const [planIdx, setPlanIdx] = useState(planFromUrl >= 0 ? planFromUrl : 0);
  const [months, setMonths] = useState<12 | 24>(sp.get('term') === '24' ? 24 : 12);
  // Older links could carry several categories (?category=a,b): the first one is used.
  const [picked, setPicked] = useState<string>(() => (sp.get('category') || '').split(',')[0].trim());
  const [showCourses, setShowCourses] = useState(true);
  const [catsOpen, setCatsOpen] = useState(true);

  const plan = PLANS[planIdx];
  // One category: the one picked if it exists, otherwise the first category.
  const chosen = categories.find((c) => c.name.toLowerCase() === picked.toLowerCase())?.name || categories[0]?.name || '';
  // A plan unlocks levels: Learner = Beginner, Innovator = Beginner + Intermediate, Master = all.
  const levelOk = (lvl?: string | null) => !plan.levels || !lvl || lvl.toUpperCase() === 'ALL_LEVELS' || plan.levels.includes(lvl.toUpperCase());
  const levelNames = plan.levels ? plan.levels.map((l) => l.charAt(0) + l.slice(1).toLowerCase()) : ['Beginner', 'Intermediate', 'Advanced'];
  const inCategory = (catalog || []).filter((c) => !!chosen && c.category === chosen);
  const included = inCategory.filter((c) => levelOk(c.level));
  const higherLevel = inCategory.length - included.length;
  const prices = planPriceFor(content.plans, plan.key, chosen);
  const price = months === 12 ? prices.annual : prices.twoYear;
  const heading = chosen || 'Choose a category';
  const selection = `${plan.name} (${months} months), ${chosen || 'category to be confirmed'}`;

  return (
    <div className="bg-white">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-0 -mt-28 lg:-mt-32 2xl:-mt-[90px] relative z-10 grid grid-cols-1 lg:grid-cols-[260px_1fr] 2xl:grid-cols-[295px_1fr] gap-6 lg:gap-8 2xl:gap-5 items-start pb-16 2xl:pb-24">
        {/* Categories */}
        <aside className="rounded-xl bg-white border border-grey3 shadow-[0_8px_24px_rgba(15,23,42,0.12)] p-3 2xl:p-4 lg:mt-[92px] 2xl:mt-0 lg:row-span-2">
          <button
            onClick={() => setCatsOpen((o) => !o)}
            aria-expanded={catsOpen}
            className="w-full flex items-center gap-2 h-10 2xl:h-11 px-3 rounded-md bg-adblue text-white text-sm 2xl:text-[14px] font-bold"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${catsOpen ? '' : '-rotate-90'}`} /> Choose a Category
          </button>
          {catsOpen && (
            <div className="mt-2 space-y-1.5" role="radiogroup" aria-label="Category">
              {categories.length > 0 && <p className="px-1 pb-1 text-xs text-ink/70">Choose one category. The plan includes its {levelNames.join(' + ').toLowerCase()} courses.</p>}
              {catalog === null ? (
                [1, 2, 3, 4].map((n) => <div key={n} className="h-9 rounded-md skeleton" />)
              ) : categories.length === 0 ? (
                <p className="px-2 py-3 text-sm text-ink/70">{catalogFailed() ? 'Categories could not be loaded. Please refresh.' : 'Categories appear when courses are published.'}</p>
              ) : (
                categories.map((c) => {
                  const on = chosen === c.name;
                  return (
                    <label
                      key={c.name}
                      className={`flex items-center gap-2.5 h-10 2xl:h-11 px-3 rounded-md border text-[13px] 2xl:text-[14px] font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08)] cursor-pointer transition-colors ${on ? 'border-adblue bg-adblue/5 text-adblue' : 'border-grey3 text-ink hover:border-adblue'}`}
                    >
                      <input type="radio" name="plan-category" className="w-4 h-4 accent-[#2950A7]" checked={on} onChange={() => setPicked(c.name)} />
                      <span className="truncate">{c.name}</span>
                      <span className="ml-auto text-[11px] text-ink/60">{c.count}</span>
                    </label>
                  );
                })
              )}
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
                  <p className="font-display font-extrabold text-[28px] sm:text-[34px] 2xl:text-[40px] leading-tight">{heading}</p>
                  <p className="text-sm 2xl:text-[16px]">
                    <span className="font-bold">{plan.name} Package</span> <span className="text-white/85">Enjoy all these features</span>
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Course levels included">
                    <span className="text-xs 2xl:text-[14px] text-white/85 mr-1">Levels:</span>
                    {['Beginner', 'Intermediate', 'Advanced'].map((l) => {
                      const on = levelNames.includes(l);
                      return (
                        <span key={l} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] 2xl:text-[13px] font-bold ${on ? 'bg-white text-adblue' : 'border border-white/40 text-white/55 line-through'}`}>
                          {l}
                        </span>
                      );
                    })}
                  </div>
                  <ul className="mt-5 space-y-2.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-[14px] 2xl:text-[15px]">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-white/90" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
                {/* Client: validity and price sit at the bottom, level with the end of the feature list */}
                <div className="md:w-64 2xl:w-72 flex flex-col justify-end gap-5 md:pb-1">
                  <div className="flex gap-5" role="radiogroup" aria-label="Validity">
                    {([12, 24] as const).map((m) => (
                      <label key={m} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="validity" checked={months === m} onChange={() => setMonths(m)} className="w-5 h-5 accent-[#C11001]" />
                        <span className="leading-tight">
                          <span className="block font-bold whitespace-nowrap 2xl:text-[19px]">{m} Months</span>
                          <span className="block text-[11px] text-white/80">Validity</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <div>
                    <p className="text-sm 2xl:text-[17px] font-semibold">{plan.name} plan at</p>
                    <p className="font-display font-extrabold text-[44px] 2xl:text-[56px] leading-none">{inr(price)}</p>
                    <p className="mt-1 text-[11px] text-white/80">for {months} months, including new {levelNames.join(' and ').toLowerCase()} courses added to this category</p>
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
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs 2xl:text-sm text-ink/70">
                Proceed Next sends your choice to our admissions team, who confirm the category and activate your subscription.
              </p>
              {/* Client: the policy link must be easy to see, not small print */}
              <SubscriptionPolicyLink
                className="shrink-0 self-start sm:self-auto inline-flex items-center gap-2 rounded-full border-2 border-adred bg-white px-4 py-2 text-sm 2xl:text-base font-button font-bold text-adred hover:bg-adred hover:text-white transition-colors"
              >
                <FileText className="w-4 h-4" /> Subscription Policy <ChevronRight className="w-4 h-4" />
              </SubscriptionPolicyLink>
            </div>
          </div>

          {/* Included courses */}
          {showCourses ? (
            <section className="rounded-xl border border-grey3 p-5 sm:p-7 2xl:p-9">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-ink 2xl:text-[17px]">Following courses are included{included.length ? ` (${included.length})` : ''}</h2>
                  {higherLevel > 0 && (
                    <p className="mt-0.5 text-xs text-ink/70">
                      {higherLevel} higher-level course{higherLevel === 1 ? ' is' : 's are'} in this category with the{' '}
                      {plan.name === 'Learner' ? 'Innovator or Master' : 'Master'} plan.
                    </p>
                  )}
                </div>
                <button onClick={() => setShowCourses(false)} aria-label="Hide the course list" className="w-8 h-8 rounded-full text-ink/60 hover:bg-grey1 flex items-center justify-center">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {catalog === null ? (
                <div className="mt-4 space-y-4">{[1, 2].map((n) => <div key={n} className="h-36 rounded-xl skeleton" />)}</div>
              ) : included.length === 0 ? (
                <p className="mt-4 text-sm text-ink/70">{levelNames.join(' and ')} courses for this category are being added. Admissions can tell you what is coming next.</p>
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
