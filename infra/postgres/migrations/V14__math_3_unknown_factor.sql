-- V14: The first skill whose questions come from runtime item families
-- (apps/api/src/families/) instead of stored rows: the unknown number in
-- multiplication and division equations, CCSS 3.OA.A.4 and 3.OA.B.6, built
-- to the item spec in content/specs/math/3/OA.md. Both standards had no
-- skill before.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-unknown-factor',
 'math', '3',
 'Find the unknown number in × and ÷',
 'Find the unknown whole number in a multiplication or division equation, and understand division as an unknown-factor problem.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.A.4', 'CCSS.MATH.CONTENT.3.OA.B.6'],
 ARRAY['math-3-multiply-facts'], 10, 15)
ON CONFLICT (id) DO NOTHING;
