import React from 'react';
import { Navbar } from '../../components/common/navbar';
import { Footer } from '../../components/common/footer';
import { PageHero, PagePanel } from '../../components/marketing/page-shell';
import { Card } from '../../components/ui/card';
import { GraduationCap, ShieldCheck, Award, Target, BookCheck, Sparkles } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar />

      <PageHero
        eyebrow="About Our Institute"
        title="ADSIGN Skill Academy"
        text="Pioneering verifiable computer science education through server-enforced progression state machines, multi-stage human code reviews, and enterprise certifications."
      />
      <PagePanel>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 2xl:gap-8">
          <Card className="p-6 border-grey3 bg-white shadow-card space-y-3">
            <Target className="w-8 h-8 text-indigo-400" />
            <h3 className="text-base font-bold text-ink">Strict Mastery Standard</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              No superficial multiple-choice certificates. Students must achieve 90% watch retention, pass quizzes, build practical assignments reviewed by humans, and pass timed exams.
            </p>
          </Card>

          <Card className="p-6 border-grey3 bg-white shadow-card space-y-3">
            <Award className="w-8 h-8 text-purple-400" />
            <h3 className="text-base font-bold text-ink">Verifiable Diplomas</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every certificate contains an immutable cryptographic ID and anti-tamper QR code with a publicly verifiable online record.
            </p>
          </Card>

          <Card className="p-6 border-grey3 bg-white shadow-card space-y-3">
            <Sparkles className="w-8 h-8 text-cyan-400" />
            <h3 className="text-base font-bold text-ink">Next-Gen Tech Curriculum</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Curriculums covering Next.js 15 App Router, TypeScript, Prisma ORM, PostgreSQL, Docker, and Autonomous AI Agent architectures.
            </p>
          </Card>
        </div>
      </PagePanel>
      <Footer />
    </div>
  );
}
