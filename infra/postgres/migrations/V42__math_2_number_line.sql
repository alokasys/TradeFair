-- V42: Whole numbers and their sums and differences on a number line (CCSS
-- 2.MD.B.6), the last grade-2 math standard with no skill. Its questions come
-- from runtime item families (apps/api/src/families/math-2-number-line.ts),
-- drawn on the number-line figure with `unit` set: 0 to 20 by ones, or 0 to
-- 100 by tens. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-2-number-line', 'math', '2', 'Number lines',
 'Read whole numbers on a number line, jump forward and back to add and subtract, and find how far apart two points are.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.B.6'], ARRAY[]::TEXT[], 27, 10)
ON CONFLICT (id) DO NOTHING;
