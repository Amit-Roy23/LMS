'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Role, DEFAULT_HOME_CONTENT, DEFAULT_PLAN_PRICES, PLAN_KEYS, videoKind, type HomeContent, type PlanKey } from '@academy/shared';
import { useCatalog, categoriesOf } from '../../../lib/catalog';
import { apiClient, authHeaders, getApiBase } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Input, Textarea } from '../../../components/ui/input';
import { ExternalLink, Upload, Trash2, Plus, ArrowUp, ArrowDown, Save, RotateCcw, Image as ImageIcon, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';

type Tab = 'photos' | 'offer' | 'partners' | 'testimonials' | 'creatives' | 'numbers' | 'plans';
const TABS: [Tab, string][] = [
  ['photos', 'Photos & video'],
  ['offer', 'Offer of the month'],
  ['partners', 'Associate institutes'],
  ['testimonials', 'Testimonials'],
  ['creatives', 'Student creatives'],
  ['numbers', 'Headline numbers'],
  ['plans', 'Plan prices'],
];

const PLAN_LABEL: Record<PlanKey, string> = { learner: 'Learner (Beginner)', innovator: 'Innovator (Beginner + Intermediate)', master: 'Master (all levels)' };
/** Whole rupees from a number field; empty counts as 0. */
const toRupees = (v: string) => Math.max(0, Math.min(10_000_000, Math.round(Number(v.replace(/[^\d.]/g, '')) || 0)));

const newId = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Upload a website image (JPG, PNG or WebP up to 3 MB) and return its public address. */
async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file, file.name);
  const res = await fetch(`${getApiBase()}/admin/home-content/image`, { method: 'POST', body, headers: authHeaders(undefined, body), credentials: 'include' });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.error?.message || 'Upload failed');
  return json.data.url as string;
}

/** Image picker: preview, upload, or paste an address; shows the recommended size. */
function ImageField({ label, value, onChange, hint, optional = false, aspect = 'aspect-[16/9]', pad = false }: { label: string; value: string; onChange: (v: string) => void; hint: string; optional?: boolean; aspect?: string; pad?: boolean }) {
  const { error: toastError } = useToast();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) return toastError('Image too large', 'Use an image up to 3 MB (WebP or JPG at the recommended size is usually far smaller).');
    setBusy(true);
    try {
      onChange(await uploadImage(f));
    } catch (e: any) {
      toastError('Upload failed', e.message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-ink">
        {label} {optional && <span className="text-slate-500 font-normal">(optional)</span>}
      </p>
      <div className={`relative ${aspect} max-w-sm rounded-lg border border-[#e2e8f0] bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)_50%/16px_16px] overflow-hidden flex items-center justify-center ${pad ? 'p-4' : ''}`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="max-w-full max-h-full object-contain" />
        ) : (
          <span className="flex flex-col items-center text-xs text-slate-500"><ImageIcon className="w-6 h-6 mb-1" /> No image</span>
        )}
        {busy && (
          <span className="absolute inset-0 bg-white/70 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-adblue" /></span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()} disabled={busy}>
          <Upload className="w-4 h-4" /> {value ? 'Replace' : 'Upload'}
        </Button>
        {optional && value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange('')}>
            <Trash2 className="w-4 h-4" /> Remove
          </Button>
        )}
      </div>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function VideoField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint: string }) {
  const ok = !value || videoKind(value) !== null;
  return (
    <div>
      <Input label={label} value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder="https://www.youtube.com/watch?v=…" error={ok ? undefined : 'Use a YouTube or Vimeo link, or a direct .mp4 / .webm address'} />
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-sm font-medium text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-[#0064AE]" />
      {label}
    </label>
  );
}

/** Up / down / remove buttons for list items. */
function ItemTools({ i, n, move, remove }: { i: number; n: number; move: (from: number, to: number) => void; remove: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <Button type="button" variant="ghost" size="sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp className="w-4 h-4" /></Button>
      <Button type="button" variant="ghost" size="sm" aria-label="Move down" disabled={i === n - 1} onClick={() => move(i, i + 1)}><ArrowDown className="w-4 h-4" /></Button>
      <Button type="button" variant="ghost" size="sm" aria-label="Remove" onClick={remove}><Trash2 className="w-4 h-4 text-rose-500" /></Button>
    </div>
  );
}

const moved = <T,>(arr: T[], from: number, to: number) => {
  const copy = [...arr];
  const [x] = copy.splice(from, 1);
  copy.splice(to, 0, x);
  return copy;
};

export default function HomePageManager() {
  const { user } = useAuth();
  const { success, error: toastError, info } = useToast();
  const [c, setC] = useState<HomeContent | null>(null);
  const [saved, setSaved] = useState('');
  const [tab, setTab] = useState<Tab>('photos');
  const [busy, setBusy] = useState(false);
  const isMainAdmin = user?.role === Role.ADMIN;
  const catalog = useCatalog();
  const categoryNames = useMemo(() => categoriesOf(catalog || []).map((x) => x.name), [catalog]);

  useEffect(() => {
    apiClient<HomeContent>('/admin/home-content')
      .then((d) => {
        setC(d);
        setSaved(JSON.stringify(d));
      })
      .catch((e) => toastError('Could not load the home page content', e.message));
  }, [toastError]);

  const dirty = useMemo(() => !!c && JSON.stringify(c) !== saved, [c, saved]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!c) return <div className="h-64 rounded-xl skeleton" />;

  const set = <K extends keyof HomeContent>(k: K, v: HomeContent[K]) => setC({ ...c, [k]: v });
  const patch = <K extends 'hero' | 'categories' | 'features' | 'instructors' | 'offer' | 'partners'>(k: K, v: Partial<HomeContent[K]>) => setC({ ...c, [k]: { ...c[k], ...v } });

  const save = async () => {
    setBusy(true);
    try {
      const d = await apiClient<HomeContent>('/admin/home-content', { method: 'PUT', body: JSON.stringify(c) });
      setC(d);
      setSaved(JSON.stringify(d));
      success('Home page saved', 'Changes appear on the website within about 30 seconds.');
    } catch (e: any) {
      toastError('Not saved', e.message);
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm('Restore the original artwork and remove all saved home page changes (testimonials, creatives, logos, photos and plan prices)?')) return;
    setBusy(true);
    try {
      const d = await apiClient<HomeContent>('/admin/home-content', { method: 'DELETE' });
      setC(d);
      setSaved(JSON.stringify(d));
      info('Original artwork restored');
    } catch (e: any) {
      toastError('Could not restore', e.message);
    } finally {
      setBusy(false);
    }
  };

  const homeTestimonials = c.testimonials.filter((t) => t.showOnHome).length;
  const homeCreatives = c.creatives.filter((x) => x.showOnHome).length;

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Home page</h1>
          <p className="text-sm text-slate-400">Photos, the hero video, the offer of the month, institute logos, testimonials, student creatives, headline numbers and plan prices.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#e2e8f0] text-xs font-semibold text-ink hover:bg-cream-100">
            <ExternalLink className="w-4 h-4" /> View home page
          </Link>
          {isMainAdmin && (
            <Button variant="outline" size="sm" onClick={reset} disabled={busy}>
              <RotateCcw className="w-4 h-4" /> Restore original artwork
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Home page sections">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`h-9 px-3.5 rounded-lg text-sm font-semibold border transition-colors ${tab === k ? 'bg-adblue text-white border-adblue' : 'bg-white text-ink border-[#e2e8f0] hover:border-adblue'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'photos' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-bold text-ink">Hero (top of the page)</h2>
              <p className="text-sm text-slate-400">The photo beside "learn from anywhere, anytime". The play button opens the video in a pop-up.</p>
            </div>
            <ImageField label="Hero photo" value={c.hero.image} onChange={(v) => patch('hero', { image: v })} hint="Cut-out PNG or WebP on a transparent background, about 1100 × 800 px." aspect="aspect-[559/400]" />
            <Input label="Photo description (for screen readers and Google)" value={c.hero.imageAlt} maxLength={160} onChange={(e) => patch('hero', { imageAlt: e.target.value })} />
            <VideoField label="Video for the play button" value={c.hero.videoUrl} onChange={(v) => patch('hero', { videoUrl: v })} hint="YouTube or Vimeo link, or a direct .mp4 address. Leave empty to hide the play button." />
            <Input label="Video title" value={c.hero.videoTitle} maxLength={120} onChange={(e) => patch('hero', { videoTitle: e.target.value })} />
            <Input label='"Know more" link' value={c.hero.knowMoreLink} placeholder="/about" onChange={(e) => patch('hero', { knowMoreLink: e.target.value.trim() })} />
          </Card>

          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-bold text-ink">Course categories section</h2>
              <p className="text-sm text-slate-400">The blue section with the "WOW!!" photo above the category cards.</p>
            </div>
            <ImageField label="Background with the model (computers)" optional value={c.categories.background} onChange={(v) => patch('categories', { background: v })} hint="Full-width JPG or WebP, 1920 × 1360 px, model centred near the top." aspect="aspect-[1920/1363]" />
            <ImageField label="Model cut-out (phones)" optional value={c.categories.person} onChange={(v) => patch('categories', { person: v })} hint="Transparent PNG or WebP, about 900 × 720 px. Also used on computers when there is no background." aspect="aspect-[896/719]" />
          </Card>

          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-bold text-ink">"Everything you need to succeed" photo</h2>
              <p className="text-sm text-slate-400">Two crops of the same photo: wide for computers, taller for phones and tablets.</p>
            </div>
            <ImageField label="Wide photo (computers)" value={c.features.image} onChange={(v) => patch('features', { image: v })} hint="JPG or WebP, about 972 × 461 px." aspect="aspect-[972/461]" />
            <ImageField label="Taller photo (phones)" optional value={c.features.imageTall} onChange={(v) => patch('features', { imageTall: v })} hint="JPG or WebP, about 972 × 550 px." aspect="aspect-[972/550]" />
            <Input label="Photo description" value={c.features.imageAlt} maxLength={160} onChange={(e) => patch('features', { imageAlt: e.target.value })} />
          </Card>

          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-bold text-ink">Instructors section</h2>
              <p className="text-sm text-slate-400">The red panel beside "Learn from our expert instructors".</p>
            </div>
            <ImageField label="Background" optional value={c.instructors.background} onChange={(v) => patch('instructors', { background: v })} hint="JPG or WebP, about 1000 × 720 px." aspect="aspect-[999/717]" />
            <ImageField label="Instructor cut-out" optional value={c.instructors.person} onChange={(v) => patch('instructors', { person: v })} hint="Transparent PNG or WebP, about 460 × 700 px." aspect="aspect-[458/700]" />
            <VideoField label="Video for the play button" value={c.instructors.videoUrl} onChange={(v) => patch('instructors', { videoUrl: v })} hint="Optional. Without one, the play button plays the hero video. YouTube or Vimeo link, or a direct .mp4 address." />
          </Card>
        </div>
      )}

      {tab === 'offer' && (
        <Card className="p-6 space-y-5 max-w-4xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-ink">Offer of the month</h2>
              <p className="text-sm text-slate-400">Shown on the home page and the courses page. Change the artwork each month.</p>
            </div>
            <Toggle checked={c.offer.visible} onChange={(v) => patch('offer', { visible: v })} label="Show on the website" />
          </div>
          <ImageField label="Artwork for computers" optional value={c.offer.desktopImage} onChange={(v) => patch('offer', { desktopImage: v })} hint="Complete artwork, 1240 × 332 px (JPG, PNG or WebP)." aspect="aspect-[1240/332]" />
          <ImageField label="Artwork for phones" optional value={c.offer.mobileImage} onChange={(v) => patch('offer', { mobileImage: v })} hint="Portrait or square version, 720 × 650 px. Without it, phones show the computer artwork." aspect="aspect-[720/652]" />
          <Input label="Link when the artwork is clicked" value={c.offer.link} placeholder="/contact?topic=Admissions or https://…" onChange={(e) => patch('offer', { link: e.target.value.trim() })} />
          <Toggle checked={c.offer.openInNewTab} onChange={(v) => patch('offer', { openInNewTab: v })} label="Open the link in a new tab" />
          <Textarea label="Text of the artwork (read by screen readers and Google)" rows={2} maxLength={200} value={c.offer.alt} onChange={(e) => patch('offer', { alt: e.target.value })} />
        </Card>
      )}

      {tab === 'partners' && (
        <Card className="p-6 space-y-5 max-w-4xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-ink">"Trusted by more than … institutes"</h2>
              <p className="text-sm text-slate-400">A scrolling strip of institute logos. Keep it hidden until the logos are ready.</p>
            </div>
            <Toggle checked={c.partners.visible} onChange={(v) => patch('partners', { visible: v })} label="Show on the website" />
          </div>
          <Input label='Number shown in the heading (e.g. "14+")' value={c.partners.countLabel} maxLength={12} onChange={(e) => patch('partners', { countLabel: e.target.value })} />
          {c.partners.logos.map((p, i) => (
            <div key={p.id} className="rounded-lg border border-[#e2e8f0] p-4 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4">
              <ImageField label="Logo" value={p.logo} onChange={(v) => patch('partners', { logos: c.partners.logos.map((x, j) => (j === i ? { ...x, logo: v } : x)) })} hint="PNG or WebP, about 400 × 160 px, transparent or white background." aspect="aspect-[5/2]" pad />
              <div className="space-y-3">
                <div className="flex justify-end"><ItemTools i={i} n={c.partners.logos.length} move={(a, b) => patch('partners', { logos: moved(c.partners.logos, a, b) })} remove={() => patch('partners', { logos: c.partners.logos.filter((_, j) => j !== i) })} /></div>
                <Input label="Institute name" value={p.name} maxLength={80} onChange={(e) => patch('partners', { logos: c.partners.logos.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                <Input label="Website (optional)" value={p.link} placeholder="https://…" onChange={(e) => patch('partners', { logos: c.partners.logos.map((x, j) => (j === i ? { ...x, link: e.target.value.trim() } : x)) })} />
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" disabled={c.partners.logos.length >= 40} onClick={() => patch('partners', { logos: [...c.partners.logos, { id: newId('p'), name: '', logo: '', link: '' }] })}>
            <Plus className="w-4 h-4" /> Add institute
          </Button>
          {c.partners.visible && c.partners.logos.length === 0 && <p className="text-sm text-amber-600">Add at least one logo, otherwise the section stays hidden.</p>}
        </Card>
      )}

      {tab === 'testimonials' && (
        <div className="space-y-4 max-w-5xl">
          <Card className="p-4 text-sm text-slate-400">
            Ticked stories appear on the home page (the first five, in this order); all stories appear on the <Link href="/testimonials" target="_blank" className="text-adblue font-semibold">Learner stories</Link> page.{' '}
            <Badge variant={homeTestimonials > 5 ? 'warning' : 'slate'}>{homeTestimonials} ticked for the home page</Badge>
          </Card>
          {c.testimonials.map((t, i) => (
            <Card key={t.id} className="p-5 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5">
              <ImageField label="Learner photo" optional value={t.photo} onChange={(v) => set('testimonials', c.testimonials.map((x, j) => (j === i ? { ...x, photo: v } : x)))} hint="Cut-out PNG or WebP, about 500 × 730 px." aspect="aspect-[251/367]" />
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Toggle checked={t.showOnHome} onChange={(v) => set('testimonials', c.testimonials.map((x, j) => (j === i ? { ...x, showOnHome: v } : x)))} label="Show on the home page" />
                  <ItemTools i={i} n={c.testimonials.length} move={(a, b) => set('testimonials', moved(c.testimonials, a, b))} remove={() => set('testimonials', c.testimonials.filter((_, j) => j !== i))} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_110px] gap-3">
                  <Input label="Learner name" value={t.name} maxLength={80} onChange={(e) => set('testimonials', c.testimonials.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  <Input label="Course / degree" placeholder="BTECH Computer Science" value={t.program} maxLength={80} onChange={(e) => set('testimonials', c.testimonials.map((x, j) => (j === i ? { ...x, program: e.target.value } : x)))} />
                  <Input label="Year" placeholder="2025" value={t.year} maxLength={10} onChange={(e) => set('testimonials', c.testimonials.map((x, j) => (j === i ? { ...x, year: e.target.value } : x)))} />
                </div>
                <Textarea label="What the learner said" rows={3} maxLength={300} value={t.quote} onChange={(e) => set('testimonials', c.testimonials.map((x, j) => (j === i ? { ...x, quote: e.target.value } : x)))} />
                <VideoField label="Video story (optional)" value={t.videoUrl} onChange={(v) => set('testimonials', c.testimonials.map((x, j) => (j === i ? { ...x, videoUrl: v } : x)))} hint="Shows the red play button on the card." />
              </div>
            </Card>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() => set('testimonials', [...c.testimonials, { id: newId('t'), name: '', photo: '', quote: '', program: '', year: String(new Date().getFullYear()), videoUrl: '', showOnHome: true }])}
            disabled={c.testimonials.length >= 60}
          >
            <Plus className="w-4 h-4" /> Add testimonial
          </Button>
        </div>
      )}

      {tab === 'creatives' && (
        <div className="space-y-4 max-w-5xl">
          <Card className="p-4 text-sm text-slate-400">
            The first five ticked creatives appear in "Student Project Showcase" (the fourth one is shown wide); all of them appear on the{' '}
            <Link href="/creatives" target="_blank" className="text-adblue font-semibold">All creatives</Link> page.{' '}
            <Badge variant={homeCreatives > 5 ? 'warning' : 'slate'}>{homeCreatives} ticked for the home page</Badge>
          </Card>
          {c.creatives.map((x, i) => {
            const upd = (v: Partial<HomeContent['creatives'][number]>) => set('creatives', c.creatives.map((y, j) => (j === i ? { ...y, ...v } : y)));
            return (
              <Card key={x.id} className="p-5 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5">
                <ImageField label="Image" value={x.image} onChange={(v) => upd({ image: v })} hint="Square JPG or WebP, at least 900 × 900 px." aspect="aspect-square" />
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Toggle checked={x.showOnHome} onChange={(v) => upd({ showOnHome: v })} label="Show on the home page" />
                    <ItemTools i={i} n={c.creatives.length} move={(a, b) => set('creatives', moved(c.creatives, a, b))} remove={() => set('creatives', c.creatives.filter((_, j) => j !== i))} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Title" value={x.title} maxLength={100} onChange={(e) => upd({ title: e.target.value })} />
                    <Input label="Student name (optional)" value={x.student} maxLength={80} onChange={(e) => upd({ student: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-3">
                    <label className="block">
                      <span className="block text-sm font-medium text-ink">Opens as</span>
                      <select value={x.type} onChange={(e) => upd({ type: e.target.value as any })} className="mt-1.5 w-full h-10 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm">
                        <option value="image">Picture (enlarges)</option>
                        <option value="video">Video (plays in a pop-up)</option>
                        <option value="link">Website or link (opens in a new tab)</option>
                      </select>
                    </label>
                    {x.type === 'video' ? (
                      <VideoField label="Video link" value={x.url} onChange={(v) => upd({ url: v })} hint="YouTube, Vimeo or .mp4." />
                    ) : x.type === 'link' ? (
                      <div>
                        <Input label="Website address" value={x.url} placeholder="https://www.student-project.com" onChange={(e) => upd({ url: e.target.value.trim() })} />
                        <p className="mt-1 text-xs text-slate-500">For a website or app project: use a screenshot as the image. Clicking it opens the live site in a new tab.</p>
                      </div>
                    ) : (
                      <p className="self-end pb-2 text-xs text-slate-500 flex items-center gap-1.5"><Eye className="w-4 h-4" /> Visitors see the image enlarged.</p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
          <Button type="button" variant="outline" onClick={() => set('creatives', [...c.creatives, { id: newId('c'), title: '', student: '', image: '', type: 'image', url: '', showOnHome: true }])} disabled={c.creatives.length >= 200}>
            <Plus className="w-4 h-4" /> Add creative
          </Button>
        </div>
      )}

      {tab === 'plans' && (() => {
        const plans = c.plans || DEFAULT_PLAN_PRICES;
        const setPlans = (next: Partial<HomeContent['plans']>) => set('plans', { ...plans, ...next });
        const unused = categoryNames.filter((n) => !plans.byCategory.some((r) => r.category.toLowerCase() === n.toLowerCase()));
        const priceInput = (label: string, value: number, onChange: (n: number) => void, placeholder?: string) => (
          <Input label={label} inputMode="numeric" value={value ? String(value) : ''} placeholder={placeholder} onChange={(e) => onChange(toRupees(e.target.value))} />
        );
        return (
          <div className="space-y-5 max-w-4xl">
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="font-bold text-ink">Standard prices</h2>
                <p className="text-sm text-slate-400">
                  Each plan is for one category the learner chooses. Learner includes the Beginner courses of that category, Innovator Beginner + Intermediate, and Master every level, including courses added later. These prices apply to every category unless a category has its own price below.
                </p>
              </div>
              {PLAN_KEYS.map((k) => (
                <div key={k} className="grid grid-cols-1 sm:grid-cols-[220px_1fr_1fr] gap-3 items-end">
                  <p className="text-sm font-semibold text-ink pb-2.5">{PLAN_LABEL[k]}</p>
                  {priceInput('12 months (₹)', plans[k].annual, (n) => setPlans({ [k]: { ...plans[k], annual: n } } as any))}
                  {priceInput('24 months (₹)', plans[k].twoYear, (n) => setPlans({ [k]: { ...plans[k], twoYear: n } } as any))}
                </div>
              ))}
            </Card>

            <Card className="p-6 space-y-4">
              <div>
                <h2 className="font-bold text-ink">Category prices (optional)</h2>
                <p className="text-sm text-slate-400">Give a category its own price, for example when it has many more videos. Leave a box empty to use the standard price.</p>
              </div>
              {plans.byCategory.length === 0 && <p className="text-sm text-slate-500">Every category uses the standard prices.</p>}
              {plans.byCategory.map((row, i) => {
                const upd = (v: Partial<typeof row>) => setPlans({ byCategory: plans.byCategory.map((r, j) => (j === i ? { ...r, ...v } : r)) });
                return (
                  <div key={i} className="rounded-xl border border-[#e2e8f0] p-4 space-y-3">
                    <div className="flex items-end justify-between gap-3">
                      <label className="block flex-1 max-w-xs">
                        <span className="block text-sm font-medium text-ink">Category</span>
                        <select value={row.category} onChange={(e) => upd({ category: e.target.value })} className="mt-1.5 w-full h-10 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm">
                          {[row.category, ...unused].filter((n, j, a) => n && a.indexOf(n) === j).map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </label>
                      <Button type="button" variant="ghost" size="sm" aria-label="Remove this category price" onClick={() => setPlans({ byCategory: plans.byCategory.filter((_, j) => j !== i) })}>
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </Button>
                    </div>
                    {PLAN_KEYS.map((k) => (
                      <div key={k} className="grid grid-cols-1 sm:grid-cols-[220px_1fr_1fr] gap-3 items-end">
                        <p className="text-sm text-ink pb-2.5">{PLAN_LABEL[k]}</p>
                        {priceInput('12 months (₹)', row[k].annual, (n) => upd({ [k]: { ...row[k], annual: n } } as any), `Standard ${plans[k].annual}`)}
                        {priceInput('24 months (₹)', row[k].twoYear, (n) => upd({ [k]: { ...row[k], twoYear: n } } as any), `Standard ${plans[k].twoYear}`)}
                      </div>
                    ))}
                  </div>
                );
              })}
              <Button
                type="button"
                variant="outline"
                disabled={unused.length === 0}
                onClick={() => setPlans({ byCategory: [...plans.byCategory, { category: unused[0], learner: { annual: 0, twoYear: 0 }, innovator: { annual: 0, twoYear: 0 }, master: { annual: 0, twoYear: 0 } }] })}
              >
                <Plus className="w-4 h-4" /> Add a category price
              </Button>
              {catalog !== null && categoryNames.length === 0 && <p className="text-xs text-slate-500">Categories appear here once courses are published.</p>}
            </Card>
          </div>
        );
      })()}

      {tab === 'numbers' && (
        <Card className="p-6 space-y-5 max-w-3xl">
          <div>
            <h2 className="font-bold text-ink">Headline numbers (red band under the hero)</h2>
            <p className="text-sm text-slate-400">
              Leave empty to count automatically from the published courses (categories, courses, video lessons, assignments, quizzes). Or set six numbers yourself, e.g. "410+ Recorded Video Lessons".
            </p>
          </div>
          {c.stats.length === 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="success">Counting automatically</Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  set('stats', [
                    { value: '8+', label: 'Creative & IT Categories' },
                    { value: '25+', label: 'Course & Programs' },
                    { value: '410+', label: 'Recorded Video Lessons' },
                    { value: '50+', label: 'Practical Assignments' },
                    { value: '20+', label: 'AI Tools & Workflows' },
                    { value: '1:1', label: 'Personalised Guidance' },
                  ])
                }
              >
                Set the numbers myself
              </Button>
            </div>
          ) : (
            <>
              {c.stats.map((s, i) => (
                <div key={i} className="grid grid-cols-[110px_1fr_auto] gap-3 items-end">
                  <Input label="Number" value={s.value} maxLength={8} onChange={(e) => set('stats', c.stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                  <Input label="Label" value={s.label} maxLength={40} onChange={(e) => set('stats', c.stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <Button type="button" variant="ghost" size="sm" aria-label="Remove" onClick={() => set('stats', c.stats.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4 text-rose-500" /></Button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={c.stats.length >= 6} onClick={() => set('stats', [...c.stats, { value: '', label: '' }])}><Plus className="w-4 h-4" /> Add number</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => set('stats', [])}><EyeOff className="w-4 h-4" /> Count automatically instead</Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Save bar */}
      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-30 border-t border-[#e2e8f0] bg-white/95 backdrop-blur px-4 sm:px-6 py-3 flex items-center justify-end gap-3">
        <span className="text-sm text-slate-400 flex items-center gap-1.5">
          {dirty ? <><AlertCircle className="w-4 h-4 text-amber-500" /> Unsaved changes</> : 'All changes saved'}
        </span>
        {dirty && (
          <Button variant="ghost" size="sm" onClick={() => setC(JSON.parse(saved))} disabled={busy}>
            Discard
          </Button>
        )}
        <Button variant="primary" onClick={save} isLoading={busy} disabled={!dirty}>
          <Save className="w-4 h-4" /> Save home page
        </Button>
      </div>
      <p className="text-xs text-slate-500">Original artwork: {DEFAULT_HOME_CONTENT.creatives.length} creatives, {DEFAULT_HOME_CONTENT.testimonials.length} sample testimonials and the MIIT offer, from the client's Google Drive.</p>
    </div>
  );
}
