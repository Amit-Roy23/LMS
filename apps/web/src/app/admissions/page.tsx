import type { Metadata } from 'next';
import { ComingSoonPage } from '../../components/marketing/coming-soon';
import { withSeo } from '../../lib/site-server';

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/admissions', { title: 'Admissions Portal', description: 'Apply online for ADSIGN Skill Academy programmes, track your application and upload documents in one place.', alternates: { canonical: '/admissions' } });
}

export default function Page() {
  return <ComingSoonPage title="Admissions Portal" eyebrow="Admissions Portal" text="Apply online for ADSIGN Skill Academy programmes, track your application and upload documents in one place." topic="admissions" />;
}
