-- V19: Multiplication and division word problems, CCSS 3.OA.A.3, which had no
-- skill. Its questions come from runtime item families
-- (apps/api/src/families/math-3-word-problems.ts), built to the item spec in
-- content/specs/math/3/OA.md: equal groups, arrays and measurement, with the
-- unknown in every position. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-multiply-divide-word-problems',
 'math', '3',
 'Multiplication and division word problems',
 'Solve word problems about equal groups, arrays and lengths by multiplying or dividing, and pick the equation that fits a story.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.A.3'],
 ARRAY[]::TEXT[], 12, 15)
ON CONFLICT (id) DO NOTHING;
