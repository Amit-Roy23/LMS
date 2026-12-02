'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Role } from '@academy/shared';
import { apiClient } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { formatDateTime } from '../../../lib/utils';
import { LayoutTemplate, Plus, ExternalLink, Copy, Trash2, Eye, Inbox, X } from 'lucide-react';

interface PageRow {
  id: string;
  slug: string;
  title: string;
  status: 'DRAFT' | 'PUBLISHED';
  views: number;
  leads: number;
  blockCount: number;
  updatedAt: string;
}

const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 80);

export default function LandingPagesList() {
  const router = useRouter();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [pages, setPages] = useState<PageRow[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', slug: '' });
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    apiClient<PageRow[]>('/admin/landing-pages').then(setPages).catch((e) => toastError('Could not load pages', e.message));
  }, [toastError]);
  useEffect(load, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const page = await apiClient<PageRow>('/admin/landing-pages', { method: 'POST', body: JSON.stringify(form) });
      router.push(`/admin/landing-pages/${page.id}`);
    } catch (err: any) {
      toastError('Could not create', err.message);
      setBusy(false);
    }
  };

  const duplicate = async (p: PageRow) => {
    try {
      const copy = await apiClient<PageRow>(`/admin/landing-pages/${p.id}/duplicate`, { method: 'POST' });
      success('Copied', `"${copy.title}" saved as a draft.`);
      load();
    } catch (err: any) {
      toastError('Could not copy', err.message);
    }
  };

  const remove = async (p: PageRow) => {
    if (!confirm(`Delete "${p.title}"? The link /lp/${p.slug} will stop working.`)) return;
    try {
      await apiClient(`/admin/landing-pages/${p.id}`, { method: 'DELETE' });
      success('Deleted', p.title);
      load();
    } catch (err: any) {
      toastError('Could not delete', err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2"><LayoutTemplate className="w-6 h-6 text-indigo-400" /> Landing pages</h1>
          <p className="text-sm text-slate-400 mt-1">Build campaign pages for ads and social media from ready-made blocks. Every lead is tagged with the page it came from.</p>
        </div>
        <Button variant="primary" onClick={() => setCreating(true)}><Plus className="w-4 h-4" /> New landing page</Button>
      </div>

      {creating && (
        <Card className="p-5 sm:p-6 animate-fade-up">
          <form onSubmit={create} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-ink">New landing page</h2>
              <button type="button" aria-label="Close" onClick={() => setCreating(false)} className="p-1.5 rounded-lg text-slate-500 hover:bg-cream-100"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Page title" placeholder="e.g. Graphic Design admissions – December" value={form.title} onChange={(e) => { const title = e.target.value; setForm({ title, slug: slugTouched ? form.slug : slugify(title) }); }} required minLength={3} />
              <div>
                <Input label="Link" value={form.slug} onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: slugify(e.target.value) }); }} required minLength={3} />
                <p className="mt-1 text-xs text-slate-500">Page address: /lp/{form.slug || 'your-link'}</p>
              </div>
            </div>
            <p className="text-xs text-slate-500">The page starts with a ready-made layout (headline, benefits, courses, reviews and an enquiry form) that you can change.</p>
            <Button type="submit" variant="primary" isLoading={busy}>Create and edit</Button>
          </form>
        </Card>
      )}

      {!pages ? (
        <div className="space-y-3">{[1, 2].map((n) => <div key={n} className="h-20 rounded-2xl skeleton" />)}</div>
      ) : pages.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">No landing pages yet. Press <strong>New landing page</strong> to build one for your next campaign.</Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-[#e2e8f0]">
            {pages.map((p) => (
              <li key={p.id} className="p-4 flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="flex items-center gap-2">
                    <Badge variant={p.status === 'PUBLISHED' ? 'success' : 'slate'}>{p.status === 'PUBLISHED' ? 'Published' : 'Draft'}</Badge>
                    <span className="font-bold text-ink truncate">{p.title}</span>
                  </p>
                  <p className="text-xs text-slate-500 font-code mt-0.5">/lp/{p.slug} · {p.blockCount} blocks · updated {formatDateTime(p.updatedAt)}</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-400 shrink-0">
                  <span className="inline-flex items-center gap-1" title="Visits"><Eye className="w-3.5 h-3.5" /> {p.views}</span>
                  <span className="inline-flex items-center gap-1" title="Enquiries from this page"><Inbox className="w-3.5 h-3.5" /> {p.leads}</span>
                  <span title="Enquiries per 100 visits">{p.views ? `${((p.leads / p.views) * 100).toFixed(1)}% conversion` : '–'}</span>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link href={`/admin/landing-pages/${p.id}`}><Button size="sm" variant="primary">Edit</Button></Link>
                  {p.status === 'PUBLISHED' && <Link href={`/lp/${p.slug}`} target="_blank"><Button size="sm" variant="outline"><ExternalLink className="w-3.5 h-3.5" /> Open</Button></Link>}
                  <Button size="sm" variant="ghost" onClick={() => duplicate(p)} aria-label={`Copy ${p.title}`}><Copy className="w-3.5 h-3.5" /></Button>
                  {user?.role === Role.ADMIN && <Button size="sm" variant="ghost" onClick={() => remove(p)} aria-label={`Delete ${p.title}`}><Trash2 className="w-3.5 h-3.5 text-rose-400" /></Button>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
