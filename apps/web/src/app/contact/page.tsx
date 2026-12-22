import Link from 'next/link';
import type { Metadata } from 'next';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { EnquiryForm } from '../../components/marketing/enquiry-form';
import { getSitePage } from '../../components/legal/editable-policy';
import { getSiteConfig, withSeo } from '../../lib/site-server';
import { Mail, Phone, MapPin, Clock3, MessageCircle } from 'lucide-react';

export const revalidate = 60;

export function generateMetadata(): Promise<Metadata> {
  return withSeo('page:/contact', {
    title: 'Admissions & contact',
    description: 'Ask ADSIGN Skill Academy about courses, batch timings, fees and EMI. Our admissions team replies within one working day.',
    alternates: { canonical: '/contact' },
  });
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ plan?: string; topic?: string }> }) {
  const sp = await searchParams;
  const clean = (v?: string) => String(v || '').replace(/[^\w\s()&+.,-]/g, '').slice(0, 80);
  const initialMessage = sp.plan ? `I'm interested in the ${clean(sp.plan)} plan. Please call me with the details.` : sp.topic ? `Please tell me more about ${clean(sp.topic)}.` : undefined;
  const [page, { settings }] = await Promise.all([getSitePage('contact'), getSiteConfig()]);
  const email = settings['contact.email'] || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '';
  const phone = settings['contact.phone'] || process.env.NEXT_PUBLIC_SUPPORT_PHONE || '';
  const whatsapp = settings['contact.whatsapp'] || '';
  const address = settings['contact.address'] || process.env.NEXT_PUBLIC_ACADEMY_ADDRESS || '';
  const hours = settings['contact.hours'] || 'Monday to Saturday, 10am – 7pm IST';
  // First paragraph is the banner text, the rest is the note under the contact details
  const [intro, ...rest] = (page?.content || "Questions about a course, batch timings, fees or EMI? Send us a message and we'll call or WhatsApp you back.").split(/\n\s*\n/);
  const note = rest.join(' ').trim() || 'Every enquiry goes straight to our admissions team, who usually reply within one working day.';
  const rows = [
    email && { icon: Mail, label: 'Email', value: email, href: `mailto:${email}` },
    phone && { icon: Phone, label: 'Phone', value: phone, href: `tel:${phone.replace(/\s/g, '')}` },
    whatsapp && { icon: MessageCircle, label: 'WhatsApp', value: whatsapp, href: `https://wa.me/${whatsapp.replace(/\D/g, '')}` },
    address && { icon: MapPin, label: 'Address', value: address },
    { icon: Clock3, label: 'Office hours', value: hours },
  ].filter(Boolean) as { icon: any; label: string; value: string; href?: string }[];

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar />
      {/* Client (video 6): same banner as the Courses and Subscription pages, both cards overlap it at the same height */}
      <section className="relative overflow-hidden bg-[#2b2b2b] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/site/courses/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/10" aria-hidden />
        <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 2xl:pt-16 pb-32 lg:pb-28 2xl:pb-[150px]">
          <nav aria-label="Breadcrumb" className="text-[13px] 2xl:text-[15px] text-white/80">
            <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <span className="text-white font-semibold">Admissions &amp; enquiries</span>
          </nav>
          <h1 className="mt-2 2xl:mt-4 font-display text-[32px] sm:text-[48px] 2xl:text-[56px] leading-[1.05] font-extrabold text-white">{page?.title || 'Talk to an advisor'}</h1>
          <p className="mt-3 max-w-xl 2xl:max-w-[640px] 2xl:text-[18px] text-white/90">{intro.trim()}</p>
        </div>
      </section>

      <main className="relative flex-1 max-w-[1304px] mx-auto w-full px-4 sm:px-6 lg:px-8 -mt-20 lg:-mt-16 2xl:-mt-[90px] pb-14 grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-6 lg:gap-8 items-start">
        <div className="rounded-xl bg-white border border-grey3 p-6 shadow-[0_8px_24px_rgba(15,23,42,0.12)] space-y-5">
          <h2 className="font-bold text-ink">How to reach us</h2>
          <ul className="space-y-4">
            {rows.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-400 flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
                <span>
                  <span className="block text-xs text-slate-500">{label}</span>
                  {href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="font-semibold text-ink hover:text-indigo-400">{value}</a> : <span className="font-semibold text-ink">{value}</span>}
                </span>
              </li>
            ))}
          </ul>
          <p className="flex items-start gap-2 rounded-xl bg-cream-100 p-4 text-sm text-slate-400">
            <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            {note}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-grey3 p-6 sm:p-8 shadow-[0_8px_24px_rgba(15,23,42,0.12)]">
          <h2 className="text-xl font-bold text-ink mb-5">Send an enquiry</h2>
          <EnquiryForm source={sp.plan ? "PLAN_ENQUIRY" : "CONTACT_PAGE"} initialMessage={initialMessage} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
