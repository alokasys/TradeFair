-- V22: Arithmetic patterns, CCSS 3.OA.D.9, which had no skill. Its questions
-- come from runtime item families (apps/api/src/families/math-3-patterns.ts),
-- built to the item spec in content/specs/math/3/OA.md: continuing a
-- pattern, what is true of a whole multiplication-table row, and judging
-- claims about even and odd sums and products. No prerequisite, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-arithmetic-patterns',
 'math', '3',
 'Patterns in addition and multiplication',
 'Continue number patterns, find what is true of every number in a row of the multiplication table, and decide whether claims about even and odd sums and products are right.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.D.9'],
 ARRAY[]::TEXT[], 15, 15)
ON CONFLICT (id) DO NOTHING;
