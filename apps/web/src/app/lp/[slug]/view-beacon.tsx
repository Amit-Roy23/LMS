'use client';

import { useEffect } from 'react';
import { getApiBase } from '../../../lib/api';

/** Counts one view per visitor session (cached server renders are not counted). */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `lp-view-${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* private mode: still count */
    }
    fetch(`${getApiBase()}/landing-pages/${encodeURIComponent(slug)}/view`, { method: 'POST', keepalive: true }).catch(() => undefined);
  }, [slug]);
  return null;
}
