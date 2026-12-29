import React from 'react';
import Link from 'next/link';
import { BookOpen, Star, Users, Clock3, Eye, Gift, PlayCircle } from 'lucide-react';

export interface CourseCardData {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  thumbnail?: string | null;
  category?: string | null;
  level?: string | null;
  price?: number | null;
  currency?: string | null;
  modulesCount?: number;
  lessonsCount?: number;
  totalDurationSeconds?: number;
  enrolledStudentsCount?: number;
  averageRating?: number | null;
  reviewsCount?: number;
  instructor?: { name?: string | null } | null;
  settings?: { listPrice?: number | null; tierLabel?: string | null } | null;
  createdAt?: string | null;
}

/** The usual price to show struck through, only when it is above the selling price. */
export function listPriceOf(course: { price?: number | null; settings?: { listPrice?: number | null } | null }) {
  const lp = Number(course.settings?.listPrice || 0);
  return lp > (course.price || 0) ? lp : null;
}

export function formatPrice(amount?: number | null, currency?: string | null) {
  if (amount == null) return '';
  if (amount === 0) return 'Free';
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || ''} ${amount}`;
  }
}

/** 27000 -> "7hrs 30mins", 3000 -> "50mins". */
export function formatDurationShort(seconds?: number | null) {
  const total = Math.round((seconds || 0) / 60);
  if (!total) return '';
  const h = Math.floor(total / 60);
  const m = total % 60;
  return [h ? `${h}hr${h === 1 ? '' : 's'}` : '', m ? `${m}min${m === 1 ? '' : 's'}` : ''].filter(Boolean).join(' ');
}

const titleCase = (v: string) => v.charAt(0) + v.slice(1).toLowerCase();

/** Course card from the client design: ribbon, category pill, level, rating, lessons, duration, red "View Course". */
/** `row`: image on the left from the sm breakpoint (instructor profile course list). */
export function CourseCard({ course, layout = 'grid', compact = false }: { course: CourseCardData; layout?: 'grid' | 'row'; compact?: boolean }) {
  const row = layout === 'row';
  // Large type on wide screens for the 400px cards of the home page; catalogue grids (narrower cards) keep the base sizes
  const big = !row && !compact;
  const level = (course.level || '').toUpperCase();
  const free = !course.price;
  const listPrice = listPriceOf(course);
  const duration = formatDurationShort(course.totalDurationSeconds);
  return (
    <Link
      href={`/courses/${course.slug}`}
      data-reveal
      data-tilt="5"
      className={`group relative flex flex-col ${row ? 'sm:flex-row' : ''} h-full rounded-xl bg-white border ${free ? 'border-adred/50 ring-1 ring-adred/20' : 'border-grey3'} overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_rgba(41,80,167,0.16)] hover:-translate-y-0.5 transition-all duration-300`}
    >
      <div className={`relative aspect-[16/10] overflow-hidden bg-grey1 ${row ? 'sm:aspect-auto sm:w-56 sm:shrink-0' : ''}`}>
        {course.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="w-full h-full bg-brand-gradient" />
        )}
        <span className={`absolute top-3 left-0 pl-3 pr-4 py-1 text-[11px] font-button font-bold rounded-r-full shadow-sm ${free ? 'bg-adred text-white' : 'bg-white text-adred'} ${big ? '2xl:pl-5 2xl:pr-7 2xl:py-1.5 2xl:text-[15px]' : ''}`}>
          {free ? (
            <span className="inline-flex items-center gap-1">
              <Gift className={`w-3.5 h-3.5 ${big ? '2xl:w-4 2xl:h-4' : ''}`} /> Free
            </span>
          ) : (
            'Paid'
          )}
        </span>
        {/* Free courses invite a try: they bring in learners the team can follow up */}
        {free && (
          <span className={`absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-button font-bold text-adred shadow ${big ? '2xl:text-[13px] 2xl:px-3.5' : ''}`}>
            <span className="relative flex w-2 h-2" aria-hidden>
              <span className="absolute inline-flex h-full w-full rounded-full bg-adred opacity-60 animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-adred" />
            </span>
            No payment needed
          </span>
        )}
      </div>

      <div className={`flex flex-col flex-1 p-4 gap-2.5 ${big ? '2xl:px-5 2xl:pt-4 2xl:pb-4 2xl:gap-3' : ''}`}>
        <div className={`flex items-center gap-2 text-[11px] ${big ? '2xl:text-[12px]' : ''}`}>
          {course.category && <span className="rounded-full bg-adblue px-2.5 py-0.5 font-semibold text-white truncate max-w-[60%]">{course.category}</span>}
          {level && <span className="font-medium text-slate-500">{titleCase(level)}</span>}
          <span className="ml-auto flex items-center gap-2 text-slate-500 shrink-0">
            {course.averageRating != null && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-ink">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {course.averageRating.toFixed(1)}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5" title="Learners">
              <Users className="w-3.5 h-3.5" /> {course.enrolledStudentsCount ?? 0}
            </span>
          </span>
        </div>

        <h3 className={`${row ? 'text-lg' : 'text-[17px]'} font-bold leading-snug text-adblue line-clamp-2 ${big ? '2xl:text-[23px] 2xl:leading-[1.1]' : compact ? '2xl:text-[19px] 2xl:leading-tight' : ''}`}>{course.title}</h3>
        {course.description && <p className={`text-xs leading-relaxed text-ink/70 ${row ? 'line-clamp-2' : 'line-clamp-3'} ${big ? '2xl:text-[14px] 2xl:leading-snug' : ''}`}>{course.description}</p>}

        <div className={`flex items-center gap-4 text-xs text-slate-500 mt-auto pt-1 ${big ? '2xl:text-[14px]' : ''}`}>
          <span className="inline-flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" /> {course.lessonsCount ?? 0} Lessons
          </span>
          {duration && (
            <span className="inline-flex items-center gap-1">
              <Clock3 className="w-3.5 h-3.5" /> {duration}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 pt-3 border-t border-grey3">
          <span className={`text-[11px] text-slate-500 truncate flex-1 ${big ? '2xl:text-[14px]' : ''}`}>{course.instructor?.name ? `by ${course.instructor.name}` : 'by Adsign Team'}</span>
          <span className={`inline-flex items-center gap-1 rounded bg-adred px-2.5 py-1 text-[11px] font-button font-bold text-white group-hover:brightness-110 ${big ? '2xl:text-[14px]' : ''}`}>
            {free ? <PlayCircle className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} {free ? 'Start Free' : 'View Course'}
          </span>
          {free && listPrice ? (
            <s className={`text-sm font-bold text-slate-400 ${big ? '2xl:text-[19px]' : ''}`} aria-label={`Free, usually ${formatPrice(listPrice, course.currency)}`}>{formatPrice(listPrice, course.currency)}</s>
          ) : (
            <span className="flex flex-col items-end leading-none">
              {listPrice && <s className={`text-[10px] font-semibold text-slate-400 ${big ? '2xl:text-[12px]' : ''}`}>{formatPrice(listPrice, course.currency)}</s>}
              <span className={`text-sm font-extrabold ${free ? 'text-adred' : 'text-adblue'} ${big ? '2xl:text-[19px]' : ''}`}>{formatPrice(course.price, course.currency)}</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="rounded-xl bg-white border border-grey3 overflow-hidden">
      <div className="aspect-[16/10] skeleton" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-24 rounded skeleton" />
        <div className="h-5 w-full rounded skeleton" />
        <div className="h-4 w-2/3 rounded skeleton" />
        <div className="h-8 w-full rounded skeleton mt-4" />
      </div>
    </div>
  );
}
