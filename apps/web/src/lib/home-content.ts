import type { PlanKey } from '@academy/shared';
/**
 * Fixed text of the home page sections (from the client design).
 *
 * Photos, the hero video, "Offer of the month" artwork, partner logos, testimonials, student creatives
 * and the headline numbers are managed in Console → Home page (stored by the API; defaults in
 * packages/shared/src/home-content.ts).
 */
export const BENEFITS = [
  { title: 'Learn Multiple Courses from Expert Mentors', text: 'One subscription opens courses across design, development, marketing and AI, taught by working professionals.' },
  { title: 'Best Guidance and Support', text: 'Mentors review your assignments and projects, and live classes let you ask questions as you learn.' },
  { title: 'Affordable Learning Access', text: 'Plans that cost less than a single classroom course, with access on your phone and computer.' },
];

export const PATH_STEPS = [
  { title: 'Watch & Learn', text: 'Short, focused video lessons, tracked so your progress is real.' },
  { title: 'Practise & Test', text: 'Apply your knowledge through tasks, quizzes and module tests.' },
  { title: 'Get Reviewed', text: 'Mentors review your assignments and capstone and give feedback.' },
  { title: 'Get Certified', text: 'Pass the final exam to earn a certificate anyone can verify with a QR code.' },
];

export const FEATURES = [
  { title: 'Server-enforced progression', text: 'Modules, quizzes and exams unlock in order, so every certificate means the work was done.' },
  { title: 'Tamper-proof video tracking', text: 'Only genuinely watched video counts, with a personal watermark on every lesson.' },
  { title: 'Question banks & quizzes', text: 'Randomised questions, attempt limits and instant results after every module.' },
  { title: 'Live classes & batches', text: 'Join live sessions with your batch and watch the recordings later.' },
  { title: 'Dashboard analytics', text: 'See your progress, scores and next steps on one dashboard.' },
  { title: 'Verifiable certificates', text: 'PDF certificates with a QR code and a public verification page for employers.' },
];

/** Optional YouTube links for testimonial cards, by student name (reviews come from the database). */

export const INSTRUCTOR_POINTS = [
  'Expert-led learning & mentorship',
  'Recorded lessons: learn any time, anywhere',
  'Live interactive classes & webinars',
  'Quizzes, assessments & performance tracking',
  'Practical projects & assignments',
  'Portfolio development & career guidance',
  'Personalised reviews & feedback',
  'Certificate of course completion',
];

/**
 * Subscription plans (client, video 6): each plan is for ONE category the learner chooses, and the
 * plan sets the levels. Learner = Beginner, Innovator = Beginner + Intermediate, Master = Beginner,
 * Intermediate and Advanced. Every course at those levels in that category is included, also the
 * ones added later. Prices come from Console → Home page → Plan prices (see planPriceFor).
 */
export const PLANS = [
  {
    key: 'learner' as PlanKey,
    name: 'Learner',
    tagline: 'Start Your Learning Journey',
    /** Course levels the plan unlocks (ALL_LEVELS courses are in every plan); null means every level. */
    levels: ['BEGINNER'] as string[] | null,
    heading: 'Included features',
    features: ['One learning category of your choice', 'All Beginner-level courses', 'New Beginner courses as they are added', 'Recorded video courses', 'Basic study materials', 'Practice exercises & quizzes', 'Personal learning dashboard', 'Course completion certificates'],
    highlight: false,
  },
  {
    key: 'innovator' as PlanKey,
    name: 'Innovator',
    tagline: 'Learn More. Practise More. Grow Faster.',
    levels: ['BEGINNER', 'INTERMEDIATE'] as string[] | null,
    heading: 'Everything in Learner +',
    features: ['One learning category of your choice', 'Beginner + Intermediate courses', 'New courses at both levels as they are added', 'Complete study materials', 'Practical assignments & projects', 'Project submission & expert review', 'Live group classes', 'Priority student support'],
    highlight: true,
  },
  {
    key: 'master' as PlanKey,
    name: 'Master',
    tagline: 'Master Skills. Build Your Future.',
    levels: null as string[] | null,
    heading: 'Everything in Innovator +',
    features: ['One learning category of your choice', 'Beginner, Intermediate & Advanced courses', 'Every new course in the category', 'Advanced project evaluation', 'Premium live classes & workshops', 'Personal 1:1 mentorship', 'Portfolio development', 'Career guidance'],
    highlight: false,
  },
];

export const FAQS = [
  { q: 'How do I enrol in a course?', a: 'Open the course, press Enrol Now and pay securely with Razorpay (UPI, cards, net banking). Your access starts straight after payment and a GST invoice is emailed to you.' },
  { q: 'Are courses live or recorded?', a: 'Every course has recorded lessons you can watch any time. Many courses also have live batches with scheduled classes; recordings are shared afterwards.' },
  { q: 'How long can I access a course?', a: 'For the access period shown on the course page. You can learn at your own pace on one phone and one computer.' },
  { q: 'How do I submit assignments?', a: 'Each module has an assignment you submit from the lesson page. A mentor reviews it; you need 80% of the marks to pass, otherwise you improve it and resubmit.' },
  { q: 'Will my work be reviewed?', a: 'Yes. Instructors review assignments and your capstone project and give written feedback.' },
  { q: 'How do I receive my certificate?', a: 'Pass the final exam after completing every module. The certificate is issued as a PDF with a QR code that employers can verify online.' },
  { q: 'Can I download course materials?', a: 'Yes, lesson notes and worksheets can be downloaded from each lesson. Videos stream securely and are not downloadable.' },
  { q: 'What if I need help or have a question?', a: 'Ask in your live class, message your mentor, or send an enquiry and our admissions team will call or WhatsApp you within one working day.' },
];
