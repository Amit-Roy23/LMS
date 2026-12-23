import { z } from 'zod';
import { videoKind } from '../home-content';
import {
  Role,
  DeliveryMode,
  BatchStatus,
  CourseLevel,
  CourseStatus,
  QuestionType,
  SubmissionStatus,
  PaymentProvider,
  LiveProvider,
  LiveSessionStatus,
  AttendanceStatus,
  InquiryStatus,
  RegistrationStatus,
  PerformanceLevel,
  NotificationChannel,
  LessonType,
  VideoProvider,
  PracticeTaskType,
  PracticeStatus,
  CompletionSource,
  ResourceType,
  QuestionDifficulty,
  QuestionStatus,
  AnswerReviewPolicy,
  ScoringMode,
  QuizAttemptStatus,
  QuizEventType,
  QuizStatus,
} from '../enums/index';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional().nullable(),
  role: z.nativeEnum(Role).default(Role.STUDENT),
  /** OTP challenge from /auth/register/request-otp and the code the student received */
  challengeId: z.string().optional(),
  otpCode: z.string().optional(),
});

export const loginSchema = z
  .object({
    email: z.string().min(1, 'Email, Student ID, or Phone number is required').optional(),
    identifier: z.string().min(1, 'Identifier is required').optional(),
    password: z.string().min(1, 'Password is required'),
  })
  .refine((data) => Boolean(data.email || data.identifier), {
    message: 'Please provide your Email, Student ID, or Phone number',
    path: ['email'],
  });

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Email or Phone number is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string().min(8, 'New password must be at least 8 characters'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const resendCredentialsSchema = z.object({
  channel: z.nativeEnum(NotificationChannel).optional(),
});

export const notificationFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  channel: z.nativeEnum(NotificationChannel).optional(),
  status: z.enum(['QUEUED', 'SENT', 'FAILED']).optional(),
  templateKey: z.string().optional(),
  userId: z.string().optional(),
  search: z.string().optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().optional().nullable(),
  whatsappNumber: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  education: z.string().optional().nullable(),
  avatar: z.string().url().optional().nullable(),
  performanceLevel: z.nativeEnum(PerformanceLevel).optional(),
});

export const courseSettingsSchema = z.object({
  passingQuizScorePercent: z.number().min(0).max(100).default(70),
  maxQuizAttempts: z.number().min(1).max(20).default(3),
  sequentialLessonsLock: z.boolean().default(true),
  lessonCompletionThresholdPercent: z.number().min(50).max(100).default(90),
  mockTestPassingPercent: z.number().min(0).max(100).default(80),
  assignmentPassingPercent: z.number().min(0).max(100).default(80),
  finalAssessmentPassingPercent: z.number().min(0).max(100).default(80),
  timeGatedByLiveSession: z.boolean().default(false),
  requirePracticeDone: z.boolean().default(false),
  watermarkEnabled: z.boolean().default(true),
  /** Display only: the usual price, shown struck through next to the selling price (or next to "Free"). */
  listPrice: z.number().min(0).nullable().optional(),
  /** Label in the course page's first stat tile, e.g. Premium, Standard, Basic. Empty uses Premium/Free. */
  tierLabel: z.string().trim().max(24).optional(),
  /** Short promo video (YouTube, Vimeo or .mp4) where the instructor introduces the course; opens from the course picture. */
  promoVideoUrl: z
    .union([z.literal(''), z.string().trim().max(400).refine((v) => videoKind(v) !== null, 'Promo video: use a YouTube or Vimeo link, or an .mp4 address')])
    .optional(),
});

/** Bullet lists on the course page ("What you'll learn" etc.): blank lines dropped, up to 20 points. */
const courseBulletsSchema = z
  .array(z.string().trim().max(240, 'Each point can be up to 240 characters'))
  .max(20, 'Up to 20 points')
  .transform((list) => list.filter(Boolean));

export const createCourseSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  slug: z
    .string()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  thumbnail: z
    .string()
    .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\//.test(v), 'Thumbnail must be a web address or a site path')
    .optional()
    .nullable(),
  price: z.number().min(0, 'Price must be non-negative').default(0),
  recordedPrice: z.number().min(0).optional().nullable(),
  livePrice: z.number().min(0).optional().nullable(),
  currency: z.string().default('INR'),
  hasRecorded: z.boolean().default(true),
  hasLive: z.boolean().default(false),
  level: z.nativeEnum(CourseLevel).default(CourseLevel.BEGINNER),
  category: z.string().min(2),
  status: z.nativeEnum(CourseStatus).default(CourseStatus.DRAFT),
  settings: courseSettingsSchema.optional(),
  /** Course page content */
  language: z.string().trim().min(2).max(60).optional(),
  outcomes: courseBulletsSchema.optional(),
  requirements: courseBulletsSchema.optional(),
  audience: courseBulletsSchema.optional(),
});

export const updateCourseSchema = createCourseSchema.partial();

export const createBatchSchema = z.object({
  courseId: z.string().uuid(),
  name: z.string().min(2, 'Batch name is required').max(100),
  section: z.string().min(1, 'Section is required').max(50).default('A'),
  className: z.string().optional().nullable(),
  mode: z.nativeEnum(DeliveryMode).default(DeliveryMode.LIVE),
  instructorId: z.string().uuid().optional().nullable(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  scheduleText: z.string().optional().nullable(),
  weeklySchedule: z.any().optional().default([]),
  capacity: z.number().int().min(1).default(50),
  status: z.nativeEnum(BatchStatus).default(BatchStatus.UPCOMING),
});

export const updateBatchSchema = createBatchSchema.partial();

export const createLiveSessionSchema = z.object({
  batchId: z.string().uuid(),
  moduleId: z.string().uuid().optional().nullable(),
  title: z.string().min(2, 'Session title is required').max(200),
  startsAt: z.string().datetime('Must be valid ISO timestamp'),
  durationMinutes: z.number().int().min(15).max(360).default(60),
  provider: z.nativeEnum(LiveProvider).default(LiveProvider.ZOOM),
  joinUrl: z.string().url('Must be a valid meeting URL'),
  recordingUrl: z.string().url().optional().nullable(),
  status: z.nativeEnum(LiveSessionStatus).default(LiveSessionStatus.SCHEDULED),
});

export const updateLiveSessionSchema = createLiveSessionSchema.partial();

export const recordLiveAttendanceSchema = z.object({
  sessionId: z.string().uuid(),
  studentId: z.string().uuid(),
  status: z.nativeEnum(AttendanceStatus).default(AttendanceStatus.PRESENT),
});

export const createInquirySchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  phone: z.string().min(8, 'Phone number is required').max(20),
  email: z.string().email('Valid email is required'),
  courseId: z.string().uuid().optional().nullable(),
  message: z.string().min(5, 'Message must be at least 5 characters').max(1000),
  source: z.string().default('WEBSITE'),
  /** Landing page or ad campaign, and utm_* parameters from the visitor's link */
  campaign: z.string().max(100).optional().nullable(),
  utm: z.record(z.string().max(200)).optional().nullable(),
  /** Honeypot: hidden from people, filled by bots */
  website: z.string().optional(),
});

export const updateInquirySchema = z.object({
  status: z.nativeEnum(InquiryStatus).optional(),
  assignedToId: z.string().uuid().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const createRegistrationSchema = z.object({
  applicantName: z.string().min(2, 'Name is required').max(100),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(8, 'Phone number is required').max(20),
  whatsappNumber: z.string().max(20).optional().nullable(),
  courseId: z.string().uuid(),
  batchId: z.string().uuid().optional().nullable(),
  mode: z.nativeEnum(DeliveryMode).default(DeliveryMode.RECORDED),
  amount: z.number().min(0).default(0),
  currency: z.string().default('INR'),
});

export const createModuleSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(2, 'Module title is required').max(200),
  description: z.string().optional().nullable(),
  order: z.number().int().min(1),
  requiresAssignment: z.boolean().default(true),
  requiresQuiz: z.boolean().default(true),
  requirePracticeDone: z.boolean().default(false),
});

export const updateModuleSchema = createModuleSchema.partial();

export const reorderModulesSchema = z.object({
  orders: z.array(
    z.object({
      id: z.string().uuid(),
      order: z.number().int().min(1),
    })
  ),
});

export const createLessonSchema = z.object({
  moduleId: z.string().uuid(),
  title: z.string().min(2, 'Lesson title is required').max(200),
  description: z.string().optional().nullable(),
  type: z.nativeEnum(LessonType).default(LessonType.VIDEO),
  videoProvider: z.nativeEnum(VideoProvider).default(VideoProvider.YOUTUBE),
  videoUrl: z.string().optional().default(''),
  durationSeconds: z.number().int().min(0).default(0),
  order: z.number().int().min(1),
  isPreview: z.boolean().default(false),
  resources: z.any().optional().default([]),
});

export const updateLessonSchema = createLessonSchema.partial();

export const reorderLessonsSchema = z.object({
  orders: z.array(
    z.object({
      id: z.string().uuid(),
      order: z.number().int().min(1),
    })
  ),
});

export const heartbeatProgressSchema = z.object({
  positionSeconds: z.number().min(0),
  playedIntervals: z.array(z.tuple([z.number().min(0), z.number().min(0)])).optional().default([]),
  playbackRate: z.number().min(0.25).max(4.0).optional().default(1.0),
});

export const completeLessonSchema = z.object({
  notes: z.string().optional().nullable(),
});

export const createPracticeTaskSchema = z.object({
  lessonId: z.string().uuid().optional().nullable(),
  moduleId: z.string().uuid().optional().nullable(),
  title: z.string().min(2, 'Title is required').max(200),
  instructions: z.string().min(5, 'Instructions must be at least 5 characters'),
  type: z.nativeEnum(PracticeTaskType).default(PracticeTaskType.CHECKLIST),
  expectedOutcome: z.string().optional().nullable(),
  order: z.number().int().min(1).default(1),
});

export const updatePracticeTaskSchema = createPracticeTaskSchema.partial();

export const updatePracticeProgressSchema = z.object({
  status: z.nativeEnum(PracticeStatus),
  notes: z.string().optional().nullable(),
  attachmentKey: z.string().optional().nullable(),
});

export const createLessonNoteSchema = z.object({
  text: z.string().min(1, 'Note text cannot be empty').max(5000),
  timestampSeconds: z.number().int().min(0).optional().nullable(),
});

export const updateLessonNoteSchema = z.object({
  text: z.string().min(1).max(5000),
  timestampSeconds: z.number().int().min(0).optional().nullable(),
});

export const createLessonResourceSchema = z.object({
  lessonId: z.string().uuid(),
  title: z.string().min(2).max(200),
  type: z.nativeEnum(ResourceType).default(ResourceType.PDF),
  url: z.string().min(1),
  sizeBytes: z.number().int().optional().nullable(),
});

export const updateLessonProgressSchema = z.object({
  lessonId: z.string().uuid().optional(),
  watchedSeconds: z.number().min(0).optional(),
  percent: z.number().min(0).max(100).optional(),
  markComplete: z.boolean().optional().default(false),
  positionSeconds: z.number().min(0).optional(),
  playedIntervals: z.array(z.tuple([z.number().min(0), z.number().min(0)])).optional(),
  playbackRate: z.number().min(0.25).max(4.0).optional(),
});


export const createQuizOptionSchema = z.object({
  id: z.string().optional(),
  text: z.string().min(1, 'Option text cannot be empty'),
  isCorrect: z.boolean().default(false),
});

export const createQuizQuestionSchema = z.object({
  text: z.string().min(3, 'Question text must be at least 3 characters'),
  explanation: z.string().optional().nullable(),
  type: z.nativeEnum(QuestionType).default(QuestionType.SINGLE_CHOICE),
  order: z.number().int().min(1).default(1),
  points: z.number().min(0.5).default(1),
  marks: z.number().min(0.5).default(1),
  difficulty: z.nativeEnum(QuestionDifficulty).default(QuestionDifficulty.MEDIUM),
  tags: z.array(z.string()).default([]),
  imageUrl: z.string().url().optional().nullable(),
  status: z.nativeEnum(QuestionStatus).default(QuestionStatus.ACTIVE),
  options: z.array(createQuizOptionSchema).min(2, 'Must have at least 2 options'),
});

export const updateQuizQuestionSchema = createQuizQuestionSchema.partial();

export const updateQuizSettingsSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().optional().nullable(),
  questionCount: z.number().int().min(1).optional().nullable(),
  passPercentage: z.number().min(0).max(100).default(70),
  maxAttempts: z.number().int().min(1).optional().nullable().default(3),
  cooldownMinutes: z.number().int().min(0).default(0),
  timeLimitMinutes: z.number().int().min(1).optional().nullable(),
  shuffleQuestions: z.boolean().default(true),
  shuffleOptions: z.boolean().default(true),
  showAnswersAfterSubmit: z.nativeEnum(AnswerReviewPolicy).default(AnswerReviewPolicy.AFTER_PASS),
  scoringMode: z.nativeEnum(ScoringMode).default(ScoringMode.ALL_OR_NOTHING),
  negativeMarking: z.boolean().default(false),
  negativeMarkValue: z.number().min(0).max(5).default(0.25),
  status: z.nativeEnum(QuizStatus).default(QuizStatus.PUBLISHED),
  allowRetakeAfterPass: z.boolean().default(false),
});

export const createQuizSchema = updateQuizSettingsSchema.extend({
  moduleId: z.string(),
  questions: z.array(createQuizQuestionSchema).optional(),
});

export const saveAttemptAnswersSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedOptionIds: z.array(z.string()),
      flagged: z.boolean().optional(),
    })
  ),
});

export const submitQuizAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string(),
        selectedOptionIds: z.array(z.string()),
        flagged: z.boolean().optional(),
      })
    )
    .optional(),
});

export const logQuizEventSchema = z.object({
  type: z.nativeEnum(QuizEventType),
  metadata: z.record(z.any()).optional(),
});

export const adminOverrideQuizSchema = z.object({
  action: z.enum(['RESET_ATTEMPTS', 'MANUAL_PASS', 'INVALIDATE_ATTEMPT', 'GRANT_EXTRA_ATTEMPTS']),
  attemptId: z.string().optional(),
  studentId: z.string(),
  reason: z.string().min(5, 'Reason is required for audit logging'),
  extraAttemptsCount: z.number().int().min(1).max(10).optional(),
});

export const createAssignmentSchema = z.object({
  moduleId: z.string().uuid(),
  title: z.string().min(2).max(200),
  description: z.string().min(10),
  maxScore: z.number().min(1).default(100),
});

export const submitAssignmentSchema = z.object({
  assignmentId: z.string().uuid(),
  textContent: z.string().optional().nullable(),
  files: z.array(z.string()).default([]),
  linkUrl: z.string().url().optional().nullable(),
});

export const reviewSubmissionSchema = z.object({
  submissionId: z.string().uuid(),
  status: z.enum([
    SubmissionStatus.APPROVED,
    SubmissionStatus.CHANGES_REQUESTED,
    SubmissionStatus.REJECTED,
  ]),
  feedback: z.string().min(5, 'Feedback is required for review'),
  grade: z.number().min(0).max(100).optional().nullable(),
});

export const checkoutEnrollmentSchema = z.object({
  courseId: z.string().uuid(),
  batchId: z.string().uuid().optional().nullable(),
  mode: z.nativeEnum(DeliveryMode).default(DeliveryMode.RECORDED),
  paymentProvider: z.nativeEnum(PaymentProvider).default(PaymentProvider.MOCK),
  /** Billing details printed on the GST invoice */
  billing: z
    .object({
      name: z.string().max(120).optional(),
      state: z.string().max(60).optional(),
      gstin: z.string().max(20).optional(),
      address: z.string().max(300).optional(),
    })
    .optional(),
});

export const submitMockTestSchema = z.object({
  mockTestId: z.string().uuid(),
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      selectedOptionIds: z.array(z.string().uuid()),
    })
  ),
});

export const submitFinalProjectSchema = z.object({
  finalProjectId: z.string().uuid(),
  description: z.string().min(10, 'Project description is required'),
  files: z.array(z.string()).default([]),
  linkUrl: z.string().url().optional().nullable(),
});

export const reviewFinalProjectSchema = z.object({
  submissionId: z.string().uuid(),
  status: z.enum([
    SubmissionStatus.APPROVED,
    SubmissionStatus.CHANGES_REQUESTED,
    SubmissionStatus.REJECTED,
  ]),
  feedback: z.string().min(5, 'Feedback is required'),
  grade: z.number().min(0).max(100).optional().nullable(),
});

export const submitFinalAssessmentSchema = z.object({
  finalAssessmentId: z.string().uuid(),
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      selectedOptionIds: z.array(z.string().uuid()),
    })
  ),
});
