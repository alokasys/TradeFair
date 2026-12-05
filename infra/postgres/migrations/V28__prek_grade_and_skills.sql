-- V28: Pre-K. Adds 'PK' to the grade-level checks on skills, students and
-- classrooms (only adds a value, so the running API is unaffected), and the
-- eleven Pre-K skills. Their questions come from runtime item families
-- (apps/api/src/families/prek.ts): tap-only, picture choices, read aloud by
-- the session page. No CCSS covers Pre-K, so no standards are tagged; the
-- reference for a later mapping is the Head Start Early Learning Outcomes
-- Framework (ELOF).

ALTER TABLE skills DROP CONSTRAINT skills_grade_level_check;
ALTER TABLE skills ADD CONSTRAINT skills_grade_level_check
  CHECK (grade_level = ANY (ARRAY['PK','K','1','2','3','4','5','6','7','8']::text[]));

ALTER TABLE students DROP CONSTRAINT students_grade_level_check;
ALTER TABLE students ADD CONSTRAINT students_grade_level_check
  CHECK (grade_level = ANY (ARRAY['PK','K','1','2','3','4','5','6','7','8']::text[]));

ALTER TABLE classrooms DROP CONSTRAINT classrooms_grade_level_check;
ALTER TABLE classrooms ADD CONSTRAINT classrooms_grade_level_check
  CHECK (grade_level = ANY (ARRAY['PK','K','1','2','3','4','5','6','7','8']::text[]));

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-PK-count', 'math', 'PK', 'Count with me', 'Count pictures up to 10, and find the group with the right number.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 1, 5),
('math-PK-numbers', 'math', 'PK', 'Find the number', 'Find the numbers 0 to 10, even the ones that look alike.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 2, 5),
('math-PK-more-fewer', 'math', 'PK', 'Most and fewest', 'Look at groups of pictures and find which has the most or the fewest.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 3, 5),
('math-PK-shapes', 'math', 'PK', 'Shapes', 'Find circles, squares, triangles, stars, hearts and diamonds, and count corners.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 4, 5),
('math-PK-patterns', 'math', 'PK', 'What comes next?', 'Finish picture patterns like apple, banana, apple, banana.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 5, 5),
('math-PK-sizes', 'math', 'PK', 'Big and small', 'Find the biggest or the smallest: an ant, a cat, an elephant…', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 6, 5),
('ela-PK-letters', 'ela', 'PK', 'Find the letter', 'Find big and small letters, even the ones that look alike.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 1, 5),
('ela-PK-sounds', 'ela', 'PK', 'First sounds', 'Find the picture that starts with the same sound.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 2, 5),
('ela-PK-rhymes', 'ela', 'PK', 'Rhyme time', 'Find the picture that rhymes: cat and hat, moon and spoon.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 3, 5),
('science-PK-animals', 'science', 'PK', 'Animal friends', 'Match animals to their sounds, and find which ones fly or live in water.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 1, 5),
('social_studies-PK-feelings', 'social_studies', 'PK', 'Feelings', 'Name feelings from faces, and think about how a story might make you feel.', ARRAY[]::TEXT[], ARRAY[]::TEXT[], 1, 5)
ON CONFLICT (id) DO NOTHING;
