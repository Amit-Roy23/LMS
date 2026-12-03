import type { Metadata } from 'next';
import { DEFAULT_HOME_CONTENT, type HomeContent } from '@academy/shared';
import { HomePage } from '../components/marketing/home-page';
import { fetchPublic } from '../lib/api';
import { withSeo } from '../lib/site-server';

export const revalidate = 30;

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/', { alternates: { canonical: '/' } });
}

export default async function Page() {
  // Photos, offer artwork, testimonials and creatives from Console → Home page
  const content = (await fetchPublic<HomeContent>('/home-content', 30)) || DEFAULT_HOME_CONTENT;
  return <HomePage content={content} />;
}
