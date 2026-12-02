import { PrismaClient } from '@prisma/client';

/**
 * Phase 2 demo data: events with registrations, a published landing page with leads,
 * an assignment handed out to a live batch, and per-question answers for the quiz
 * attempts (so the "Hardest questions" report has data).
 */
export async function seedPhase2(prisma: PrismaClient, adminId: string) {
  await prisma.eventRegistration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.landingPage.deleteMany();

  const day = 864e5;
  const at = (daysFromNow: number, hourIst: number, minute = 0) => {
    const d = new Date(Date.now() + daysFromNow * day);
    d.setUTCHours(hourIst - 5, minute - 30, 0, 0); // IST = UTC+5:30
    return d;
  };
  const marketing = await prisma.course.findFirst({ where: { slug: 'digital-marketing-growth' }, select: { id: true } });
  const design = await prisma.course.findFirst({ where: { slug: 'graphic-design-branding' }, select: { id: true } });

  const workshop = await prisma.event.create({
    data: {
      slug: 'free-portfolio-review-workshop',
      title: 'Free Portfolio Review Workshop',
      coverImage: '/site/events/event-1.webp',
      type: 'WORKSHOP',
      summary: 'Bring your design portfolio and get live, honest feedback from ADSIGN mentors in 90 minutes.',
      description: `## What happens in the workshop
- A short talk on what studios look for in a junior designer's portfolio
- Live review of 6 volunteer portfolios (share your screen or send a link)
- Q&A on courses, freelancing and placements

## Who should join
- Students and freshers building their first portfolio
- Anyone thinking of a career in graphic or UI/UX design`,
      mode: 'ONLINE',
      joinUrl: 'https://meet.jit.si/ADSIGN-Portfolio-Review',
      startsAt: at(4, 11),
      endsAt: at(4, 12, 30),
      capacity: 60,
      fee: 0,
      status: 'PUBLISHED',
      courseId: design?.id || null,
      speakerName: 'Priya Nair',
      speakerTitle: 'Lead Product Designer',
      createdById: adminId,
    },
  });
  const bootcamp = await prisma.event.create({
    data: {
      slug: 'digital-marketing-bootcamp-kolkata',
      title: 'Digital Marketing Weekend Bootcamp (Kolkata)',
      coverImage: '/site/events/event-2.webp',
      type: 'BOOTCAMP',
      summary: 'Two hands-on days on Meta ads, Google Ads and SEO, with a live campaign you run yourself.',
      description: 'Bring a laptop. Lunch and tea are included. Seats are limited so everyone gets mentor time.',
      mode: 'HYBRID',
      venue: 'ADSIGN Skill Academy, Kolkata campus',
      joinUrl: 'https://meet.jit.si/ADSIGN-Marketing-Bootcamp',
      startsAt: at(11, 10),
      endsAt: at(12, 17),
      capacity: 30,
      fee: 499,
      registrationDeadline: at(10, 20),
      status: 'PUBLISHED',
      courseId: marketing?.id || null,
      speakerName: 'Daniel Brooks',
      speakerTitle: 'Growth Marketer',
      createdById: adminId,
    },
  });
  const seminar = await prisma.event.create({
    data: {
      slug: 'careers-in-ai-seminar',
      title: 'Careers in AI: Seminar',
      type: 'SEMINAR',
      summary: 'What AI jobs look like in India today, the skills they need, and how to get your first role.',
      mode: 'ONLINE',
      joinUrl: 'https://meet.jit.si/ADSIGN-AI-Careers',
      startsAt: at(-9, 18),
      endsAt: at(-9, 19, 30),
      capacity: 100,
      fee: 0,
      status: 'PUBLISHED',
      speakerName: 'Prof. Alex Morgan',
      createdById: adminId,
    },
  });

  const people = [
    ['Riya Sen', 'riya.sen@example.com', '+919830011101', 'Kolkata'],
    ['Arnab Ghosh', 'arnab.ghosh@example.com', '+919830011102', 'Howrah'],
    ['Sneha Paul', 'sneha.paul@example.com', '+919830011103', 'Hooghly'],
    ['Imran Ali', 'imran.ali@example.com', '+919830011104', 'Serampore'],
    ['Payel Das', 'payel.das@example.com', '+919830011105', 'Kolkata'],
    ['Rohit Jha', 'rohit.jha@example.com', '+919830011106', 'Bankura'],
  ];
  const reg = (eventId: string, i: number, status: any) =>
    prisma.eventRegistration.create({ data: { eventId, name: people[i][0], email: people[i][1], phone: people[i][2], city: people[i][3], status, createdAt: new Date(Date.now() - (6 - i) * 3600e3) } });
  for (let i = 0; i < 5; i++) await reg(workshop.id, i, 'REGISTERED');
  for (let i = 0; i < 3; i++) await reg(bootcamp.id, i + 2, 'REGISTERED');
  for (let i = 0; i < 6; i++) await reg(seminar.id, i, i < 4 ? 'ATTENDED' : 'REGISTERED');

  // Landing page for an ad campaign, with three leads tagged to it
  const lp = await prisma.landingPage.create({
    data: {
      slug: 'graphic-design-admissions',
      title: 'Graphic Design admissions – December',
      status: 'PUBLISHED',
      views: 148,
      seoTitle: 'Graphic Design Course with Placement Support | ADSIGN',
      seoDescription: 'Learn graphic design and brand identity with live classes, mentor-reviewed projects and a verifiable certificate. Admissions open.',
      createdById: adminId,
      updatedById: adminId,
      blocks: [
        { id: 'b1', type: 'hero', eyebrow: 'Admissions open · December batch', heading: 'Become a job-ready', highlight: 'graphic designer', text: 'Live classes, real client-style projects reviewed by mentors, and a certificate employers can verify with a QR code.', buttonText: 'Get a free counselling call', buttonLink: '#enquire', image: '/media/covers/graphic-design-branding.jpg' },
        { id: 'b2', type: 'stats', items: [{ value: '1:1', label: 'Mentor reviews' }, { value: '12', label: 'Portfolio projects' }, { value: '80%', label: 'Pass mark for real skills' }, { value: 'QR', label: 'Verifiable certificate' }] },
        { id: 'b3', type: 'features', heading: 'What you will be able to do', items: [{ title: 'Design brand identities', text: 'Logos, colour systems and brand guidelines from brief to final files.' }, { title: 'Create social media creatives', text: 'Posts, ads and carousels that follow a brand and convert.' }, { title: 'Build a portfolio', text: 'Twelve projects reviewed by mentors, ready for interviews and clients.' }] },
        { id: 'b4', type: 'courses', heading: 'Courses in this programme', text: '', category: '', courseSlugs: ['graphic-design-branding', 'ui-ux-product-design'], limit: 2 },
        { id: 'b5', type: 'event', eventSlug: 'free-portfolio-review-workshop' },
        { id: 'b6', type: 'testimonials', heading: 'What our students say' },
        { id: 'b7', type: 'faq', heading: 'Questions', items: [{ q: 'Do I need a powerful computer?', a: 'Any laptop that runs a browser and Adobe Express or Figma is enough to start.' }, { q: 'Is there an EMI option?', a: 'Yes. Ask your advisor about EMI and scholarships through the entrance test.' }] },
        { id: 'b8', type: 'form', heading: 'Talk to an admissions advisor', text: 'Leave your number; we call or WhatsApp within one working day.', courseSlug: 'graphic-design-branding' },
      ] as any,
    },
  });
  const leads = [
    ['Tania Roy', '+919831100201', 'tania.roy@example.com', 'facebook', 'CONTACTED'],
    ['Sourav Pal', '+919831100202', 'sourav.pal@example.com', 'instagram', 'NEW'],
    ['Megha Kar', '+919831100203', 'megha.kar@example.com', 'google', 'CONVERTED'],
  ];
  for (const [name, phone, email, src, status] of leads) {
    await prisma.inquiry.create({
      data: { name, phone, email, message: 'Interested in the December graphic design batch.', source: 'LANDING_PAGE', campaign: lp.slug, utm: { utm_source: src, utm_campaign: 'dec-admissions' }, status: status as any, courseId: design?.id || null },
    });
  }

  // Hand out the first assignment of the live-batch course to its batches, due in five days
  const liveBatches = await prisma.batch.findMany({ where: { mode: 'LIVE' }, select: { id: true, courseId: true } });
  for (const b of liveBatches) {
    const a = await prisma.assignment.findFirst({ where: { module: { courseId: b.courseId }, deletedAt: null }, orderBy: { module: { order: 'asc' } } });
    if (a) {
      await prisma.assignmentDistribution.upsert({
        where: { assignmentId_batchId: { assignmentId: a.id, batchId: b.id } },
        create: { assignmentId: a.id, batchId: b.id, dueAt: at(5, 23, 59), note: 'Submit your poster as a PDF or a Behance link.', distributedById: adminId },
        update: {},
      });
    }
  }

  // Per-question answers for submitted quiz attempts, matching each attempt's score
  const attempts = await prisma.quizAttempt.findMany({ where: { submittedAt: { not: null }, answers: { none: {} } }, select: { id: true, quizId: true, scorePercent: true } });
  let answerRows = 0;
  for (const att of attempts) {
    const qs = await prisma.question.findMany({ where: { quizId: att.quizId }, orderBy: { order: 'asc' }, take: 10, select: { id: true } });
    if (!qs.length) continue;
    const right = Math.round((att.scorePercent / 100) * qs.length);
    // Later questions are the ones missed, so the hardest-question report shows a clear pattern
    await prisma.attemptAnswer.createMany({ data: qs.map((q, i) => ({ attemptId: att.id, questionId: q.id, isCorrect: i < right, awardedMarks: i < right ? 1 : 0, pointsEarned: i < right ? 1 : 0 })), skipDuplicates: true });
    answerRows += qs.length;
  }
  console.log(`✅ Phase 2 demo: 3 events, 1 landing page with 3 leads, assignments given to ${liveBatches.length} live batches, ${answerRows} quiz answers`);
}
