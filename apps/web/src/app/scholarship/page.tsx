import type { Metadata } from 'next';
import { ComingSoonPage } from '../../components/marketing/coming-soon';
import { withSeo } from '../../lib/site-server';

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/scholarship', { title: 'Scholarship', description: 'Merit and need-based scholarships for our programmes, with simple eligibility and a transparent selection.', alternates: { canonical: '/scholarship' } });
}

export default function Page() {
  return <ComingSoonPage title="Scholarship" eyebrow="Scholarship" text="Merit and need-based scholarships for our programmes, with simple eligibility and a transparent selection." topic="scholarships" />;
}
