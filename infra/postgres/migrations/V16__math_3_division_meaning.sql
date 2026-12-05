-- V16: What division means, CCSS 3.OA.A.2, which had no skill. Its questions
-- come from runtime item families (apps/api/src/families/), built to the
-- item spec in content/specs/math/3/OA.md. No prerequisite: requiring the
-- new math-3-multiplication-meaning would lock out every student who already
-- knows their division facts.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-division-meaning',
 'math', '3',
 'What division means',
 'Read a quotient like 56 ÷ 8 as the number in each share or as the number of shares, and match division to situations.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.A.2'],
 ARRAY[]::TEXT[], 11, 15)
ON CONFLICT (id) DO NOTHING;
