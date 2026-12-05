-- V26: Measuring to halves and fourths of an inch, and line plots, CCSS
-- 3.MD.B.4, which had no skill. Its questions come from runtime item families
-- (apps/api/src/families/math-3-measure-line-plots.ts), built to the item spec
-- in content/specs/math/3/MD.md, with a ruler and a line plot drawn by the
-- browser from figure data. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-measure-line-plots',
 'math', '3',
 'Measure lengths and read line plots',
 'Read lengths off a ruler marked in halves and fourths of an inch, and answer questions about measurements shown on a line plot.',
 ARRAY['CCSS.MATH.CONTENT.3.MD.B.4'],
 ARRAY[]::TEXT[], 20, 15)
ON CONFLICT (id) DO NOTHING;
