-- V38: Composing shapes (CCSS K.G.B.6), the last kindergarten math standard
-- with no skill. Its questions come from runtime item families
-- (apps/api/src/families/math-K-compose.ts), built to the item spec in
-- content/specs/math/K/MD-G.md, with the parts drawn touching on one grid (a
-- polygons figure with `together`). No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-K-compose-shapes',
 'math', 'K',
 'Put shapes together',
 'See what bigger shape small shapes make when their sides touch, and count the small shapes in a big one.',
 ARRAY['CCSS.MATH.CONTENT.K.G.B.6'],
 ARRAY[]::TEXT[], 17, 10)
ON CONFLICT (id) DO NOTHING;
