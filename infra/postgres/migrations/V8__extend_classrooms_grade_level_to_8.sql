-- V8: V7 widened skills/students to grades K-8 but missed classrooms,
-- which still only allowed K-5 — a teacher could never create a 6th/7th/8th
-- grade classroom even though those grades are fully supported everywhere
-- else.

ALTER TABLE classrooms DROP CONSTRAINT classrooms_grade_level_check;
ALTER TABLE classrooms ADD CONSTRAINT classrooms_grade_level_check
  CHECK (grade_level = ANY (ARRAY['K','1','2','3','4','5','6','7','8']::text[]));
