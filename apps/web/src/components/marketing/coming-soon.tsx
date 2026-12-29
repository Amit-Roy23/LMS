import Link from 'next/link';
import { Clock3, MessageCircle } from 'lucide-react';
import { Navbar } from '../common/navbar';
import { Footer } from '../common/footer';
import { PageHero, PagePanel } from './page-shell';

/**
 * "Coming soon" page in the site's banner layout (client, video 6): for footer sections that open in
 * a later phase (Admissions Portal, Scholarship, Entrance Test). Visitors can still ask admissions.
 */
export function ComingSoonPage({ title, eyebrow, text, topic }: { title: string; eyebrow: string; text: string; topic: string }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <PageHero
        eyebrow={eyebrow}
        title={title}
        text={text}
      />
      <PagePanel bare>
        <div className="max-w-2xl rounded-xl bg-white shadow-lift border-b-[6px] 2xl:border-b-[10px] border-adblue p-8 sm:p-10 2xl:p-14 text-center mx-auto">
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
      </PagePanel>
      <Footer />
    </div>
  );
}
