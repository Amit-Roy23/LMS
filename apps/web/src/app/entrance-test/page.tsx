import type { Metadata } from 'next';
import { ComingSoonPage } from '../../components/marketing/coming-soon';
import { withSeo } from '../../lib/site-server';

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/entrance-test', { title: 'Entrance Test', description: 'Take the ADSIGN entrance test online to find the right level and qualify for scholarships.', alternates: { canonical: '/entrance-test' } });
}

export default function Page() {
  return <ComingSoonPage title="Entrance Test" eyebrow="Entrance Test" text="Take the ADSIGN entrance test online to find the right level and qualify for scholarships." topic="the entrance test" />;
}
