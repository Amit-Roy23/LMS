'use client';

import { useEffect, useState } from 'react';
import { DEFAULT_HOME_CONTENT, type HomeContent } from '@academy/shared';
import { getApiBase } from './api';

let pending: Promise<HomeContent> | null = null;

/** Home page content from Console → Home page, loaded once per page view; the client's artwork if unavailable. */
export function loadHomeContent(): Promise<HomeContent> {
  if (!pending) {
    pending = fetch(`${getApiBase()}/home-content`)
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => (b?.success ? (b.data as HomeContent) : DEFAULT_HOME_CONTENT))
      .catch(() => {
        pending = null;
        return DEFAULT_HOME_CONTENT;
      });
  }
  return pending;
}

/** `initial` is the server-rendered copy (no flash of old artwork); otherwise the defaults until loaded. */
export function useHomeContent(initial?: HomeContent): HomeContent {
  const [content, setContent] = useState<HomeContent>(initial || DEFAULT_HOME_CONTENT);
  useEffect(() => {
    if (initial) return;
    let alive = true;
    loadHomeContent().then((c) => alive && setContent(c));
    return () => {
      alive = false;
    };
  }, [initial]);
  return content;
}
