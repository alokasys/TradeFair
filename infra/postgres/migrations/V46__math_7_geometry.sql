-- V46: Grade 7 geometry standards that had no skills: triangles from three
-- measures (CCSS 7.G.A.2), slices of boxes and pyramids (7.G.A.3), and angle
-- relationships with equations (7.G.B.5). Their questions come from runtime
-- item families (apps/api/src/families/math-7-geometry.ts), built to the item
-- specs in content/specs/math/7/G.md. No prerequisite, so nobody is locked
-- out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-7-construct-triangles', 'math', '7', 'Triangles from three measures',
 'Decide whether three sides or three angles make one triangle, more than one, or none.',
 ARRAY['CCSS.MATH.CONTENT.7.G.A.2'], ARRAY[]::TEXT[], 14, 15),
('math-7-cross-sections', 'math', '7', 'Slicing boxes and pyramids',
 'Describe the shape and size of a flat slice through a box or a pyramid.',
 ARRAY['CCSS.MATH.CONTENT.7.G.A.3'], ARRAY[]::TEXT[], 15, 15),
('math-7-angle-relationships', 'math', '7', 'Angle relationships',
 'Use straight lines, right angles and crossing lines to write and solve equations for an unknown angle.',
 ARRAY['CCSS.MATH.CONTENT.7.G.B.5'], ARRAY[]::TEXT[], 16, 20)
ON CONFLICT (id) DO NOTHING;
