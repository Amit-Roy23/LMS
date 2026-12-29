'use client';

import React, { useEffect, useState } from 'react';
import { Role } from '@academy/shared';
import { apiClient, downloadFile } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';
import { Card } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Download, Search, Phone, Mail, MessageCircle, Gift, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, formatCurrency } from '../../../lib/utils';

type Tab = '' | 'free' | 'paid';
const TABS: { key: Tab; label: string; help: string }[] = [
  { key: '', label: 'All enrolments', help: 'Every course admission, newest first.' },
  {
    key: 'free',
    label: 'Free course learners',
    help: 'People who signed up for a free course: warm leads. Call or WhatsApp them to offer a paid course or a subscription.',
  },
  { key: 'paid', label: 'Paid enrolments', help: 'Admissions to paid courses.' },
];
const LIMIT = 25;

/** WhatsApp link for an Indian mobile number (adds 91 to a 10-digit number). */
function waLink(phone: string, name: string, course: string) {
  const digits = phone.replace(/\D/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hello ${name.split(' ')[0]}, this is ADSIGN Skill Academy. Thanks for joining "${course}". How is the course going? We are happy to help you choose your next step.`;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export default function AdminEnrollmentsPage() {
  const { user } = useAuth();
  const { error: toastError } = useToast();
  const office = user?.role === Role.ADMIN || user?.role === Role.STAFF;
  const [tab, setTab] = useState<Tab>('');
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: any[]; total: number; totalPages: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  // Search as the person types, after a short pause
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let alive = true;
    setIsLoading(true);
    const sp = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
    if (tab) sp.set('type', tab);
    if (q) sp.set('q', q);
    apiClient<any>(`/admin/enrollments?${sp}`)
      .then((res) => alive && setData({ items: res.items || [], total: res.total || 0, totalPages: res.totalPages || 1 }))
      .catch((e) => alive && toastError('Could not load enrolments', e.message))
      .finally(() => alive && setIsLoading(false));
    return () => {
      alive = false;
    };
  }, [tab, q, page, toastError]);

  const download = async () => {
    setDownloading(true);
    const sp = new URLSearchParams({ format: 'csv' });
    if (tab) sp.set('type', tab);
    if (q) sp.set('q', q);
    try {
      await downloadFile(`/admin/enrollments?${sp}`, tab === 'free' ? 'free-course-learners.csv' : 'enrollments.csv');
    } catch (e: any) {
      toastError('Download failed', e.message);
    } finally {
      setDownloading(false);
    }
  };

  const current = TABS.find((t) => t.key === tab)!;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Enrolments</h1>
          <p className="text-xs text-slate-400 mt-1">Course admissions, with the learner&apos;s contact details for follow-up.</p>
        </div>
        {office && (
          <Button variant="outline" size="sm" onClick={download} isLoading={downloading} disabled={!data?.total}>
            <Download className="w-4 h-4" /> Download CSV
          </Button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Enrolment type">
          {TABS.map((t) => (
            <button
              key={t.key || 'all'}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-sm font-semibold border transition-colors ${
                tab === t.key ? 'bg-adblue text-white border-adblue' : 'bg-white text-ink border-[#e2e8f0] hover:border-adblue'
              }`}
            >
              {t.key === 'free' && <Gift className="w-4 h-4" />} {t.label}
            </button>
          ))}
        </div>
        <label className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={office ? 'Search name, email, mobile or course' : 'Search name, email or course'}
            aria-label="Search enrolments"
            className="w-full h-10 rounded-lg border border-[#e2e8f0] bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-adblue/30"
          />
        </label>
      </div>
      <p className={`text-sm rounded-lg px-4 py-3 ${tab === 'free' ? 'bg-red-50 text-adred font-medium' : 'bg-grey2 text-slate-500'}`}>
        {current.help}
        {data && !isLoading && <span className="ml-1 font-bold">({data.total})</span>}
      </p>

      {isLoading && !data ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-xl skeleton" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          {q ? `Nothing matches “${q}”.` : tab === 'free' ? 'No one has joined a free course yet. Mark a course as free (price 0) to start collecting learners.' : 'No enrolments yet.'}
        </Card>
      ) : (
        <Card className={`overflow-hidden ${isLoading ? 'opacity-60' : ''}`}>
          <div className="divide-y divide-[#e2e8f0]">
            {data.items.map((enr) => {
              const free = !enr.course?.price;
              const s = enr.student || {};
              return (
                <div key={enr.id} className="p-4 grid grid-cols-1 md:grid-cols-[1.3fr_1.2fr_auto] items-center gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 shrink-0 rounded-full bg-adblue/10 text-adblue font-bold flex items-center justify-center">{s.name?.charAt(0)}</div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-ink text-sm truncate">{s.name}</h4>
                      <p className="text-slate-500 truncate">{enr.course?.title}</p>
                    </div>
                  </div>
                  <div className="space-y-1 min-w-0">
                    {s.phone && (
                      <p className="flex items-center gap-2 flex-wrap">
                        <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1 font-semibold text-ink hover:text-adblue">
                          <Phone className="w-3.5 h-3.5" /> {s.phone}
                        </a>
                        <a
                          href={waLink(s.phone, s.name || '', enr.course?.title || '')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#25D366] px-2 py-0.5 font-semibold text-white hover:brightness-95"
                        >
                          <MessageCircle className="w-3 h-3" /> WhatsApp
                        </a>
                      </p>
                    )}
                    {s.email && (
                      <a href={`mailto:${s.email}`} className="flex items-center gap-1 text-slate-500 hover:text-adblue truncate">
                        <Mail className="w-3.5 h-3.5 shrink-0" /> {s.email}
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-3 md:justify-end">
                    {free ? <Badge variant="danger">Free</Badge> : <span className="font-bold text-ink text-sm">{formatCurrency(enr.course?.price || 0)}</span>}
                    <Badge variant={enr.status === 'COMPLETED' ? 'success' : 'primary'}>{enr.status}</Badge>
                    <span className="text-slate-500 text-[11px] whitespace-nowrap">{formatDate(enr.enrolledAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-[#e2e8f0] px-4 py-3 text-xs text-slate-500">
              <span>
                Page {page} of {data.totalPages} · {data.total} enrolments
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || isLoading}>
                  <ChevronLeft className="w-4 h-4" /> Previous
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))} disabled={page >= data.totalPages || isLoading}>
                  Next <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
