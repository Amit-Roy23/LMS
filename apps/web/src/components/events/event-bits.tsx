import React from 'react';
import Link from 'next/link';
import { CalendarDays, Clock3, MapPin, Video, Users, IndianRupee } from 'lucide-react';

export interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  type: string;
  typeLabel: string;
  summary: string;
  description: string;
  coverImage?: string | null;
  mode: 'ONLINE' | 'OFFLINE' | 'HYBRID';
  venue?: string | null;
  startsAt: string;
  endsAt: string;
  fee: number;
  capacity?: number | null;
  seatsLeft?: number | null;
  registrationDeadline?: string | null;
  status: 'PUBLISHED' | 'CANCELLED';
  registrationOpen: boolean;
  speakerName?: string | null;
  speakerTitle?: string | null;
  course?: { title: string; slug: string } | null;
}

const IST = { timeZone: 'Asia/Kolkata' } as const;
export const eventDay = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { ...IST, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const eventTime = (a: string, b: string) => {
  const t = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { ...IST, hour: '2-digit', minute: '2-digit' });
  return `${t(a)} – ${t(b)} IST`;
};
export const modeLabel = { ONLINE: 'Online', OFFLINE: 'In person', HYBRID: 'In person + online' } as const;
export const feeLabel = (fee: number) => (fee > 0 ? `₹${fee.toLocaleString('en-IN')}` : 'Free');

/** Seats / status pill shown on cards and the event page. */
export function SeatBadge({ e }: { e: PublicEvent }) {
  if (e.status === 'CANCELLED') return <span className="rounded-full bg-adred/10 px-2.5 py-0.5 text-[11px] font-bold text-adred">Cancelled</span>;
  if (!e.registrationOpen) return <span className="rounded-full bg-grey1 px-2.5 py-0.5 text-[11px] font-bold text-slate-500">Registration closed</span>;
  if (e.seatsLeft === 0) return <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">Full · join the waiting list</span>;
  if (e.seatsLeft != null && e.seatsLeft <= 10) return <span className="rounded-full bg-adred/10 px-2.5 py-0.5 text-[11px] font-bold text-adred">Only {e.seatsLeft} seats left</span>;
  return <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">Registration open</span>;
}

export function EventCard({ e }: { e: PublicEvent }) {
  const d = new Date(e.startsAt);
  return (
    <Link href={`/events/${e.slug}`} className="group grid grid-cols-1 sm:grid-cols-[150px_1fr] 2xl:grid-cols-[230px_1fr] gap-4 2xl:gap-6 rounded-lg bg-white border border-grey3 p-3 2xl:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:shadow-lift transition-shadow">
      <div className="relative rounded-md overflow-hidden bg-adblue text-white min-h-[120px] 2xl:min-h-[200px] flex flex-col items-center justify-center text-center">
        {e.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.coverImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30" />
        )}
        <p className="relative font-display font-extrabold text-5xl 2xl:text-[76px] leading-none">{d.toLocaleDateString('en-IN', { ...IST, day: '2-digit' })}</p>
        <p className="relative text-sm 2xl:text-[24px] font-semibold">{d.toLocaleDateString('en-IN', { ...IST, month: 'long' })}</p>
        <p className="relative text-[11px] 2xl:text-[15px] text-white/80">{d.toLocaleDateString('en-IN', { ...IST, weekday: 'long' })}</p>
      </div>
      <div className="min-w-0 py-1 flex flex-col">
        <p className="flex flex-wrap items-center gap-2 text-[11px] 2xl:text-[14px]">
          <span className="rounded-full bg-adblue px-2.5 py-0.5 font-semibold text-white">{e.typeLabel}</span>
          <SeatBadge e={e} />
        </p>
        <h3 className="mt-2 font-display text-lg 2xl:text-[27px] font-bold leading-snug 2xl:leading-tight text-ink group-hover:text-adblue line-clamp-2">{e.title}</h3>
        <p className="mt-1 2xl:mt-2 text-xs 2xl:text-[16px] text-slate-500 line-clamp-2">{e.summary}</p>
        <p className="mt-auto pt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs 2xl:text-[16px] text-slate-600">
          <span className="inline-flex items-center gap-1"><Clock3 className="w-3.5 h-3.5" /> {eventTime(e.startsAt, e.endsAt)}</span>
          <span className="inline-flex items-center gap-1">{e.mode === 'ONLINE' ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />} {e.mode === 'ONLINE' ? 'Online' : e.venue}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-adblue"><IndianRupee className="w-3.5 h-3.5" /> {feeLabel(e.fee)}</span>
          {e.speakerName && <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {e.speakerName}</span>}
        </p>
      </div>
    </Link>
  );
}

export function EventFacts({ e }: { e: PublicEvent }) {
  const rows = [
    { icon: CalendarDays, label: 'Date', value: eventDay(e.startsAt) },
    { icon: Clock3, label: 'Time', value: eventTime(e.startsAt, e.endsAt) },
    { icon: e.mode === 'ONLINE' ? Video : MapPin, label: modeLabel[e.mode], value: e.mode === 'ONLINE' ? 'Join link emailed after registration' : e.venue || '' },
    { icon: IndianRupee, label: 'Fee', value: feeLabel(e.fee) },
    ...(e.capacity ? [{ icon: Users, label: 'Seats', value: e.seatsLeft === 0 ? `All ${e.capacity} taken (waiting list open)` : `${e.seatsLeft} of ${e.capacity} left` }] : []),
  ];
  return (
    <ul className="space-y-3">
      {rows.map(({ icon: Icon, label, value }) => (
        <li key={label} className="flex items-start gap-3">
          <span className="w-9 h-9 shrink-0 rounded-lg bg-adblue/10 text-adblue flex items-center justify-center"><Icon className="w-4 h-4" /></span>
          <span>
            <span className="block text-[11px] text-slate-500">{label}</span>
            <span className="block text-sm font-semibold text-ink">{value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
