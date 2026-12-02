'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient, downloadFile } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { ColumnChart, BarList } from '../../../components/charts/bar-charts';
import { formatCurrency } from '../../../lib/utils';
import { BarChart3, Download, ArrowUpDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

type ColType = 'text' | 'number' | 'money' | 'date' | 'percent';
interface Report {
  type: string;
  title: string;
  columns: { key: string; label: string; type?: ColType }[];
  rows: Record<string, any>[];
  summary: { label: string; value: number | string; type?: ColType }[];
  truncated: boolean;
}
interface Filters {
  from: string;
  to: string;
  courseId: string;
  batchId: string;
  status: string;
}

const LABELS: Record<string, { label: string; help: string; statuses?: string[] }> = {
  overview: { label: 'Overview', help: 'Revenue and enrolments over the last 8 weeks, and the best-selling courses.' },
  enrolments: { label: 'Enrolments', help: 'Every enrolment with batch, payment and completion.', statuses: ['ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED'] },
  progress: { label: 'Student progress', help: 'Lessons done, quiz average and last activity. "At risk" = no activity for 14 days.' },
  assessments: { label: 'Assessments', help: 'Best quiz, mock-test and final-exam results per student and course.' },
  questions: { label: 'Hardest questions', help: 'Quiz questions answered wrongly most often, to improve teaching.' },
  attendance: { label: 'Live attendance', help: 'Attendance for every live class held.' },
  revenue: { label: 'Revenue', help: 'Payments with invoice number, GST and status.', statuses: ['COMPLETED', 'PENDING', 'FAILED', 'REFUNDED'] },
  enquiries: { label: 'Enquiries', help: 'Leads with source, landing page, ad campaign and follow-up status.', statuses: ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'] },
  events: { label: 'Events', help: 'Registrations, waiting lists and turn-up for each event.' },
};

const PAGE = 50;

function fmt(v: any, type?: ColType) {
  if (v === null || v === undefined || v === '') return '–';
  if (type === 'money') return formatCurrency(Number(v));
  if (type === 'percent') return `${Number(v).toFixed(1).replace(/\.0$/, '')}%`;
  if (type === 'number') return Number(v).toLocaleString('en-IN');
  if (type === 'date') return new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return String(v);
}

function Overview() {
  const [a, setA] = useState<any>(null);
  useEffect(() => {
    apiClient('/admin/reports/analytics').then(setA).catch(() => setA({}));
  }, []);
  if (!a) return <div className="h-64 rounded-2xl skeleton" />;
  const s = a.summary || {};
  const week = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Revenue (all time)', formatCurrency(s.totalRevenue || 0)],
          ['Enrolments', String(s.totalEnrollments || 0)],
          ['Certificates', String(s.totalCertificates || 0)],
          ['Waiting for review', String(s.pendingReviewsCount || 0)],
        ].map(([l, v]) => (
          <Card key={l} className="p-4">
            <p className="text-xs text-slate-500">{l}</p>
            <p className="mt-1 text-2xl font-extrabold text-ink">{v}</p>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="font-bold text-ink mb-3">Enrolments per week</h3>
          <ColumnChart data={(a.weekly || []).map((w: any) => ({ label: week(w.weekStart), value: w.enrollments }))} caption="Enrolments per week, last 8 weeks" />
        </Card>
        <Card className="p-5">
          <h3 className="font-bold text-ink mb-3">Revenue per week</h3>
          <ColumnChart data={(a.weekly || []).map((w: any) => ({ label: week(w.weekStart), value: w.revenue }))} format={(v) => formatCurrency(v)} caption="Revenue per week, last 8 weeks" />
        </Card>
      </div>
      <Card className="p-5">
        <h3 className="font-bold text-ink mb-3">Courses by revenue</h3>
        <BarList data={(a.byCourse || []).map((c: any) => ({ label: c.title, value: c.revenue, sub: `${c.enrollments} enrolments` }))} format={(v) => formatCurrency(v)} caption="Revenue by course" />
      </Card>
    </div>
  );
}

export default function ReportsPage() {
  const { user } = useAuth();
  const { error: toastError } = useToast();
  const [meta, setMeta] = useState<{ courses: { id: string; title: string; batches: { id: string; name: string }[] }[]; types: string[] } | null>(null);
  const [type, setType] = useState('overview');
  const [filters, setFilters] = useState<Filters>({ from: '', to: '', courseId: '', batchId: '', status: '' });
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    apiClient<any>('/admin/report-filters').then(setMeta).catch((e) => toastError('Could not load reports', e.message));
  }, [toastError]);

  const query = useMemo(() => {
    const sp = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && sp.set(k, v));
    return sp.toString();
  }, [filters]);

  const load = useCallback(() => {
    if (type === 'overview') return;
    setLoading(true);
    apiClient<Report>(`/admin/reports/${type}${query ? `?${query}` : ''}`)
      .then((r) => {
        setReport(r);
        setPage(1);
        setSort(null);
      })
      .catch((e) => {
        setReport(null);
        toastError('Could not run the report', e.message);
      })
      .finally(() => setLoading(false));
  }, [type, query, toastError]);
  useEffect(load, [load]);

  const rows = useMemo(() => {
    if (!report) return [];
    if (!sort) return report.rows;
    return [...report.rows].sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      if (x === y) return 0;
      if (x === null || x === undefined || x === '') return 1;
      if (y === null || y === undefined || y === '') return -1;
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true })) * sort.dir;
    });
  }, [report, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadFile(`/admin/reports/${type}?${query ? `${query}&` : ''}format=csv`, `${type}.csv`);
    } catch (e: any) {
      toastError('Export failed', e.message);
    } finally {
      setExporting(false);
    }
  };

  const course = meta?.courses.find((c) => c.id === filters.courseId);
  const tabs = ['overview', ...(meta?.types || [])];
  const info = LABELS[type];

  return (
    <div className="space-y-5 max-w-7xl">
      <div>
        <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2"><BarChart3 className="w-6 h-6 text-indigo-400" /> Reports</h1>
        <p className="text-sm text-slate-400 mt-1">
          Filter by dates, course and batch, then export to Excel (CSV).{user?.role === 'INSTRUCTOR' ? ' You see your own courses only.' : ''}
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={type === t}
            onClick={() => { setType(t); setFilters((f) => ({ ...f, status: '' })); }}
            className={`shrink-0 h-9 px-3.5 rounded-xl text-sm font-semibold border transition-colors ${type === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-[#e2e8f0] text-slate-400 hover:border-indigo-500'}`}
          >
            {LABELS[t]?.label || t}
          </button>
        ))}
      </div>

      {type === 'overview' ? (
        <Overview />
      ) : (
        <>
          <Card className="p-4">
            <p className="text-xs text-slate-500 mb-3">{info?.help}</p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
              <label className="text-xs text-slate-500">From<input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-2 text-sm text-ink" /></label>
              <label className="text-xs text-slate-500">To<input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-2 text-sm text-ink" /></label>
              {type !== 'events' && (
                <label className="text-xs text-slate-500 col-span-2 md:col-span-1">Course
                  <select value={filters.courseId} onChange={(e) => setFilters({ ...filters, courseId: e.target.value, batchId: '' })} className="mt-1 h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-2 text-sm text-ink">
                    <option value="">All courses</option>
                    {meta?.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </label>
              )}
              {!['events', 'enquiries', 'questions'].includes(type) && (
                <label className="text-xs text-slate-500">Batch
                  <select value={filters.batchId} disabled={!course?.batches.length} onChange={(e) => setFilters({ ...filters, batchId: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-2 text-sm text-ink disabled:bg-cream-100">
                    <option value="">{course ? 'All batches' : 'Pick a course first'}</option>
                    {course?.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
              )}
              {info?.statuses && (
                <label className="text-xs text-slate-500">Status
                  <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-2 text-sm text-ink">
                    <option value="">Any</option>
                    {info.statuses.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                  </select>
                </label>
              )}
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setFilters({ from: '', to: '', courseId: '', batchId: '', status: '' })} aria-label="Reset filters"><RotateCcw className="w-3.5 h-3.5" /></Button>
                <Button variant="primary" size="sm" onClick={exportCsv} isLoading={exporting} disabled={!report?.rows.length}><Download className="w-3.5 h-3.5" /> CSV</Button>
              </div>
            </div>
          </Card>

          {report && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {report.summary.map((s) => (
                <Card key={s.label} className="p-4">
                  <p className="text-xs text-slate-500">{s.label}</p>
                  <p className="mt-1 text-xl font-extrabold text-ink">{fmt(s.value, s.type)}</p>
                </Card>
              ))}
            </div>
          )}

          <Card className="overflow-hidden">
            {loading && !report ? (
              <div className="p-6"><div className="h-40 rounded-xl skeleton" /></div>
            ) : !report || report.rows.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">No rows match these filters.</p>
            ) : (
              <>
                <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
                  <table className="w-full text-sm">
                    <thead className="bg-cream-100/60 text-left">
                      <tr>
                        {report.columns.map((c) => (
                          <th key={c.key} className="px-3 py-2.5 font-semibold text-ink whitespace-nowrap">
                            <button
                              onClick={() => setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 1 ? -1 : 1 } : { key: c.key, dir: c.type && c.type !== 'text' ? -1 : 1 }))}
                              className={`inline-flex items-center gap-1 ${['number', 'money', 'percent'].includes(c.type || '') ? 'flex-row-reverse' : ''}`}
                            >
                              {c.label} <ArrowUpDown className={`w-3 h-3 ${sort?.key === c.key ? 'text-indigo-400' : 'text-slate-600'}`} />
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {shown.map((r, i) => (
                        <tr key={i} className="hover:bg-cream-100/40">
                          {report.columns.map((c) => (
                            <td key={c.key} className={`px-3 py-2 align-top ${['number', 'money', 'percent'].includes(c.type || '') ? 'text-right tabular-nums' : ''} ${c.key === 'flag' && String(r[c.key]).startsWith('At risk') ? 'text-rose-400 font-semibold' : 'text-slate-300'} ${c.key === 'message' || c.key === 'question' ? 'min-w-[240px]' : 'whitespace-nowrap'}`}>
                              {fmt(r[c.key], c.type)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-[#e2e8f0] text-xs text-slate-500">
                  <span>
                    {rows.length.toLocaleString('en-IN')} rows{report.truncated ? ' (first 10,000; narrow the dates for the rest)' : ''}
                  </span>
                  {pages > 1 && (
                    <span className="flex items-center gap-2">
                      <button aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)} className="p-1 rounded disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
                      Page {page} of {pages}
                      <button aria-label="Next page" disabled={page === pages} onClick={() => setPage(page + 1)} className="p-1 rounded disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
                    </span>
                  )}
                </div>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
