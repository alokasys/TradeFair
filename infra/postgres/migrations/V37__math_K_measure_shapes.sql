-- V37: Kindergarten measurement, data and geometry standards that had no
-- skills: what can be measured and comparing two things directly (CCSS
-- K.MD.A.1–2), sorting into categories and counting each (K.MD.B.3), flat
-- and solid shapes (K.G.A.3), and building shapes from sticks and clay balls
-- (K.G.B.5). Their questions come from runtime item families
-- (apps/api/src/families/math-K-measure-shapes.ts), built to the item specs in
-- content/specs/math/K/. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-K-measure',
 'math', 'K',
 'Measure and compare',
 'Tell what can be measured about a thing, and compare two things to see which is heavier, longer, taller or holds more.',
 ARRAY['CCSS.MATH.CONTENT.K.MD.A.1', 'CCSS.MATH.CONTENT.K.MD.A.2'],
 ARRAY[]::TEXT[], 13, 10),
('math-K-sort-count',
 'math', 'K',
 'Sort and count',
 'Sort pictures into kinds, count each kind, and find the kind with the most or the fewest.',
 ARRAY['CCSS.MATH.CONTENT.K.MD.B.3'],
 ARRAY[]::TEXT[], 14, 10),
('math-K-flat-solid',
 'math', 'K',
 'Flat and solid shapes',
 'Tell flat shapes from solid ones, and find things shaped like a sphere, cube, cylinder or cone.',
 ARRAY['CCSS.MATH.CONTENT.K.G.A.3', 'CCSS.MATH.CONTENT.K.G.A.2'],
 ARRAY[]::TEXT[], 15, 10),
('math-K-build-shapes',
 'math', 'K',
 'Build shapes',
 'Build triangles, squares, rectangles and hexagons from sticks and clay balls, counting the sides and corners each one needs.',
 ARRAY['CCSS.MATH.CONTENT.K.G.B.5'],
 ARRAY[]::TEXT[], 16, 10)
ON CONFLICT (id) DO NOTHING;
