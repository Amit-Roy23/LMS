-- Demo free courses ("Free Starter"): the first module of three paid courses, published at price 0.
-- They show the free-course band on the home page, the free cards and the Free filter, and every
-- visitor who starts one registers (name, email, mobile) and appears in Console > Enrolments >
-- Free course learners.
--
-- How to run: Supabase > SQL Editor > New query > paste this file > Run.
-- Safe to run more than once: a starter that already exists is skipped.
-- The paid courses are not changed. To remove the starters, run demo-free-courses-undo.sql.
DO $$
DECLARE
  src RECORD;
  m RECORD;
  new_course text;
  new_module text;
BEGIN
  FOR src IN
    SELECT * FROM "Course"
    WHERE slug IN ('graphic-design-branding', 'digital-marketing-growth', 'python-ai-data-science')
      AND "deletedAt" IS NULL
  LOOP
    IF EXISTS (SELECT 1 FROM "Course" WHERE slug = 'free-starter-' || src.slug) THEN
      CONTINUE;
    END IF;
    new_course := gen_random_uuid()::text;
    INSERT INTO "Course" (
      id, title, slug, description, thumbnail, price, "recordedPrice", "livePrice", currency,
      "hasRecorded", "hasLive", level, category, status, language, outcomes, requirements, audience,
      settings, "instructorId", "createdAt", "updatedAt"
    ) VALUES (
      new_course,
      'Free Starter: ' || src.title,
      'free-starter-' || src.slug,
      'Try ' || src.title || ' for free: the first module with its video lessons, at no cost. '
        || 'Like it? Continue with the full course or a subscription.',
      src.thumbnail, 0, 0, NULL, src.currency,
      true, false, 'BEGINNER', src.category, 'PUBLISHED', src.language,
      src.outcomes, src.requirements, src.audience,
      (src.settings - 'listPrice' - 'promoVideoUrl'),
      src."instructorId", now(), now()
    );
    -- First module only; no quiz or assignment is copied, so none is required to finish it
    FOR m IN
      SELECT * FROM "Module" WHERE "courseId" = src.id AND "deletedAt" IS NULL ORDER BY "order" LIMIT 1
    LOOP
      new_module := gen_random_uuid()::text;
      INSERT INTO "Module" (id, "courseId", title, description, "order", "requiresAssignment", "requiresQuiz", "requirePracticeDone", "createdAt", "updatedAt")
      VALUES (new_module, new_course, m.title, m.description, 1, false, false, false, now(), now());
      INSERT INTO "Lesson" (id, "moduleId", title, description, type, "videoProvider", "videoUrl", "durationSeconds", "order", "isPreview", resources, "hlsKeyHex", "createdAt", "updatedAt")
      SELECT gen_random_uuid()::text, new_module, title, description, type, "videoProvider", "videoUrl", "durationSeconds", "order", "isPreview", resources, "hlsKeyHex", now(), now()
      FROM "Lesson"
      WHERE "moduleId" = m.id AND "deletedAt" IS NULL AND "liveSessionId" IS NULL;
    END LOOP;
  END LOOP;
END $$;

-- Shows what was created
SELECT slug, title, price, status FROM "Course" WHERE slug LIKE 'free-starter-%' ORDER BY slug;
