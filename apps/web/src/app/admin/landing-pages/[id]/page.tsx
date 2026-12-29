'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { apiClient } from '../../../../lib/api';
import { useToast } from '../../../../providers/toast-provider';
import { useCatalog } from '../../../../lib/catalog';
import { Card } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { Badge } from '../../../../components/ui/badge';
import { Input, Textarea } from '../../../../components/ui/input';
import { LandingBlock, Block, BlockType } from '../../../../components/landing/blocks';
import { formatDateTime } from '../../../../lib/utils';
import { ArrowLeft, ArrowUp, ArrowDown, Copy, Trash2, Plus, Save, ExternalLink, Eye, Inbox, Monitor, Smartphone, ChevronDown, ChevronRight } from 'lucide-react';
import { ImagePicker } from '../../../../components/admin/image-picker';

type Field = { key: string; label: string; kind: 'text' | 'textarea' | 'link' | 'image' | 'number'; max?: number; hint?: string };
type ListField = { key: string; label: string; item: Field[]; max: number };

const LINK_HINT = '#enquire = the form on this page, /courses = a site page, or https://…';

/** What each ready-made block contains and how it is edited. */
const BLOCKS: Record<BlockType, { label: string; help: string; fields: Field[]; list?: ListField; make: () => Omit<Block, 'id'> }> = {
  hero: {
    label: 'Headline (hero)',
    help: 'Big headline at the top, with a button.',
    fields: [
      { key: 'eyebrow', label: 'Small line above', kind: 'text', max: 80 },
      { key: 'heading', label: 'Headline (blue)', kind: 'text', max: 140 },
      { key: 'highlight', label: 'Headline end (red)', kind: 'text', max: 140 },
      { key: 'text', label: 'Text', kind: 'textarea', max: 500 },
      { key: 'buttonText', label: 'Button text', kind: 'text', max: 40 },
      { key: 'buttonLink', label: 'Button link', kind: 'link', hint: LINK_HINT },
      { key: 'image', label: 'Image (optional)', kind: 'image' },
    ],
    make: () => ({ type: 'hero', eyebrow: '', heading: 'Your headline', highlight: '', text: '', buttonText: 'Get a call back', buttonLink: '#enquire', image: '' }) as any,
  },
  text: { label: 'Text', help: 'A heading and paragraphs (## headings, - bullets, **bold**).', fields: [{ key: 'heading', label: 'Heading', kind: 'text', max: 140 }, { key: 'body', label: 'Text', kind: 'textarea', max: 8000 }], make: () => ({ type: 'text', heading: '', body: '' }) as any },
  features: { label: 'Benefits', help: 'Up to 12 benefit cards.', fields: [{ key: 'heading', label: 'Heading', kind: 'text', max: 140 }], list: { key: 'items', label: 'Benefits', max: 12, item: [{ key: 'title', label: 'Title', kind: 'text', max: 100 }, { key: 'text', label: 'Text', kind: 'textarea', max: 300 }] }, make: () => ({ type: 'features', heading: 'Why join', items: [{ title: '', text: '' }] }) as any },
  stats: { label: 'Numbers band', help: 'Red band with up to 6 numbers.', fields: [], list: { key: 'items', label: 'Numbers', max: 6, item: [{ key: 'value', label: 'Number', kind: 'text', max: 20 }, { key: 'label', label: 'Label', kind: 'text', max: 60 }] }, make: () => ({ type: 'stats', items: [{ value: '500+', label: 'Students trained' }] }) as any },
  courses: { label: 'Courses', help: 'Course cards: pick courses, or show a category.', fields: [{ key: 'heading', label: 'Heading', kind: 'text', max: 140 }, { key: 'text', label: 'Text', kind: 'text', max: 300 }, { key: 'limit', label: 'How many', kind: 'number' }], make: () => ({ type: 'courses', heading: 'Our courses', text: '', category: '', courseSlugs: [], limit: 3 }) as any },
  testimonials: { label: 'Student reviews', help: 'Shows real 4 and 5-star reviews.', fields: [{ key: 'heading', label: 'Heading', kind: 'text', max: 140 }], make: () => ({ type: 'testimonials', heading: 'What our students say' }) as any },
  faq: { label: 'Questions (FAQ)', help: 'Up to 20 questions and answers.', fields: [{ key: 'heading', label: 'Heading', kind: 'text', max: 140 }], list: { key: 'items', label: 'Questions', max: 20, item: [{ key: 'q', label: 'Question', kind: 'text', max: 200 }, { key: 'a', label: 'Answer', kind: 'textarea', max: 1000 }] }, make: () => ({ type: 'faq', heading: 'Questions', items: [{ q: '', a: '' }] }) as any },
  form: { label: 'Enquiry form', help: 'Leads are tagged with this page in Enquiries. Buttons linking to #enquire jump here.', fields: [{ key: 'heading', label: 'Heading', kind: 'text', max: 140 }, { key: 'text', label: 'Text', kind: 'text', max: 300 }], make: () => ({ type: 'form', heading: 'Talk to an advisor', text: '', courseSlug: '' }) as any },
  cta: { label: 'Call to action', help: 'Dark band with a button.', fields: [{ key: 'heading', label: 'Heading', kind: 'text', max: 140 }, { key: 'text', label: 'Text', kind: 'text', max: 300 }, { key: 'buttonText', label: 'Button text', kind: 'text', max: 40 }, { key: 'buttonLink', label: 'Button link', kind: 'link', hint: LINK_HINT }], make: () => ({ type: 'cta', heading: 'Seats are limited', text: '', buttonText: 'Book a free call', buttonLink: '#enquire' }) as any },
  image: { label: 'Image', help: 'A wide image with a caption.', fields: [{ key: 'src', label: 'Image', kind: 'image' }, { key: 'alt', label: 'Description (for screen readers)', kind: 'text', max: 160 }, { key: 'caption', label: 'Caption', kind: 'text', max: 200 }], make: () => ({ type: 'image', src: '', alt: '', caption: '' }) as any },
  video: { label: 'YouTube video', help: 'Paste a YouTube link.', fields: [{ key: 'youtubeUrl', label: 'YouTube link', kind: 'text', max: 300 }, { key: 'caption', label: 'Caption', kind: 'text', max: 200 }], make: () => ({ type: 'video', youtubeUrl: '', caption: '' }) as any },
  event: { label: 'Event', help: 'Promote one of your events with its date and seats.', fields: [], make: () => ({ type: 'event', eventSlug: '' }) as any },
};

const newId = () => `b${Math.random().toString(36).slice(2, 9)}`;

function FieldInput({ f, value, onChange }: { f: Field; value: any; onChange: (v: any) => void }) {
  if (f.kind === 'textarea') return <Textarea label={f.label} rows={3} value={value ?? ''} maxLength={f.max} onChange={(e) => onChange(e.target.value)} />;
  if (f.kind === 'image')
    return <ImagePicker label={f.label.replace(/\s*\(optional\)/i, '')} optional={/optional/i.test(f.label)} value={value ?? ''} onChange={onChange} hint={f.hint || 'Wide JPG or WebP, about 1600 × 900 px.'} />;
  if (f.kind === 'number') return <Input label={f.label} type="number" min={1} max={12} value={value ?? 3} onChange={(e) => onChange(Number(e.target.value) || 1)} />;
  return (
    <div>
      <Input label={f.label} value={value ?? ''} maxLength={f.max} onChange={(e) => onChange(e.target.value)} />
      {f.hint && <p className="mt-1 text-[11px] text-slate-500">{f.hint}</p>}
    </div>
  );
}

function BlockEditor({ b, onChange, courses, events }: { b: Block; onChange: (b: Block) => void; courses: { slug: string; title: string; category?: string | null }[]; events: { slug: string; title: string }[] }) {
  const def = BLOCKS[b.type];
  const set = (k: string, v: any) => onChange({ ...(b as any), [k]: v });
  const list = def.list ? ((b as any)[def.list.key] as any[]) || [] : [];
  const categories = Array.from(new Set(courses.map((c) => c.category).filter(Boolean))) as string[];
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">{def.help}</p>
      {def.fields.map((f) => <FieldInput key={f.key} f={f} value={(b as any)[f.key]} onChange={(v) => set(f.key, v)} />)}

      {b.type === 'courses' && (
        <div className="space-y-2">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">Category (used when no course is ticked)</label>
            <select value={b.category} onChange={(e) => set('category', e.target.value)} className="h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
              <option value="">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <p className="text-sm font-medium text-ink">Or pick courses</p>
          <div className="max-h-40 overflow-y-auto rounded-lg border border-[#e2e8f0] p-2 space-y-1">
            {courses.map((c) => (
              <label key={c.slug} className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={b.courseSlugs.includes(c.slug)} onChange={(e) => set('courseSlugs', e.target.checked ? [...b.courseSlugs, c.slug] : b.courseSlugs.filter((s) => s !== c.slug))} className="accent-indigo-600" />
                {c.title}
              </label>
            ))}
          </div>
        </div>
      )}
      {b.type === 'form' && (
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">Course (pre-selected in the form)</label>
          <select value={b.courseSlug} onChange={(e) => set('courseSlug', e.target.value)} className="h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
            <option value="">Let the visitor choose</option>
            {courses.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
          </select>
        </div>
      )}
      {b.type === 'event' && (
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">Event</label>
          <select value={b.eventSlug} onChange={(e) => set('eventSlug', e.target.value)} className="h-10 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
            <option value="">Choose a published event</option>
            {events.map((ev) => <option key={ev.slug} value={ev.slug}>{ev.title}</option>)}
          </select>
        </div>
      )}

      {def.list && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-ink">{def.list.label}</p>
          {list.map((item, i) => (
            <div key={i} className="rounded-lg border border-[#e2e8f0] p-3 space-y-2 bg-cream-100/40">
              {def.list!.item.map((f) => (
                <FieldInput key={f.key} f={f} value={item[f.key]} onChange={(v) => set(def.list!.key, list.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
              ))}
              <button type="button" onClick={() => set(def.list!.key, list.filter((_, j) => j !== i))} className="text-xs font-semibold text-rose-400">Remove</button>
            </div>
          ))}
          {list.length < def.list.max && (
            <Button type="button" size="sm" variant="outline" onClick={() => set(def.list!.key, [...list, Object.fromEntries(def.list!.item.map((f) => [f.key, '']))])}>
              <Plus className="w-3.5 h-3.5" /> Add
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default function LandingPageEditor() {
  const params = useParams();
  const id = String(params?.id || '');
  const { success, error: toastError } = useToast();
  const catalog = useCatalog();
  const [page, setPage] = useState<any>(null);
  const [saved, setSaved] = useState<string>('');
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'blocks' | 'settings' | 'leads'>('blocks');
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  const [leads, setLeads] = useState<any[] | null>(null);
  const [events, setEvents] = useState<{ slug: string; title: string }[]>([]);

  useEffect(() => {
    apiClient<any>(`/admin/landing-pages/${id}`)
      .then((p) => {
        setPage(p);
        setSaved(JSON.stringify(p));
      })
      .catch((e) => toastError('Could not load page', e.message));
    apiClient<{ upcoming: any[] }>('/events').then((r) => setEvents(r.upcoming.filter((e) => e.status === 'PUBLISHED'))).catch(() => undefined);
  }, [id, toastError]);

  useEffect(() => {
    if (tab === 'leads') apiClient<any[]>(`/admin/landing-pages/${id}/leads`).then(setLeads).catch((e) => toastError('Could not load leads', e.message));
  }, [tab, id, toastError]);

  const dirty = useMemo(() => page && JSON.stringify(page) !== saved, [page, saved]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!page) return <div className="h-96 rounded-2xl skeleton max-w-6xl" />;
  const blocks: Block[] = page.blocks || [];
  const setBlocks = (next: Block[]) => setPage({ ...page, blocks: next });
  const move = (i: number, d: number) => {
    const next = [...blocks];
    const [b] = next.splice(i, 1);
    next.splice(i + d, 0, b);
    setBlocks(next);
  };

  const save = async (status?: 'DRAFT' | 'PUBLISHED') => {
    setBusy(true);
    try {
      const body = { title: page.title, slug: page.slug, status: status || page.status, blocks, seoTitle: page.seoTitle || null, seoDescription: page.seoDescription || null, ogImage: page.ogImage || null };
      const res = await apiClient<any>(`/admin/landing-pages/${id}`, { method: 'PUT', body: JSON.stringify(body) });
      const next = { ...page, ...res };
      setPage(next);
      setSaved(JSON.stringify(next));
      success(res.status === 'PUBLISHED' ? 'Published' : 'Saved as draft', res.status === 'PUBLISHED' ? `Live at /lp/${res.slug}` : 'Not visible to the public yet.');
    } catch (err: any) {
      toastError('Could not save', err.message);
    } finally {
      setBusy(false);
    }
  };

  const courses = (catalog || []).map((c) => ({ slug: c.slug, title: c.title, category: c.category }));

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/admin/landing-pages" aria-label="Back to landing pages" className="p-2 rounded-lg hover:bg-cream-100"><ArrowLeft className="w-4 h-4" /></Link>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-ink truncate">{page.title}</h1>
            <p className="text-xs text-slate-500">
              <Badge variant={page.status === 'PUBLISHED' ? 'success' : 'slate'}>{page.status === 'PUBLISHED' ? 'Published' : 'Draft'}</Badge>{' '}
              <span className="font-code">/lp/{page.slug}</span> · <Eye className="inline w-3 h-3" /> {page.views} visits · <Inbox className="inline w-3 h-3" /> {page.leads} leads
              {dirty && <span className="ml-2 font-semibold text-amber-300">Unsaved changes</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {page.status === 'PUBLISHED' && <Link href={`/lp/${page.slug}`} target="_blank"><Button variant="outline"><ExternalLink className="w-4 h-4" /> Open</Button></Link>}
          <Button variant="outline" onClick={() => save('DRAFT')} isLoading={busy} disabled={busy}><Save className="w-4 h-4" /> {page.status === 'PUBLISHED' ? 'Unpublish' : 'Save draft'}</Button>
          <Button variant="primary" onClick={() => save('PUBLISHED')} isLoading={busy} disabled={busy}>{page.status === 'PUBLISHED' ? 'Save & keep live' : 'Publish'}</Button>
        </div>
      </div>

      <div className="flex gap-2">
        {([['blocks', 'Blocks'], ['settings', 'Page settings'], ['leads', `Leads (${page.leads})`]] as const).map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)} className={`h-9 px-3.5 rounded-xl text-sm font-semibold border ${tab === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-[#e2e8f0] text-slate-400'}`}>{l}</button>
        ))}
      </div>

      {tab === 'settings' && (
        <Card className="p-5 sm:p-6 space-y-4 max-w-3xl">
          <Input label="Page title (for your team and the browser tab)" value={page.title} onChange={(e) => setPage({ ...page, title: e.target.value })} maxLength={140} />
          <div>
            <Input label="Link" value={page.slug} onChange={(e) => setPage({ ...page, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} maxLength={80} />
            <p className="mt-1 text-xs text-slate-500">Changing the link breaks ads and posts that use the old one.</p>
          </div>
          <Input label="Google title (optional, up to 70 characters)" value={page.seoTitle || ''} maxLength={70} onChange={(e) => setPage({ ...page, seoTitle: e.target.value })} />
          <Textarea label="Google description (optional, up to 200 characters)" rows={2} value={page.seoDescription || ''} maxLength={200} onChange={(e) => setPage({ ...page, seoDescription: e.target.value })} />
          <ImagePicker label="Share image for WhatsApp/Facebook" optional value={page.ogImage || ''} onChange={(v) => setPage({ ...page, ogImage: v })} aspect="aspect-[1200/630]" hint="1200 × 630 px JPG or PNG." />
          <p className="text-xs text-slate-500">Tip: add <span className="font-code">?utm_source=facebook&amp;utm_campaign=dec-admissions</span> to the link in your ads; each lead then shows which ad it came from.</p>
        </Card>
      )}

      {tab === 'leads' && (
        <Card className="overflow-hidden">
          {!leads ? (
            <div className="p-6"><div className="h-20 rounded-xl skeleton" /></div>
          ) : leads.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No enquiries from this page yet.</p>
          ) : (
            <ul className="divide-y divide-[#e2e8f0]">
              {leads.map((l) => (
                <li key={l.id} className="px-5 py-3 text-sm flex flex-col md:flex-row md:items-center gap-1 md:gap-4">
                  <span className="font-semibold text-ink w-48 shrink-0">{l.name}</span>
                  <span className="text-slate-400 flex-1 min-w-0 truncate">{l.phone} · {l.email}{l.course ? ` · ${l.course.title}` : ''}</span>
                  {l.utm && <span className="text-xs text-slate-500 font-code">{Object.entries(l.utm).map(([k, v]) => `${k.replace('utm_', '')}=${v}`).join(' ')}</span>}
                  <Badge variant="slate">{String(l.status).toLowerCase()}</Badge>
                  <span className="text-xs text-slate-500">{formatDateTime(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="px-5 py-3 border-t border-[#e2e8f0] text-xs text-slate-500">Follow up these leads in <Link href="/admin/enquiries" className="font-semibold text-indigo-400">Enquiries</Link>.</p>
        </Card>
      )}

      {tab === 'blocks' && (
        <div className="grid grid-cols-1 xl:grid-cols-[400px_1fr] gap-5 items-start">
          <div className="space-y-2">
            {blocks.map((b, i) => {
              const isOpen = open === b.id;
              return (
                <Card key={b.id} className="overflow-hidden">
                  <div className="flex items-center gap-2 px-3 py-2.5">
                    <button onClick={() => setOpen(isOpen ? null : b.id)} className="flex-1 min-w-0 flex items-center gap-2 text-left" aria-expanded={isOpen}>
                      {isOpen ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-ink">{BLOCKS[b.type].label}</span>
                        <span className="block text-[11px] text-slate-500 truncate">{(b as any).heading || (b as any).title || (b as any).eventSlug || (b as any).youtubeUrl || ''}</span>
                      </span>
                    </button>
                    <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="p-1.5 rounded hover:bg-cream-100 disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button aria-label="Move down" disabled={i === blocks.length - 1} onClick={() => move(i, 1)} className="p-1.5 rounded hover:bg-cream-100 disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button aria-label="Duplicate block" onClick={() => { const copy = { ...JSON.parse(JSON.stringify(b)), id: newId() }; const next = [...blocks]; next.splice(i + 1, 0, copy); setBlocks(next); }} className="p-1.5 rounded hover:bg-cream-100"><Copy className="w-3.5 h-3.5" /></button>
                    <button aria-label="Delete block" onClick={() => setBlocks(blocks.filter((x) => x.id !== b.id))} className="p-1.5 rounded hover:bg-cream-100"><Trash2 className="w-3.5 h-3.5 text-rose-400" /></button>
                  </div>
                  {isOpen && (
                    <div className="border-t border-[#e2e8f0] p-3">
                      <BlockEditor b={b} courses={courses} events={events} onChange={(nb) => setBlocks(blocks.map((x) => (x.id === b.id ? nb : x)))} />
                    </div>
                  )}
                </Card>
              );
            })}
            {adding ? (
              <Card className="p-3">
                <p className="text-sm font-bold text-ink mb-2">Add a block</p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(BLOCKS) as BlockType[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        const nb = { ...BLOCKS[t].make(), id: newId() } as Block;
                        setBlocks([...blocks, nb]);
                        setOpen(nb.id);
                        setAdding(false);
                      }}
                      className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-left hover:border-indigo-500"
                    >
                      <span className="block text-xs font-bold text-ink">{BLOCKS[t].label}</span>
                      <span className="block text-[10px] text-slate-500 leading-tight">{BLOCKS[t].help}</span>
                    </button>
                  ))}
                </div>
                <Button size="sm" variant="ghost" className="mt-2" onClick={() => setAdding(false)}>Cancel</Button>
              </Card>
            ) : (
              <Button variant="outline" className="w-full" onClick={() => setAdding(true)} disabled={blocks.length >= 30}><Plus className="w-4 h-4" /> Add block</Button>
            )}
          </div>

          <Card className="overflow-hidden xl:sticky xl:top-24">
            <div className="flex items-center justify-between px-4 py-2 border-b border-[#e2e8f0] bg-cream-100/50">
              <p className="text-xs font-semibold text-slate-500">{device === 'phone' ? 'Narrow preview (open the published page on a phone for the exact look)' : 'Live preview (what visitors see)'}</p>
              <div className="flex gap-1">
                <button aria-label="Desktop preview" onClick={() => setDevice('desktop')} className={`p-1.5 rounded ${device === 'desktop' ? 'bg-white shadow-sm' : ''}`}><Monitor className="w-4 h-4" /></button>
                <button aria-label="Phone preview" onClick={() => setDevice('phone')} className={`p-1.5 rounded ${device === 'phone' ? 'bg-white shadow-sm' : ''}`}><Smartphone className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="bg-grey1 max-h-[75vh] overflow-y-auto">
              <div className={`mx-auto bg-white ${device === 'phone' ? 'max-w-[390px] my-4 rounded-xl overflow-hidden shadow-lift' : ''}`}>
                {blocks.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">Add a block to start.</p> : blocks.map((b) => <LandingBlock key={b.id} b={b} campaign={page.slug} preview />)}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
