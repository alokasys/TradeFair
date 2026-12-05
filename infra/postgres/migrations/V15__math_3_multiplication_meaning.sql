-- V15: What multiplication means, CCSS 3.OA.A.1, which had no skill. Its
-- questions come from runtime item families (apps/api/src/families/), built
-- to the item spec in content/specs/math/3/OA.md. Position 0 puts it before
-- the facts in the grade 3 list; it has no prerequisite, like
-- math-3-multiply-facts, so no student is locked out of it.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-multiplication-meaning',
 'math', '3',
 'What multiplication means',
 'Read a product like 5 × 7 as 5 equal groups of 7, and match it to equal groups, arrays, number line jumps and repeated addition.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.A.1'],
 ARRAY[]::TEXT[], 0, 15)
ON CONFLICT (id) DO NOTHING;
