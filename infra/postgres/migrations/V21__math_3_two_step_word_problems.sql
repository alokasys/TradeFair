-- V21: Two-step word problems, CCSS 3.OA.D.8, which had no skill. Its
-- questions come from runtime item families
-- (apps/api/src/families/math-3-two-step.ts), built to the item spec in
-- content/specs/math/3/OA.md: solving, choosing the equation with a letter
-- for the unknown, and checking an answer by rounding. No prerequisite, so
-- nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-two-step-word-problems',
 'math', '3',
 'Two-step word problems',
 'Solve word problems that take two steps with any of the four operations, write the equation with a letter for the unknown, and check whether an answer is reasonable by rounding.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.D.8'],
 ARRAY[]::TEXT[], 14, 15)
ON CONFLICT (id) DO NOTHING;
