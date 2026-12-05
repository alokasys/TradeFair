-- V53: Grade 8 standards that had no skills: angle facts for triangles and
-- for parallel lines cut by a transversal (CCSS 8.G.A.5, two skills, so one
-- has a figure on every question), the Pythagorean Theorem's proof and
-- converse (8.G.B.6), and slope triangles (8.EE.B.6). Their questions come
-- from runtime item families (apps/api/src/families/math-8-angles-proof-slope.ts),
-- built to the item specs in content/specs/math/8/G-EE.md. No prerequisite,
-- so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-8-parallel-lines', 'math', '8', 'Parallel lines and transversals',
 'Find angles where a transversal crosses two parallel lines, and solve for x.',
 ARRAY['CCSS.MATH.CONTENT.8.G.A.5'], ARRAY[]::TEXT[], 25, 15),
('math-8-triangle-angles', 'math', '8', 'Angles of triangles',
 'Use the angle sum and exterior angles of triangles, and tell when two triangles are similar from their angles.',
 ARRAY['CCSS.MATH.CONTENT.8.G.A.5'], ARRAY[]::TEXT[], 26, 15),
('math-8-pythagorean-proof', 'math', '8', 'Why the Pythagorean Theorem works',
 'Follow the area proof of the Pythagorean Theorem, and use its converse to tell right triangles.',
 ARRAY['CCSS.MATH.CONTENT.8.G.B.6'], ARRAY[]::TEXT[], 27, 15),
('math-8-slope-triangles', 'math', '8', 'Slope triangles',
 'Use similar slope triangles to find slopes, and write y = mx and y = mx + b.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.B.6'], ARRAY[]::TEXT[], 28, 15)
ON CONFLICT (id) DO NOTHING;
