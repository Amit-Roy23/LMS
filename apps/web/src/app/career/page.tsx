import React from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { PageHero, PagePanel } from '../../components/marketing/page-shell';
import { Building2, TrendingUp, Users, ArrowRight } from 'lucide-react';

const POINTS = [
  {
    icon: Building2,
    tone: 'bg-adblue/10 text-adblue',
    title: '50+ Global Hiring Partners',
    text: 'Top tech companies hire directly from our certified student portfolio roster.',
  },
  {
    icon: TrendingUp,
    tone: 'bg-emerald-50 text-emerald-600',
    title: '94% Placement Rate',
    text: 'Students who pass all 3 modules and the final assessment secure senior software roles within 6 months.',
  },
  {
    icon: Users,
    tone: 'bg-adred/10 text-adred',
    title: '1-on-1 Mock Technical Interviews',
    text: 'Practice live algorithmic and system design interview rounds with senior engineering leaders.',
  },
];

export default function CareerPage() {
  // TODO(client-requirement): Integrate live job board API and direct hiring partner application portal
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />
      <PageHero
        eyebrow="Career Placement Cell"
        title="Accelerate Your Engineering Career"
        text="Every graduate of our academy earns verified credentials that hiring managers trust. Access our exclusive partner network and 1-on-1 resume reviews."
      />
      <PagePanel>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 2xl:gap-8">
          {POINTS.map(({ icon: Icon, tone, title, text }) => (
            <div key={title} className="rounded-xl border border-grey3 bg-white p-6 2xl:p-8 shadow-card">
              <span className={`w-12 h-12 2xl:w-14 2xl:h-14 rounded-xl flex items-center justify-center ${tone}`}>
                <Icon className="w-6 h-6 2xl:w-7 2xl:h-7" />
              </span>
              <h2 className="mt-4 text-lg 2xl:text-[22px] font-bold text-ink">{title}</h2>
              <p className="mt-2 text-sm 2xl:text-[16px] text-slate-400 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 2xl:mt-12 text-center">
          <Link href="/courses" className="inline-flex items-center justify-center gap-2 h-11 2xl:h-[60px] px-7 2xl:px-10 rounded-md 2xl:text-[19px] bg-adblue text-white font-button font-bold hover:brightness-110">
            Start Your Career Journey <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </PagePanel>
      <Footer />
    </div>
  );
}
