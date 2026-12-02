'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Role } from '@academy/shared';
import { apiClient, authHeaders, getApiBase } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';
import { Card } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { formatDate } from '../../../lib/utils';
import { Award, Eye, Save, Upload, X, Search, FileDown, Ban } from 'lucide-react';

interface Signatory { name: string; title: string; signatureFileId?: string | null }
interface Template { heading: string; statement: string; signatory1: Signatory; signatory2: Signatory; signatory2IsInstructor: boolean; showFinalScore: boolean }

async function authedBlob(path: string, init: RequestInit = {}) {
  const res = await fetch(`${getApiBase()}${path}`, { ...init, headers: authHeaders(init.headers, init.body as any), credentials: 'include' });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error?.message || 'Request failed');
  }
  return res.blob();
}

function SignatureField({ label, value, onChange, canEdit }: { label: string; value?: string | null; onChange: (id: string | null) => void; canEdit: boolean }) {
  const { error: toastError } = useToast();
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let url: string | null = null;
    if (value && canEdit) {
      authedBlob(`/admin/certificate-template/signature/${value}`).then((b) => setSrc((url = URL.createObjectURL(b)))).catch(() => setSrc(null));
    } else setSrc(null);
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [value, canEdit]);

  const upload = async (f?: File) => {
    if (!f) return;
    if (!['image/png', 'image/jpeg'].includes(f.type)) return toastError('Use a PNG or JPG', 'A PNG with a transparent background looks best.');
    if (f.size > 1024 * 1024) return toastError('Image too large', 'Keep the signature under 1 MB.');
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', f);
      const res = await fetch(`${getApiBase()}/admin/certificate-template/signature`, { method: 'POST', body, headers: authHeaders(undefined, body), credentials: 'include' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json?.error?.message || 'Upload failed');
      onChange(json.data.id);
    } catch (e: any) {
      toastError('Upload failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-ink">{label}</p>
      <div className="flex items-center gap-3">
        <div className="w-40 h-14 rounded-lg border border-dashed border-[#cbd5e1] bg-white flex items-center justify-center overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src ? <img src={src} alt="Signature" className="max-h-12 max-w-[9rem] object-contain" /> : <span className="text-[11px] text-slate-500">No signature</span>}
        </div>
        {canEdit && (
          <div className="flex gap-1.5">
            <label className={`inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-indigo-800 text-xs font-semibold text-indigo-300 cursor-pointer ${busy ? 'opacity-60' : ''}`}>
              <Upload className="w-3.5 h-3.5" /> {value ? 'Replace' : 'Upload'}
              <input type="file" accept="image/png,image/jpeg" className="hidden" disabled={busy} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            {value && <Button size="sm" variant="ghost" onClick={() => onChange(null)} aria-label="Remove signature"><X className="w-3.5 h-3.5" /></Button>}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CertificatesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;
  const { success, error: toastError } = useToast();
  const [t, setT] = useState<Template | null>(null);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [certs, setCerts] = useState<any[] | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiClient<Template>('/admin/certificate-template').then((x) => { setT(x); setSaved(JSON.stringify(x)); }).catch((e) => toastError('Could not load the template', e.message));
  }, [toastError]);

  const loadCerts = useCallback(() => {
    apiClient<any[]>(`/admin/certificates${search ? `?search=${encodeURIComponent(search)}` : ''}`).then(setCerts).catch((e) => toastError('Could not load certificates', e.message));
  }, [search, toastError]);
  useEffect(() => {
    const id = setTimeout(loadCerts, 250);
    return () => clearTimeout(id);
  }, [loadCerts]);

  if (!t) return <div className="h-96 rounded-2xl skeleton max-w-6xl" />;
  const dirty = JSON.stringify(t) !== saved;
  const sig = (k: 'signatory1' | 'signatory2', patch: Partial<Signatory>) => setT({ ...t, [k]: { ...t[k], ...patch } });

  const preview = async () => {
    try {
      const blob = await authedBlob('/admin/certificate-template/preview', { method: 'POST', body: JSON.stringify(t), headers: { 'Content-Type': 'application/json' } });
      window.open(URL.createObjectURL(blob), '_blank');
    } catch (e: any) {
      toastError('Preview failed', e.message);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const res = await apiClient<Template>('/admin/certificate-template', { method: 'PUT', body: JSON.stringify(t) });
      setT(res);
      setSaved(JSON.stringify(res));
      success('Template saved', 'New certificates use it. Certificates already issued keep the signatories they were issued with.');
    } catch (e: any) {
      toastError('Could not save', e.message);
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (c: any) => {
    const reason = window.prompt(`Revoke certificate ${c.certificateId} for ${c.student.name}? The verify page will show it as revoked.\n\nReason:`, '');
    if (reason === null) return;
    try {
      await apiClient(`/admin/certificates/${c.certificateId}/revoke`, { method: 'POST', body: JSON.stringify({ reason }) });
      success('Certificate revoked', c.certificateId);
      loadCerts();
    } catch (e: any) {
      toastError('Could not revoke', e.message);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2"><Award className="w-6 h-6 text-indigo-400" /> Certificates</h1>
        <p className="text-sm text-slate-400 mt-1">The ADSIGN certificate design, the signatures printed on it, and every certificate issued.</p>
      </div>

      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-bold text-ink">Certificate template</h2>
          <div className="flex gap-2">
            <Button variant="outline" onClick={preview}><Eye className="w-4 h-4" /> Preview PDF</Button>
            {isAdmin && <Button variant="primary" onClick={save} isLoading={busy} disabled={!dirty}><Save className="w-4 h-4" /> Save template</Button>}
          </div>
        </div>
        {!isAdmin && <p className="text-xs text-slate-500">You can preview the design; a main admin changes it.</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Heading" value={t.heading} maxLength={60} disabled={!isAdmin} onChange={(e) => setT({ ...t, heading: e.target.value })} />
          <Input label="Completion statement" value={t.statement} maxLength={160} disabled={!isAdmin} onChange={(e) => setT({ ...t, statement: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[#e2e8f0] p-4 space-y-3">
            <p className="font-semibold text-ink">Signature 1 (left)</p>
            <Input label="Name" placeholder="e.g. Avijit Dutta" value={t.signatory1.name} maxLength={80} disabled={!isAdmin} onChange={(e) => sig('signatory1', { name: e.target.value })} />
            <Input label="Title" value={t.signatory1.title} maxLength={80} disabled={!isAdmin} onChange={(e) => sig('signatory1', { title: e.target.value })} />
            <SignatureField label="Signature image" value={t.signatory1.signatureFileId} canEdit={isAdmin} onChange={(id) => sig('signatory1', { signatureFileId: id })} />
          </div>
          <div className="rounded-xl border border-[#e2e8f0] p-4 space-y-3">
            <p className="font-semibold text-ink">Signature 2 (right)</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={t.signatory2IsInstructor} disabled={!isAdmin} onChange={(e) => setT({ ...t, signatory2IsInstructor: e.target.checked })} className="w-4 h-4 accent-indigo-600" />
              Print each course&apos;s own instructor name
            </label>
            {!t.signatory2IsInstructor && <Input label="Name" value={t.signatory2.name} maxLength={80} disabled={!isAdmin} onChange={(e) => sig('signatory2', { name: e.target.value })} />}
            <Input label="Title" value={t.signatory2.title} maxLength={80} disabled={!isAdmin} onChange={(e) => sig('signatory2', { title: e.target.value })} />
            <SignatureField label="Signature image (optional)" value={t.signatory2.signatureFileId} canEdit={isAdmin} onChange={(id) => sig('signatory2', { signatureFileId: id })} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={t.showFinalScore} disabled={!isAdmin} onChange={(e) => setT({ ...t, showFinalScore: e.target.checked })} className="w-4 h-4 accent-indigo-600" />
          Show the final assessment score on the certificate
        </label>
        <p className="text-xs text-slate-500">Tip: sign on white paper, take a photo, and remove the background (any free online tool) to get a clean PNG. Changes apply to certificates issued from now on.</p>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e2e8f0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-bold text-ink">Issued certificates</h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, Student ID, course or certificate no." aria-label="Search certificates" className="h-9 w-full rounded-xl border border-[#cbd5e1] bg-white pl-9 pr-3 text-sm text-ink" />
          </div>
        </div>
        {!certs ? (
          <div className="p-6"><div className="h-20 rounded-xl skeleton" /></div>
        ) : certs.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No certificates found.</p>
        ) : (
          <ul className="divide-y divide-[#e2e8f0]">
            {certs.map((c) => (
              <li key={c.certificateId} className="px-5 py-3 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-ink">{c.student.name} <span className="text-xs font-normal text-slate-500">{c.student.studentId}</span></p>
                  <p className="text-xs text-slate-500 truncate">{c.course.title} · <span className="font-code">{c.certificateId}</span> · {formatDate(c.issuedAt)}</p>
                </div>
                <Badge variant={c.status === 'VALID' ? 'success' : 'danger'}>{c.status === 'VALID' ? 'Valid' : 'Revoked'}</Badge>
                <div className="flex gap-1.5">
                  <a href={c.pdfUrl} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="outline"><FileDown className="w-3.5 h-3.5" /> PDF</Button></a>
                  {isAdmin && c.status === 'VALID' && <Button size="sm" variant="ghost" onClick={() => revoke(c)}><Ban className="w-3.5 h-3.5 text-rose-400" /> <span className="text-rose-400">Revoke</span></Button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
