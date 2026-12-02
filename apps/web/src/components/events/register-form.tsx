'use client';

import React, { useState } from 'react';
import { apiClient } from '../../lib/api';
import { track } from '../../lib/analytics';
import { useAuth } from '../../providers/auth-provider';
import { Input, Textarea } from '../ui/input';
import { CheckCircle2, Clock3, Send } from 'lucide-react';

/** Event registration form. Signed-in visitors get their details filled in. */
export function EventRegisterForm({ slug, title, full }: { slug: string; title: string; full: boolean }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ status: string; message: string } | null>(null);
  const [prefilled, setPrefilled] = useState(false);

  if (user && !prefilled) {
    setPrefilled(true);
    setForm((f) => ({ ...f, name: f.name || user.name || '', email: f.email || user.email || '', phone: f.phone || (user as any).phone || '' }));
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiClient<{ status: string; message: string; duplicate: boolean }>(`/events/${slug}/register`, { method: 'POST', body: JSON.stringify(form) });
      if (!res.duplicate) track('generate_lead', { source: 'EVENT', event: title });
      setDone(res);
    } catch (err: any) {
      setError(err.message || 'Could not register');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    const waiting = done.status === 'WAITLISTED';
    return (
      <div className={`rounded-xl border p-5 text-center space-y-2 animate-scale-in ${waiting ? 'border-amber-800 bg-amber-50' : 'border-emerald-800 bg-emerald-50'}`} role="status">
        {waiting ? <Clock3 className="w-8 h-8 text-amber-400 mx-auto" /> : <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />}
        <p className="font-bold text-ink">{waiting ? 'You are on the waiting list' : 'You are registered!'}</p>
        <p className="text-sm text-slate-400">{done.message}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" aria-hidden="true" />
      <Input label="Your name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
      <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      <Input label="Mobile / WhatsApp" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required minLength={8} />
      <Input label="City (optional)" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} maxLength={80} />
      <Textarea label="Anything we should know? (optional)" rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={500} />
      {error && <p className="text-sm text-adred" role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="w-full h-11 rounded-md bg-adblue text-white font-button font-bold inline-flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-60">
        <Send className="w-4 h-4" /> {busy ? 'Registering…' : full ? 'Join the waiting list' : 'Register now'}
      </button>
      <p className="text-[11px] text-slate-500">We use your details only for this event. You will get a confirmation email.</p>
    </form>
  );
}
