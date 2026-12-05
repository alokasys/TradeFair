-- V20: Properties of multiplication as strategies, CCSS 3.OA.B.5, which had no
-- skill. Its questions come from runtime item families
-- (apps/api/src/families/math-3-properties.ts), built to the item spec in
-- content/specs/math/3/OA.md: changing the order, grouping three factors and
-- breaking a factor or a dividend apart, without naming the properties. No
-- prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-properties-multiplication',
 'math', '3',
 'Multiply and divide using properties',
 'Change the order of factors, group three factors in a helpful way, and break a factor or a dividend apart to multiply and divide, and judge whether someone else''s strategy works.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.B.5'],
 ARRAY[]::TEXT[], 13, 15)
ON CONFLICT (id) DO NOTHING;
