'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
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
      {/* Client (video 6): banner on top and the categories card overlapping it, like the Courses and Subscription pages */}
      <section className="relative overflow-hidden bg-[#2b2b2b] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/site/courses/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/10" aria-hidden />
        <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 2xl:pt-16 pb-36 lg:pb-40 2xl:pb-[190px]">
          <nav aria-label="Breadcrumb" className="text-[13px] 2xl:text-[15px] text-white/80">
            <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <span className="text-white font-semibold">All Categories</span>
          </nav>
          <h1 className="mt-2 2xl:mt-4 font-display text-[32px] sm:text-[48px] 2xl:text-[56px] leading-[1.05] font-extrabold text-white">All Categories</h1>
          <p className="mt-3 max-w-xl 2xl:max-w-[640px] 2xl:text-[18px] text-white/90">Design, technology and marketing skills. Pick a category to see its courses, or subscribe to learn every course of your level in it.</p>
        </div>
      </section>
      <section className="relative bg-white pb-14 2xl:pb-20">
        <div className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-0 -mt-28 lg:-mt-32 2xl:-mt-[150px]">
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
        </div>
      </section>
      <OfferBanner />
      <Plans />
      <Footer />
    </div>
  );
}
