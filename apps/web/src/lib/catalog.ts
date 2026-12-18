'use client';

import { useEffect, useState } from 'react';
import { apiClient } from './api';
import type { CourseCardData } from '../components/course/course-card';

let pending: Promise<CourseCardData[]> | null = null;
let lastFailed = false;

/** True when the last attempt to load the catalogue failed (server or network), not merely empty. */
export const catalogFailed = () => lastFailed;

/** Loads the public course catalogue once per page load and shares it between components. */
export function loadCatalog(): Promise<CourseCardData[]> {
  if (!pending) {
    pending = apiClient<{ items: CourseCardData[] }>('/courses?limit=100')
      .then((res) => {
        lastFailed = false;
        return res.items || [];
      })
      .catch(() => {
        pending = null;
        lastFailed = true;
        return [];
      });
  }
  return pending;
}

export function useCatalog(): CourseCardData[] | null {
  const [courses, setCourses] = useState<CourseCardData[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadCatalog().then((c) => alive && setCourses(c));
    return () => {
      alive = false;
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
