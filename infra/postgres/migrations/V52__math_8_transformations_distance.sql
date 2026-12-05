-- V52: Grade 8 geometry on the coordinate plane (CCSS 8.G.A.1–4 and
-- 8.G.B.8): translations, reflections, rotations and dilations, congruence
-- and similarity by sequences of moves, and distances between points with
-- the Pythagorean Theorem. Their questions come from runtime item families
-- (apps/api/src/families/math-8-geometry.ts), drawn on the coordinate-grid
-- figure, which can now show a shape's image dashed, built to the item specs
-- in content/specs/math/8/G.md. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-8-transformations',
 'math', '8',
 'Translations, reflections, rotations and dilations',
 'Find where a translation, reflection, rotation or dilation takes a point, find the rule that maps a shape onto its image, and tell what each move keeps the same.',
 ARRAY['CCSS.MATH.CONTENT.8.G.A.1', 'CCSS.MATH.CONTENT.8.G.A.3'],
 ARRAY[]::TEXT[], 18, 15),

('math-8-congruence-similarity',
 'math', '8',
 'Congruence and similarity',
 'Find a sequence of moves that maps one shape onto another, tell whether two shapes are congruent or similar, and find a dilation''s scale factor.',
 ARRAY['CCSS.MATH.CONTENT.8.G.A.2', 'CCSS.MATH.CONTENT.8.G.A.4'],
 ARRAY[]::TEXT[], 19, 15),

('math-8-distance-coordinates',
 'math', '8',
 'Distance on the coordinate plane',
 'Use the Pythagorean Theorem to find the distance between two points on the coordinate plane, on a grid or a map, and estimate it when it isn''t a whole number.',
 ARRAY['CCSS.MATH.CONTENT.8.G.B.8'],
 ARRAY[]::TEXT[], 20, 15)
ON CONFLICT (id) DO NOTHING;
