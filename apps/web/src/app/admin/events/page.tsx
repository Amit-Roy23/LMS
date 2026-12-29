'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Role } from '@academy/shared';
import { apiClient, downloadFile } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Input, Textarea } from '../../../components/ui/input';
import { formatDateTime } from '../../../lib/utils';
import { CalendarDays, Plus, ExternalLink, Save, X, Download, Users, Trash2, ArrowLeft } from 'lucide-react';
import { ImagePicker } from '../../../components/admin/image-picker';

interface AdminEvent {
  id: string;
  slug: string;
  title: string;
  type: string;
  summary: string;
  description: string;
  coverImage: string | null;
  mode: string;
  venue: string | null;
  joinUrl: string | null;
  startsAt: string;
  endsAt: string;
  capacity: number | null;
  fee: number;
  registrationDeadline: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
  courseId: string | null;
  speakerName: string | null;
  speakerTitle: string | null;
  counts?: { registered: number; waitlisted: number; attended: number };
}

const TYPES = ['WORKSHOP', 'SEMINAR', 'WEBINAR', 'PROGRAMME', 'BOOTCAMP'];
const STATUS_TONE: Record<string, any> = { DRAFT: 'slate', PUBLISHED: 'success', CANCELLED: 'danger' };
const REG_TONE: Record<string, any> = { REGISTERED: 'primary', WAITLISTED: 'warning', CANCELLED: 'slate', ATTENDED: 'success' };
const titleCase = (v: string) => v.charAt(0) + v.slice(1).toLowerCase();

/** "2026-12-05T10:30" in the admin's own time zone, for <input type="datetime-local">. */
const toLocalInput = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

const blank = (): Partial<AdminEvent> => {
  const start = new Date(Date.now() + 7 * 864e5);
  start.setHours(11, 0, 0, 0);
  return { title: '', type: 'WORKSHOP', summary: '', description: '', mode: 'ONLINE', venue: '', joinUrl: '', startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 2 * 3600e3).toISOString(), capacity: 50, fee: 0, status: 'DRAFT', coverImage: '', speakerName: '', speakerTitle: '', courseId: null, registrationDeadline: null };
};

function EventEditor({ initial, courses, onSaved, onClose }: { initial: Partial<AdminEvent>; courses: { id: string; title: string }[]; onSaved: (e: AdminEvent) => void; onClose: () => void }) {
  const { success, error: toastError } = useToast();
  const [f, setF] = useState<Partial<AdminEvent>>(initial);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof AdminEvent, v: any) => setF((prev) => ({ ...prev, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.status === 'CANCELLED' && initial.status !== 'CANCELLED' && !confirm('Cancel this event? Everyone registered or waiting gets an email.')) return;
    setBusy(true);
    try {
      const body = {
        ...f,
        capacity: f.capacity ? Number(f.capacity) : null,
        fee: Number(f.fee || 0),
        coverImage: f.coverImage || null,
        venue: f.venue || null,
        joinUrl: f.joinUrl || null,
        courseId: f.courseId || null,
        speakerName: f.speakerName || null,
        speakerTitle: f.speakerTitle || null,
      };
      const saved = await apiClient<AdminEvent>(initial.id ? `/admin/events/${initial.id}` : '/admin/events', { method: initial.id ? 'PUT' : 'POST', body: JSON.stringify(body) });
      success(initial.id ? 'Event saved' : 'Event created', saved.status === 'PUBLISHED' ? 'It is live on the Events page.' : 'Saved as a draft (not public yet).');
      onSaved(saved);
    } catch (err: any) {
      toastError('Could not save', err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={save} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-ink">{initial.id ? 'Edit event' : 'New event'}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:bg-cream-100"><X className="w-4 h-4" /></button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-4">
          <Input label="Title" value={f.title || ''} onChange={(e) => set('title', e.target.value)} required minLength={3} maxLength={160} />
          <div className="space-y-1.5">
            <label htmlFor="ev-type" className="block text-sm font-medium text-ink">Type</label>
            <select id="ev-type" value={f.type} onChange={(e) => set('type', e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
              {TYPES.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ev-status" className="block text-sm font-medium text-ink">Status</label>
            <select id="ev-status" value={f.status} onChange={(e) => set('status', e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
              <option value="DRAFT">Draft (hidden)</option>
              <option value="PUBLISHED">Published</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
        <Input label="Short summary (shown on cards)" value={f.summary || ''} onChange={(e) => set('summary', e.target.value)} required minLength={10} maxLength={300} />
        <Textarea label="Full description (optional; ## headings, - bullets, **bold**)" rows={6} value={f.description || ''} onChange={(e) => set('description', e.target.value)} maxLength={20000} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input label="Starts" type="datetime-local" value={toLocalInput(f.startsAt)} onChange={(e) => set('startsAt', fromLocalInput(e.target.value))} required />
          <Input label="Ends" type="datetime-local" value={toLocalInput(f.endsAt)} onChange={(e) => set('endsAt', fromLocalInput(e.target.value))} required />
          <Input label="Registration closes (optional)" type="datetime-local" value={toLocalInput(f.registrationDeadline)} onChange={(e) => set('registrationDeadline', fromLocalInput(e.target.value))} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ev-mode" className="block text-sm font-medium text-ink">Where</label>
            <select id="ev-mode" value={f.mode} onChange={(e) => set('mode', e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
              <option value="ONLINE">Online</option>
              <option value="OFFLINE">In person</option>
              <option value="HYBRID">In person + online</option>
            </select>
          </div>
          {f.mode !== 'ONLINE' && <Input label="Venue" value={f.venue || ''} onChange={(e) => set('venue', e.target.value)} required maxLength={300} />}
          {f.mode !== 'OFFLINE' && <Input label="Join link (sent only to registered people)" placeholder="https://meet.google.com/…" value={f.joinUrl || ''} onChange={(e) => set('joinUrl', e.target.value)} />}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input label="Seats (empty = unlimited)" type="number" min={1} value={f.capacity ?? ''} onChange={(e) => set('capacity', e.target.value ? Number(e.target.value) : null)} />
          <Input label="Fee in ₹ (0 = free)" type="number" min={0} value={f.fee ?? 0} onChange={(e) => set('fee', e.target.value)} />
          <Input label="Speaker name" value={f.speakerName || ''} onChange={(e) => set('speakerName', e.target.value)} maxLength={120} />
          <Input label="Speaker title" value={f.speakerTitle || ''} onChange={(e) => set('speakerTitle', e.target.value)} maxLength={160} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ImagePicker label="Cover image" optional value={f.coverImage || ''} onChange={(v) => set('coverImage', v)} hint="Wide JPG or WebP, about 1200 × 675 px. Shown on the event card and page." />
          <div className="space-y-1.5">
            <label htmlFor="ev-course" className="block text-sm font-medium text-ink">Linked course (optional)</label>
            <select id="ev-course" value={f.courseId || ''} onChange={(e) => set('courseId', e.target.value || null)} className="h-11 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
              <option value="">None</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        </div>
        {Number(f.fee) > 0 && <p className="text-xs text-amber-300 bg-amber-50 rounded-lg px-3 py-2">Paid events: people register here and your team collects the fee (online payment for events is not built yet).</p>}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" isLoading={busy}><Save className="w-4 h-4" /> Save event</Button>
          <Button type="button" variant="outline" onClick={onClose}>Close</Button>
        </div>
      </form>
    </Card>
  );
}

function Registrations({ event, onBack }: { event: AdminEvent; onBack: () => void }) {
  const { success, error: toastError } = useToast();
  const [rows, setRows] = useState<any[] | null>(null);
  const [filter, setFilter] = useState('');
  const load = useCallback(() => {
    apiClient<any[]>(`/admin/events/${event.id}/registrations`).then(setRows).catch((e) => toastError('Could not load registrations', e.message));
  }, [event.id, toastError]);
  useEffect(load, [load]);

  const setStatus = async (r: any, status: string) => {
    try {
      await apiClient(`/admin/events/${event.id}/registrations/${r.id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      success('Updated', `${r.name}: ${titleCase(status)}`);
      load();
    } catch (err: any) {
      toastError('Could not update', err.message);
    }
  };

  const shown = (rows || []).filter((r) => !filter || r.status === filter);
  const count = (s: string) => (rows || []).filter((r) => r.status === s).length;

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-4 border-b border-[#e2e8f0] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onBack} aria-label="Back to events" className="p-1.5 rounded-lg hover:bg-cream-100"><ArrowLeft className="w-4 h-4" /></button>
          <div className="min-w-0">
            <h2 className="font-bold text-ink truncate">{event.title}</h2>
            <p className="text-xs text-slate-500">{formatDateTime(event.startsAt)} · {event.capacity ? `${event.capacity} seats` : 'Unlimited seats'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {['', 'REGISTERED', 'WAITLISTED', 'ATTENDED', 'CANCELLED'].map((s) => (
            <button key={s || 'all'} onClick={() => setFilter(s)} className={`h-8 px-3 rounded-lg text-xs font-semibold border ${filter === s ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-[#e2e8f0] text-slate-400'}`}>
              {s ? `${titleCase(s)} (${count(s)})` : `All (${rows?.length ?? 0})`}
            </button>
          ))}
          <Button variant="outline" size="sm" onClick={() => downloadFile(`/admin/events/${event.id}/registrations.csv`, 'registrations.csv').catch((e) => toastError('Download failed', e.message))}>
            <Download className="w-3.5 h-3.5" /> CSV
          </Button>
        </div>
      </div>
      {!rows ? (
        <div className="p-6"><div className="h-24 rounded-xl skeleton" /></div>
      ) : shown.length === 0 ? (
        <p className="p-8 text-center text-sm text-slate-500">No registrations{filter ? ' with this status' : ' yet'}.</p>
      ) : (
        <ul className="divide-y divide-[#e2e8f0]">
          {shown.map((r) => (
            <li key={r.id} className="px-5 py-3 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink">{r.name} <Badge variant={REG_TONE[r.status]} className="ml-1">{titleCase(r.status)}</Badge></p>
                <p className="text-xs text-slate-500 truncate">{r.email} · {r.phone}{r.city ? ` · ${r.city}` : ''} · {formatDateTime(r.createdAt)}</p>
                {r.message && <p className="text-xs text-slate-400 mt-0.5">“{r.message}”</p>}
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {r.status !== 'ATTENDED' && r.status !== 'CANCELLED' && <Button size="sm" variant="ghost" onClick={() => setStatus(r, 'ATTENDED')}>Mark attended</Button>}
                {r.status === 'WAITLISTED' && <Button size="sm" variant="ghost" onClick={() => setStatus(r, 'REGISTERED')}>Give seat</Button>}
                {r.status === 'CANCELLED' && <Button size="sm" variant="ghost" onClick={() => setStatus(r, 'REGISTERED')}>Restore</Button>}
                {r.status !== 'CANCELLED' && <Button size="sm" variant="ghost" onClick={() => setStatus(r, 'CANCELLED')}><span className="text-rose-400">Cancel</span></Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="px-5 py-3 border-t border-[#e2e8f0] text-xs text-slate-500">When a seat is cancelled, the next person on the waiting list gets it automatically and is emailed.</p>
    </Card>
  );
}

export default function AdminEventsPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [events, setEvents] = useState<AdminEvent[] | null>(null);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [editing, setEditing] = useState<Partial<AdminEvent> | null>(null);
  const [viewing, setViewing] = useState<AdminEvent | null>(null);

  const load = useCallback(() => {
    apiClient<AdminEvent[]>('/admin/events').then(setEvents).catch((e) => toastError('Could not load events', e.message));
  }, [toastError]);
  useEffect(() => {
    load();
    apiClient<any>('/admin/courses').then((r) => setCourses((r.items || r).map((c: any) => ({ id: c.id, title: c.title })))).catch(() => undefined);
  }, [load]);

  const remove = async (e: AdminEvent) => {
    if (!confirm(`Delete "${e.title}"? This cannot be undone.`)) return;
    try {
      await apiClient(`/admin/events/${e.id}`, { method: 'DELETE' });
      success('Event deleted', e.title);
      load();
    } catch (err: any) {
      toastError('Could not delete', err.message);
    }
  };

  if (viewing) return <div className="max-w-6xl"><Registrations event={viewing} onBack={() => { setViewing(null); load(); }} /></div>;

  const now = Date.now();
  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2"><CalendarDays className="w-6 h-6 text-indigo-400" /> Events &amp; programmes</h1>
          <p className="text-sm text-slate-400 mt-1">Workshops, seminars, webinars and programmes with online registration, seat limits and a waiting list.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/events" target="_blank"><Button variant="outline"><ExternalLink className="w-4 h-4" /> Events page</Button></Link>
          <Button variant="primary" onClick={() => setEditing(blank())}><Plus className="w-4 h-4" /> New event</Button>
        </div>
      </div>

      {editing && (
        <EventEditor
          key={editing.id || 'new'}
          initial={editing}
          courses={courses}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {!events ? (
        <div className="space-y-3">{[1, 2].map((n) => <div key={n} className="h-24 rounded-2xl skeleton" />)}</div>
      ) : events.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">No events yet. Press <strong>New event</strong> to create your first workshop.</Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-[#e2e8f0]">
            {events.map((e) => {
              const past = new Date(e.endsAt).getTime() < now;
              return (
                <li key={e.id} className="p-4 flex flex-col lg:flex-row lg:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <Badge variant={STATUS_TONE[e.status]}>{titleCase(e.status)}</Badge>
                      <Badge variant="purple">{titleCase(e.type)}</Badge>
                      {past && <Badge variant="slate">Finished</Badge>}
                    </p>
                    <p className="mt-1 font-bold text-ink">{e.title}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(e.startsAt)} · {e.mode === 'ONLINE' ? 'Online' : e.venue} · {e.fee > 0 ? `₹${e.fee}` : 'Free'}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {e.counts?.registered ?? 0}{e.capacity ? ` / ${e.capacity}` : ''}</span>
                    {!!e.counts?.waitlisted && <Badge variant="warning">{e.counts.waitlisted} waiting</Badge>}
                    {!!e.counts?.attended && <Badge variant="success">{e.counts.attended} attended</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => setViewing(e)}>Registrations</Button>
                    <Button size="sm" variant="outline" onClick={() => { setEditing(e); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</Button>
                    {e.status !== 'DRAFT' && <Link href={`/events/${e.slug}`} target="_blank"><Button size="sm" variant="ghost"><ExternalLink className="w-3.5 h-3.5" /></Button></Link>}
                    {user?.role === Role.ADMIN && (
                      <Button size="sm" variant="ghost" aria-label={`Delete ${e.title}`} onClick={() => remove(e)}><Trash2 className="w-3.5 h-3.5 text-rose-400" /></Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
