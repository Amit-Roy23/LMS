'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarX2, Radio, Lock, Archive } from 'lucide-react';
import { EventCard, PublicEvent } from './event-bits';
import { useAuth } from '../../providers/auth-provider';

export interface UpcomingSession {
  id: string;
  title: string;
  startsAt: string;
  durationMinutes: number;
  batchName: string;
  course: { title: string; slug: string; category: string };
}

type Tab = 'events' | 'classes' | 'archive';

/** Two months ahead, at most eight of each: enough to plan with, never a long list (client walkthrough). */
const HORIZON_DAYS = 62;
const MAX_ITEMS = 8;

const soon = <T,>(items: T[], at: (x: T) => string) => {
  const until = Date.now() + HORIZON_DAYS * 86400000;
  return items.filter((x) => new Date(at(x)).getTime() <= until).slice(0, MAX_ITEMS);
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Live Session page body: tabs for upcoming events and upcoming live classes. Past events are an
 * archive for signed-in learners only, so the public page shows only what is coming up.
 */
export function EventsTabs({ upcoming, sessions, past }: { upcoming: PublicEvent[]; sessions: UpcomingSession[]; past: PublicEvent[] }) {
  const { user } = useAuth();
  const events = soon(upcoming, (e) => e.startsAt);
  const classes = soon(sessions, (s) => s.startsAt);
  const [tab, setTab] = useState<Tab>(events.length === 0 && classes.length > 0 ? 'classes' : 'events');

  // Links such as /events#live open the live classes tab
  useEffect(() => {
    const h = window.location.hash.replace('#', '');
    if (h === 'live' || h === 'classes') setTab('classes');
    else if (h === 'archive') setTab('archive');
  }, []);

  const tabs: { id: Tab; label: string; count?: number; icon?: typeof Radio }[] = [
    { id: 'events', label: 'Upcoming Events', count: events.length },
    { id: 'classes', label: 'Upcoming Live Classes', count: classes.length },
    { id: 'archive', label: 'Past Events', icon: user ? Archive : Lock },
  ];

  return (
    <div>
      <div role="tablist" aria-label="Schedule" className="flex gap-2 overflow-x-auto border-b border-grey3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => {
              setTab(t.id);
              history.replaceState(null, '', t.id === 'events' ? window.location.pathname : `#${t.id === 'classes' ? 'live' : 'archive'}`);
            }}
            className={`shrink-0 -mb-px inline-flex items-center gap-2 px-4 sm:px-5 py-3 text-sm sm:text-[15px] font-button font-bold border-b-[3px] transition-colors ${
              tab === t.id ? 'border-adred text-adblue' : 'border-transparent text-slate-500 hover:text-ink'
            }`}
          >
            {t.icon && <t.icon className="w-4 h-4" />}
            {t.label}
            {t.count !== undefined && (
              <span className={`rounded-full px-2 py-0.5 text-[11px] ${tab === t.id ? 'bg-adblue text-white' : 'bg-grey2 text-slate-500'}`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-6" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'events' &&
          (events.length === 0 ? (
            <Empty title="No events are scheduled in the next two months." text="New workshops and seminars are announced here." />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{events.map((e) => <EventCard key={e.id} e={e} />)}</div>
          ))}

        {tab === 'classes' && (
          <>
            <p className="text-sm text-slate-400">For students enrolled in a live batch. Enrol in the course to join.</p>
            {classes.length === 0 ? (
              <div className="mt-4">
                <Empty title="No live classes in the next two months." text="New live batches are announced here." />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-grey3 rounded-lg border border-grey3 bg-white">
                {classes.map((s) => (
                  <li key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-adred shrink-0 sm:w-44">
                      <Radio className="w-3.5 h-3.5" /> {when(s.startsAt)}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-ink">{s.title}</span>
                      <span className="block text-xs text-slate-500">
                        {s.course.title} · {s.batchName}
                      </span>
                    </span>
                    <Link href={`/courses/${s.course.slug}`} className="text-xs font-bold text-adblue hover:underline shrink-0">
                      View course →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === 'archive' &&
          (!user ? (
            <div className="rounded-xl border border-dashed border-grey3 p-10 text-center">
              <Lock className="w-9 h-9 text-slate-500 mx-auto" />
              <p className="mt-3 font-semibold">The events archive is for our learners</p>
              <p className="text-sm text-slate-400">Sign in or create a free account to see past events and their recordings.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link href="/login?redirect=/events%23archive" className="h-10 px-5 inline-flex items-center rounded-md bg-adblue text-white text-sm font-button font-bold hover:brightness-110">
                  Sign in
                </Link>
                <Link href="/register?redirect=/events%23archive" className="h-10 px-5 inline-flex items-center rounded-md border border-adblue text-adblue text-sm font-button font-bold hover:bg-adblue hover:text-white">
                  Join free
                </Link>
              </div>
            </div>
          ) : past.length === 0 ? (
            <Empty title="No past events yet." text="Events move here after they finish." />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 opacity-90">{past.map((e) => <EventCard key={e.id} e={e} />)}</div>
          ))}
      </div>
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-grey3 p-10 text-center">
      <CalendarX2 className="w-10 h-10 text-slate-500 mx-auto" />
      <p className="mt-3 font-semibold">{title}</p>
      <p className="text-sm text-slate-400">
        {text}{' '}
        <Link href="/contact" className="text-adblue font-semibold">
          Ask us
        </Link>{' '}
        about the next one.
      </p>
    </div>
  );
}
