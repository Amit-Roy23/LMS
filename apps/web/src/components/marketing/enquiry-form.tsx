'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../lib/api';
import { track } from '../../lib/analytics';
import { Input, Textarea } from '../ui/input';
import { Button } from '../ui/button';
import { CheckCircle2, Send } from 'lucide-react';
import { parseEnquiryOptions, DEFAULT_FIRST_OPTION, TOPIC_PREFIX } from '../../lib/enquiry-options';

interface EnquiryFormProps {
  /** Pre-selects the course (course page) */
  courseId?: string;
  courseTitle?: string;
  /** Where the lead came from, shown in the admin inbox */
  source: string;
  compact?: boolean;
  /** Pre-filled question, e.g. the plan a visitor chose */
  initialMessage?: string;
  /** Landing page / campaign the lead belongs to (shown in the Enquiries inbox) */
  campaign?: string;
}

/** utm_* parameters from the visitor's link, so ad campaigns can be measured per lead. */
function readUtm(): Record<string, string> | undefined {
  if (typeof window === 'undefined') return undefined;
  const sp = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    const v = sp.get(k);
    if (v) out[k] = v.slice(0, 120);
  }
  return Object.keys(out).length ? out : undefined;
}

/** Website enquiry form: saved to the admin Enquiries inbox and announced to the admissions team. */
export function EnquiryForm({ courseId, courseTitle, source, compact, initialMessage, campaign }: EnquiryFormProps) {
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  // Dropdown entries: value is a course id, or "topic:<text>" for a custom topic set in the Console
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  const [firstLabel, setFirstLabel] = useState(DEFAULT_FIRST_OPTION);
  const [form, setForm] = useState({ name: '', phone: '', email: '', courseId: courseId || '', message: initialMessage || '', website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (courseId) return;
    let cancelled = false;
    Promise.all([
      apiClient<any>('/courses?limit=100').then((res) => (res.items || res).map((c: any) => ({ id: c.id, title: c.title }))).catch(() => []),
      apiClient<any>('/site-config').then((c) => parseEnquiryOptions(c?.settings?.['enquiry.courseOptions'])).catch(() => null),
    ]).then(([list, saved]: [{ id: string; title: string }[], ReturnType<typeof parseEnquiryOptions>]) => {
      if (cancelled) return;
      setCourses(list);
      if (!saved) {
        setOptions(list.map((c) => ({ value: c.id, label: c.title })));
        return;
      }
      setFirstLabel(saved.first);
      const byId = new Map(list.map((c) => [c.id, c.title]));
      // A course that was unpublished or deleted since is simply left out
      setOptions(
        saved.items.flatMap((it) =>
          'course' in it ? (byId.has(it.course) ? [{ value: it.course, label: byId.get(it.course)! }] : []) : [{ value: TOPIC_PREFIX + it.text, label: it.text }]
        )
      );
    });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // The short form's question is optional: no question means "please call me"; a very short one is kept with it.
    const fallback = courseTitle ? `Please call me about ${courseTitle}.` : 'Please call me back.';
    const typed = form.message.trim();
    const baseMessage = typed.length >= 5 ? typed : typed ? `${fallback} ${typed}` : fallback;
    // A custom topic (not a course) travels in the message, so the team sees it in the Enquiries inbox
    const topic = form.courseId.startsWith(TOPIC_PREFIX) ? form.courseId.slice(TOPIC_PREFIX.length) : '';
    const message = (topic ? `Interested in: ${topic}\n${baseMessage}` : baseMessage).slice(0, 1000);
    const sendCourseId = topic ? undefined : form.courseId || undefined;
    setBusy(true);
    setError(null);
    try {
      await apiClient('/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          courseId: sendCourseId,
          message,
          source,
          campaign: campaign || undefined,
          utm: readUtm(),
        }),
      });
      track('generate_lead', { source, course: courseTitle || topic || courses.find((c) => c.id === form.courseId)?.title || undefined });
      setDone(true);
    } catch (err: any) {
      setError(err.message || 'Could not send your enquiry');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-800 bg-emerald-50 p-5 text-center space-y-2 animate-scale-in" role="status">
        <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
        <p className="font-bold text-ink">Thank you, {form.name.split(' ')[0] || 'we got it'}!</p>
        <p className="text-sm text-slate-400">Our admissions team will call or WhatsApp you shortly, usually within one working day.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {/* Honeypot: hidden from people, filled by bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" aria-hidden="true" />
      <div className={compact ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
        <Input label="Your name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
        <Input label="Mobile / WhatsApp" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required minLength={8} />
      </div>
      <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      {!courseId && (
        <div className="space-y-1.5">
          <label htmlFor="enquiry-course" className="block text-sm font-medium text-ink">Course of interest</label>
          <select id="enquiry-course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="h-11 w-full rounded-xl border border-[#cbd5e1] bg-white px-3 text-sm text-ink">
            <option value="">{firstLabel}</option>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      )}
      {compact ? (
        // Client (video 6): "Ask an advisor" needs a place to write the question
        <Textarea label="Your question (optional)" placeholder="Batch timings, fees, EMI, career support…" rows={3} maxLength={1000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
      ) : (
        <Textarea label="Your question" placeholder="Batch timings, fees, EMI, career support…" rows={4} maxLength={1000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required minLength={5} />
      )}
      {error && <p className="text-sm font-medium text-rose-400" role="alert">{error}</p>}
      <Button type="submit" variant="primary" className="w-full" isLoading={busy}>
        <Send className="w-4 h-4" /> {compact ? (form.message.trim() ? 'Send my question' : 'Request a call back') : 'Send enquiry'}
      </Button>
      <p className="text-xs text-slate-500">We use your details only to answer this enquiry.</p>
    </form>
  );
}
