'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { PageHero, PagePanel } from '../../components/marketing/page-shell';
import { CategoryTile, SectionHead, OfferBanner, Plans } from '../../components/marketing/home-page';
import { useCatalog, categoriesOf } from '../../lib/catalog';

/**
 * "All Categories" from the home page: every category at once, with the same look as the home
 * category section and in the same order. A tile opens the courses of that category.
 */
export default function CategoriesPage() {
  const catalog = useCatalog();
  const categories = useMemo(() => categoriesOf(catalog || []), [catalog]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      {/* Same layout as the Courses page: banner with the categories card overlapping it */}
      <PageHero
        eyebrow="Explore skills"
        title="All Categories"
        text="Design, technology and marketing skills. Pick a category to see its courses, or subscribe to learn every course of your level in it."
      />
      <PagePanel bare>
          <div className="rounded-xl bg-adblue text-white px-4 sm:px-10 2xl:px-20 pt-10 pb-12 2xl:pt-16 2xl:pb-20 shadow-[0_14px_36px_rgba(0,0,0,0.28)]">
            <SectionHead
              light
              eyebrow="Course categories"
              blue={`${Math.max(categories.length, 1)}+ Skills. One Platform. One Subscription.`}
              text="Pick a category to see its courses. A subscription covers every course of your level in the category you choose."
            />
            {catalog && categories.length === 0 ? (
              <p className="mt-8 text-center text-[15px] text-white/90 py-6">Categories appear here as soon as courses are published.</p>
            ) : (
              <div className="mt-8 2xl:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {catalog
                  ? categories.map((c) => <CategoryTile key={c.name} c={c} />)
                  : Array.from({ length: 8 }, (_, i) => <div key={i} className="h-28 2xl:h-[205px] rounded-md bg-white/20 animate-pulse" />)}
              </div>
            )}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/subscribe" className="inline-flex items-center justify-center h-11 2xl:h-[60px] px-7 2xl:min-w-[222px] rounded 2xl:text-[21px] bg-white text-adblue font-button font-bold hover:bg-grey1">Subscribe Skills</Link>
              <Link href="/courses" className="inline-flex items-center justify-center h-11 2xl:h-[60px] px-7 2xl:min-w-[222px] rounded 2xl:text-[21px] border border-white text-white font-button font-bold hover:bg-white/10">Browse Courses</Link>
            </div>
          </div>
      </PagePanel>
      <OfferBanner />
      <Plans />
      <Footer />
    </div>
  );
}
