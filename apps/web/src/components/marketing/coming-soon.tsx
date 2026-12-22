import Link from 'next/link';
import { Clock3, MessageCircle } from 'lucide-react';
import { Navbar } from '../common/navbar';
import { Footer } from '../common/footer';

/**
 * "Coming soon" page in the site's banner layout (client, video 6): for footer sections that open in
 * a later phase (Admissions Portal, Scholarship, Entrance Test). Visitors can still ask admissions.
 */
export function ComingSoonPage({ title, eyebrow, text, topic }: { title: string; eyebrow: string; text: string; topic: string }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <section className="relative overflow-hidden bg-[#2b2b2b] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/site/courses/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/10" aria-hidden />
        <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 2xl:pt-16 pb-32 lg:pb-28 2xl:pb-[150px]">
          <nav aria-label="Breadcrumb" className="text-[13px] 2xl:text-[15px] text-white/80">
            <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <span className="text-white font-semibold">{eyebrow}</span>
          </nav>
          <h1 className="mt-2 2xl:mt-4 font-display text-[32px] sm:text-[48px] 2xl:text-[56px] leading-[1.05] font-extrabold text-white">{title}</h1>
          <p className="mt-3 max-w-xl 2xl:max-w-[640px] 2xl:text-[18px] text-white/90">{text}</p>
        </div>
      </section>
      <main className="relative flex-1 max-w-[1304px] mx-auto w-full px-4 sm:px-6 lg:px-8 -mt-20 lg:-mt-16 2xl:-mt-[90px] pb-16">
        <div className="max-w-2xl rounded-xl bg-white border border-grey3 p-8 sm:p-10 shadow-[0_8px_24px_rgba(15,23,42,0.12)] text-center mx-auto">
          <span className="mx-auto w-14 h-14 rounded-full bg-adblue/10 text-adblue flex items-center justify-center">
            <Clock3 className="w-7 h-7" />
          </span>
          <p className="mt-4 font-display text-[28px] sm:text-[34px] font-extrabold text-adblue">
            Coming <span className="text-adred">soon</span>
          </p>
          <p className="mt-2 text-sm sm:text-base text-ink/70">This section opens shortly. Until then, our admissions team can answer your questions and keep you informed.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/contact?topic=${encodeURIComponent(topic)}`} className="inline-flex items-center justify-center gap-1.5 h-11 px-6 rounded-md bg-adblue text-white font-button font-bold hover:brightness-110">
              <MessageCircle className="w-4 h-4" /> Talk to an advisor
            </Link>
            <Link href="/courses" className="inline-flex items-center justify-center h-11 px-6 rounded-md border border-adblue text-adblue font-button font-bold hover:bg-adblue hover:text-white transition-colors">
              Explore courses
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
