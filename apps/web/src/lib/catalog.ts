'use client';

import { useEffect, useState } from 'react';
import { apiClient } from './api';
import type { CourseCardData } from '../components/course/course-card';

// The last good list, in memory for this visit and in the browser for the next one. If the server or the
// database has a hiccup, visitors keep seeing the courses instead of an empty page, and the list is
// shown at once on a repeat visit while a fresh copy loads.
const CACHE_KEY = 'adsign.catalog.v1';
let current: CourseCardData[] | null = null;
let pending: Promise<CourseCardData[]> | null = null;
let lastFailed = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<(courses: CourseCardData[]) => void>();

/** True when the last attempt to load the catalogue failed (server or network), not merely empty. */
export const catalogFailed = () => lastFailed;

function readCache(): CourseCardData[] | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CACHE_KEY) || 'null');
    return Array.isArray(saved?.items) ? saved.items : null;
  } catch {
    return null;
  }
}

function writeCache(items: CourseCardData[]) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items }));
  } catch {
    /* private mode or full storage: the list still works for this visit */
  }
}

function publish(items: CourseCardData[]) {
  current = items;
  listeners.forEach((l) => l(items));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Three tries a few seconds apart, so a short hiccup never reaches the visitor. */
async function fetchCatalog(): Promise<CourseCardData[]> {
  let error: unknown;
  for (const delay of [0, 1500, 4000]) {
    if (delay) await wait(delay);
    try {
      const res = await apiClient<{ items: CourseCardData[] }>('/courses?limit=100');
      return res.items || [];
    } catch (err) {
      error = err;
    }
  }
  throw error;
}

/** While the server is unreachable, try again in the background and update every list on the page. */
function scheduleRetry() {
  if (retryTimer || typeof window === 'undefined') return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    loadCatalog();
  }, 20000);
}

/** Loads the public course catalogue once per page load and shares it between components. */
export function loadCatalog(): Promise<CourseCardData[]> {
  if (!pending) {
    pending = fetchCatalog()
      .then((items) => {
        lastFailed = false;
        writeCache(items);
        publish(items);
        return items;
      })
      .catch(() => {
        pending = null;
        lastFailed = true;
        scheduleRetry();
        const fallback = current && current.length ? current : typeof window !== 'undefined' ? readCache() : null;
        publish(fallback || []);
        return fallback || [];
      });
  }
  return pending;
}

/** Tries again now (a "Try again" button). */
export function retryCatalog() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  pending = null;
  return loadCatalog();
}

export function useCatalog(): CourseCardData[] | null {
  const [courses, setCourses] = useState<CourseCardData[] | null>(() => current);
  useEffect(() => {
    let alive = true;
    const listener = (c: CourseCardData[]) => alive && setCourses(c);
    listeners.add(listener);
    // Repeat visit: show the list from last time straight away; the fresh copy replaces it in a moment
    if (!current) {
      const cached = readCache();
      if (cached && cached.length) setCourses(cached);
    }
    loadCatalog().then(listener);
    return () => {
      alive = false;
      listeners.delete(listener);
    };
  }, []);
  return courses;
}

/**
 * Category names with course counts, in one fixed order used everywhere (home, menu, categories page,
 * course filters): the order categories were first used, so a new category is added at the end.
 */
export function categoriesOf(courses: CourseCardData[]): { name: string; count: number }[] {
  const seen = new Map<string, { name: string; count: number; first: number }>();
  for (const c of courses) {
    if (!c.category) continue;
    const t = c.createdAt ? new Date(c.createdAt).getTime() || 0 : 0;
    const e = seen.get(c.category);
    if (e) {
      e.count += 1;
      e.first = Math.min(e.first, t);
    } else seen.set(c.category, { name: c.category, count: 1, first: t });
  }
  return [...seen.values()].sort((a, b) => a.first - b.first || a.name.localeCompare(b.name)).map(({ name, count }) => ({ name, count }));
}
