'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * A number that counts up from 0 when it scrolls into view (once). The real value is rendered
 * first, so search engines, screen readers and visitors without JavaScript always see it; people
 * who turn off motion in their device settings just see the number.
 * Other values (e.g. "New", "31hrs 30mins") are shown as they are.
 */
export function CountUp({ value, duration = 1100, className }: { value: string; duration?: number; className?: string }) {
  // Only plain numbers count ("21", "4.8", "50+", "94%"); mixed text like "31hrs 30mins" stays as it is
  const match = /^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?([+%]?)$/.exec(value.trim());
  const commas = !!match && match[1].includes(',');
  const target = match ? Number(match[1].replace(/,/g, '') + (match[2] || '')) : NaN;
  const decimals = match && match[2] ? match[2].length - 1 : 0;
  const suffix = match ? match[3] : '';
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !Number.isFinite(target) || target === 0) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return;
    let frame = 0;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const n = target * eased;
        setShown((commas ? Math.floor(n).toLocaleString('en-US') : n.toFixed(decimals)) + suffix);
        if (t < 1) frame = requestAnimationFrame(tick);
        else setShown(value);
      };
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          run();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, decimals, suffix, commas, value, duration]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden>{shown}</span>
    </span>
  );
}
