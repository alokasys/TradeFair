-- V47: Grade 6 coordinate plane, polygons on it, and volume with fractional
-- edges (CCSS 6.NS.C.8, 6.G.A.3 and 6.G.A.2). Their questions come from
-- runtime item families (apps/api/src/families/math-6-geometry.ts), drawn on
-- the coordinate-grid figure, now in all four quadrants, and the cubes figure,
-- built to the item specs in content/specs/math/6/. No prerequisites, so
-- nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-6-coordinate-plane',
 'math', '6',
 'The coordinate plane in four quadrants',
 'Read and find points in all four quadrants, and find the distance between two points that share a coordinate.',
 ARRAY['CCSS.MATH.CONTENT.6.NS.C.8'],
 ARRAY[]::TEXT[], 16, 15),

('math-6-polygons-coordinates',
 'math', '6',
 'Polygons on the coordinate plane',
 'Find side lengths, perimeters and areas of polygons from the coordinates of their corners, and find a missing corner of a rectangle.',
 ARRAY['CCSS.MATH.CONTENT.6.G.A.3'],
 ARRAY[]::TEXT[], 17, 15),

('math-6-volume-fractions',
 'math', '6',
 'Volume with fractional edges',
 'Find the volume of a box with fractional edges by packing it with small cubes, by multiplying its edges, and from the area of its base times its height.',
 ARRAY['CCSS.MATH.CONTENT.6.G.A.2'],
 ARRAY[]::TEXT[], 18, 15)
ON CONFLICT (id) DO NOTHING;
