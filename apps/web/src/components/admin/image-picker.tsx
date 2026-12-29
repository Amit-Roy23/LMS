'use client';

import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Upload, Trash2, Loader2, Link2 } from 'lucide-react';
import { authHeaders, getApiBase } from '../../lib/api';
import { useToast } from '../../providers/toast-provider';
import { Button } from '../ui/button';

const MAX_BYTES = 3 * 1024 * 1024; // the server's limit (Vercel accepts request bodies up to ~4.5 MB)
const MAX_SIDE = 2400; // longest side kept; larger photos (phone cameras) are scaled down

/**
 * Phone photos are often 4000+ px and several MB. Scale anything big down in the browser before
 * uploading so it fits the limit and the website stays fast. PNG/WebP keep their transparency.
 */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('This image could not be read'));
      i.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale === 1 && file.size <= MAX_BYTES * 0.8) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const encode = (type: string, quality?: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
    // WebP keeps transparency and is small; browsers that cannot write WebP fall back to PNG (transparent) or JPEG
    let blob = await encode('image/webp', 0.86);
    if (!blob || blob.type !== 'image/webp') blob = file.type === 'image/jpeg' ? await encode('image/jpeg', 0.86) : await encode('image/png');
    if (!blob) return file;
    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'image'}.${ext}`, { type: blob.type });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function upload(file: File, endpoint: string): Promise<string> {
  const body = new FormData();
  body.append('file', file, file.name);
  const res = await fetch(`${getApiBase()}${endpoint}`, { method: 'POST', body, headers: authHeaders(undefined, body), credentials: 'include' });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.error?.message || 'Upload failed');
  return json.data.url as string;
}

/**
 * Image field for the Console: click the picture (or "Choose image") to pick a file. On a computer
 * this opens the file explorer, on a phone the photo gallery or camera. The picture is uploaded and its
 * address saved; a web link can still be pasted for an image that lives elsewhere.
 */
export function ImagePicker({
  label,
  value,
  onChange,
  hint,
  optional = false,
  aspect = 'aspect-[16/9]',
  pad = false,
  disabled = false,
  endpoint = '/admin/images',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  optional?: boolean;
  aspect?: string;
  pad?: boolean;
  disabled?: boolean;
  endpoint?: string;
}) {
  const { error: toastError } = useToast();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [broken, setBroken] = useState(false);
  const id = useRef(`img-${Math.random().toString(36).slice(2, 8)}`).current;

  const pick = async (f?: File) => {
    if (!f) return;
    if (!/^image\//.test(f.type)) return toastError('Not an image', 'Choose a JPG, PNG or WebP picture.');
    setBusy(true);
    try {
      const file = await shrink(f);
      if (file.size > MAX_BYTES) throw new Error('This image is larger than 3 MB even after resizing. Try a smaller picture.');
      setBroken(false);
      onChange(await upload(file, endpoint));
    } catch (e: any) {
      toastError('Upload failed', e.message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  const open = () => !disabled && !busy && ref.current?.click();

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-ink" id={id}>
        {label} {optional && <span className="text-slate-500 font-normal">(optional)</span>}
      </p>
      <button
        type="button"
        onClick={open}
        disabled={disabled || busy}
        aria-labelledby={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        title={value ? 'Click to change the picture' : 'Click to choose a picture'}
        className={`group relative w-full ${aspect} max-w-sm rounded-lg border-2 border-dashed ${value ? 'border-[#e2e8f0]' : 'border-adblue/40 hover:border-adblue'} bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)_50%/16px_16px] overflow-hidden flex items-center justify-center transition-colors disabled:cursor-not-allowed ${pad ? 'p-4' : ''}`}
      >
        {value && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" onError={() => setBroken(true)} className="max-w-full max-h-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-1 px-3 text-center text-xs text-slate-500">
            <span className="w-11 h-11 rounded-full bg-adblue/10 text-adblue flex items-center justify-center group-hover:bg-adblue group-hover:text-white transition-colors">
              <ImageIcon className="w-5 h-5" />
            </span>
            <span className="font-semibold text-adblue">{value ? 'Picture not found, click to choose another' : 'Click to choose a picture'}</span>
            <span>From your computer, or your phone's gallery</span>
          </span>
        )}
        {value && !broken && !disabled && (
          <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center transition-colors">
            <span className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow transition-opacity">
              <ImageIcon className="w-4 h-4" /> Change picture
            </span>
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 bg-white/75 flex flex-col items-center justify-center gap-1 text-xs font-semibold text-adblue">
            <Loader2 className="w-6 h-6 animate-spin" /> Uploading…
          </span>
        )}
      </button>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {!disabled && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={open} disabled={busy}>
            <Upload className="w-4 h-4" /> {value ? 'Change picture' : 'Choose picture'}
          </Button>
          {optional && value && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange('')} disabled={busy}>
              <Trash2 className="w-4 h-4" /> Remove
            </Button>
          )}
          <button type="button" onClick={() => setShowLink((s) => !s)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-adblue">
            <Link2 className="w-3.5 h-3.5" /> {showLink ? 'Hide link' : 'Use a web link instead'}
          </button>
        </div>
      )}
      {showLink && !disabled && (
        <input
          type="url"
          value={value}
          onChange={(e) => {
            setBroken(false);
            onChange(e.target.value.trim());
          }}
          placeholder="https://…"
          aria-label={`${label}: web link`}
          className="w-full max-w-sm h-9 rounded-md border border-[#e2e8f0] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-adblue/30"
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}
