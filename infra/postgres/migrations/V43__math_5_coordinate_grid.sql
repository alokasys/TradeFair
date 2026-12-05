-- V43: Points on a coordinate grid (CCSS 5.G.A.1 and 5.G.A.2). Its questions
-- come from runtime item families (apps/api/src/families/math-5-coordinate-grid.ts)
-- drawn on a new coordinate-grid figure, built to the item spec in
-- content/specs/math/5/G.md. math-5-coordinate-plane keeps its text-only
-- questions. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-5-coordinate-grid',
 'math', '5',
 'Points on a coordinate grid',
 'Read the coordinates of points on a grid, find the point at given coordinates, and read what a point on a graph shows.',
 ARRAY['CCSS.MATH.CONTENT.5.G.A.1', 'CCSS.MATH.CONTENT.5.G.A.2'],
 ARRAY[]::TEXT[], 22, 15)
ON CONFLICT (id) DO NOTHING;
