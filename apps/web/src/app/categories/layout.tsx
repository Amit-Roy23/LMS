import type { Metadata } from 'next';
import { withSeo } from '../../lib/site-server';

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/categories', {
    title: 'All categories',
    description: 'Every ADSIGN Skill Academy course category with its number of courses. Pick a category to see its courses.',
    alternates: { canonical: '/categories' },
  });
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
