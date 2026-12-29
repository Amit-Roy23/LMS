'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ExternalLink, FileText, Loader2, X } from 'lucide-react';
import { apiClient } from '../../lib/api';
import { Markdown } from './markdown';
import { PolicyBody } from './policy-body';

interface PolicyData {
  title: string;
  content: string;
  updatedAt: string | null;
}

const PATH = '/subscription-policy';
// One copy per visit: opening the pop-up again is instant
let cached: PolicyData | null = null;

const updatedLabel = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }) : null;

/**
 * Client: the Subscription Policy opens in a pop-up over the page instead of taking the visitor away.
 * It is still a real link to /subscription-policy, so "open in new tab", a middle click or a page
 * without JavaScript go to the full page. The wording is the same one a main admin edits in
 * Console → Website pages.
 */
export function SubscriptionPolicyLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <a
        href={PATH}
        className={className}
        aria-haspopup="dialog"
        onClick={(e) => {
          // Let the browser handle new-tab / new-window clicks
          if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </a>
      {open ? <SubscriptionPolicyModal onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function SubscriptionPolicyModal({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<PolicyData | null>(cached);
  const [failed, setFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<Element | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    apiClient<PolicyData>('/site-pages/subscription-policy')
      .then((d) => {
        cached = d;
        setData(d);
      })
      .catch(() => {
        if (!cached) setFailed(true);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Escape closes; the page behind does not scroll; focus moves in and comes back on close
  useEffect(() => {
    lastFocus.current = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      html.style.overflow = prevOverflow;
      (lastFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [onClose]);

  const updated = data ? updatedLabel(data.updatedAt) : null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6" role="presentation">
      <div className="absolute inset-0 bg-night-950/65 backdrop-blur-[2px] animate-fade-in" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-policy-title"
        className="relative w-full sm:max-w-3xl 2xl:max-w-4xl max-h-[92vh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-xl bg-white shadow-lift border-b-[6px] border-adblue animate-scale-in"
      >
        <header className="flex items-start gap-3 px-5 sm:px-8 pt-5 sm:pt-7 pb-4 border-b border-grey3">
          <span className="w-10 h-10 2xl:w-12 2xl:h-12 rounded-full bg-adred/10 text-adred flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 2xl:w-6 2xl:h-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="subscription-policy-title" className="font-display text-xl sm:text-2xl 2xl:text-[28px] font-extrabold text-ink leading-tight">
              {data?.title || 'Subscription Policy'}
            </h2>
            {updated ? <p className="mt-0.5 text-xs sm:text-sm text-slate-500">Last updated: {updated}</p> : null}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 hover:bg-grey2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-adblue shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8 py-6">
          {data ? (
            <PolicyBody>
              <Markdown source={data.content} />
              <p>
                Questions? Write to us through the <Link href="/contact" onClick={onClose}>contact page</Link>. We reply within 2 working days.
              </p>
            </PolicyBody>
          ) : failed ? (
            <div className="py-10 text-center">
              <p className="text-ink font-semibold">The policy could not be loaded just now.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={load} className="h-10 px-5 rounded-md bg-adblue text-white text-sm font-button font-bold hover:brightness-110">Try again</button>
                <a href={PATH} className="h-10 px-5 inline-flex items-center rounded-md border border-adblue text-adblue text-sm font-button font-bold hover:bg-adblue hover:text-white">Open the policy page</a>
              </div>
            </div>
          ) : (
            <div className="py-16 flex items-center justify-center gap-2 text-slate-500" role="status">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading the policy…
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-4 border-t border-grey3">
          <a href={PATH} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-semibold text-adblue hover:underline">
            Open as a full page <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button type="button" onClick={onClose} className="h-10 2xl:h-11 px-6 rounded-md bg-adblue text-white text-sm 2xl:text-base font-button font-bold hover:brightness-110">
            Close
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}
