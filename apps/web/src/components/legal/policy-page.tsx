import React from 'react';
import Link from 'next/link';
import { Navbar } from '../common/navbar';
import { Footer } from '../common/footer';
import { PageHero, PagePanel } from '../marketing/page-shell';
import { PolicyBody } from './policy-body';

const POLICIES = [
  { href: '/terms', label: 'Terms & Conditions' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/refund-policy', label: 'Refund & Cancellation' },
  { href: '/subscription-policy', label: 'Subscription Policy' },
  { href: '/contact', label: 'Contact us' },
];

/** Shared layout for legal pages (required by Razorpay for live payments). */
export function PolicyPage({ title, updated, current, children }: { title: string; updated: string; current: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <PageHero eyebrow="Policies" title={title} text={`Last updated: ${updated}`} />
      <PagePanel>
        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] 2xl:grid-cols-[250px_1fr] gap-8 lg:gap-12">
          <nav aria-label="Policies" className="lg:sticky lg:top-24 self-start">
            <ul className="flex lg:flex-col flex-wrap gap-2">
              {POLICIES.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    aria-current={p.href === current ? 'page' : undefined}
                    className={`block rounded-md px-3.5 py-2 2xl:py-2.5 text-sm 2xl:text-[16px] font-semibold transition-colors ${p.href === current ? 'bg-adblue text-white' : 'text-slate-400 hover:bg-grey2 hover:text-ink'}`}
                  >
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <article className="min-w-0">
            <PolicyBody>{children}</PolicyBody>
          </article>
        </div>
      </PagePanel>
      <Footer />
    </div>
  );
}

export const ACADEMY = {
  name: 'ADSIGN Skill Academy',
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '',
  phone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || '',
  address: process.env.NEXT_PUBLIC_ACADEMY_ADDRESS || '',
};
