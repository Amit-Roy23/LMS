-- Removes the demo "Free Starter" courses made by demo-free-courses.sql.
-- If nobody has enrolled yet they are deleted; once someone has, they are archived instead
-- (hidden from the website, the learners and their records stay).
UPDATE "Course" SET status = 'ARCHIVED', "updatedAt" = now()
WHERE slug LIKE 'free-starter-%' AND EXISTS (SELECT 1 FROM "Enrollment" e WHERE e."courseId" = "Course".id);

DELETE FROM "Course"
WHERE slug LIKE 'free-starter-%' AND NOT EXISTS (SELECT 1 FROM "Enrollment" e WHERE e."courseId" = "Course".id);

SELECT slug, status FROM "Course" WHERE slug LIKE 'free-starter-%';
