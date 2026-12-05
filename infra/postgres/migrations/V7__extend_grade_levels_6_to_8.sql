-- V7: Extend grade level range from K-5 to K-8 (middle school).
-- Existing constraints only allowed K-5; widen both the skills catalog and
-- student records to accept 6, 7, 8 so middle-school curriculum can be seeded.

ALTER TABLE skills DROP CONSTRAINT skills_grade_level_check;
ALTER TABLE skills ADD CONSTRAINT skills_grade_level_check
  CHECK (grade_level = ANY (ARRAY['K','1','2','3','4','5','6','7','8']::text[]));

ALTER TABLE students DROP CONSTRAINT students_grade_level_check;
ALTER TABLE students ADD CONSTRAINT students_grade_level_check
  CHECK (grade_level = ANY (ARRAY['K','1','2','3','4','5','6','7','8']::text[]));
