-- V55: Grade 6 nets and surface area (CCSS 6.G.A.4): what a net folds into,
-- the surface area of a solid from its net, and the surface area of boxes in
-- stories. Its questions come from runtime item families
-- (apps/api/src/families/math-6-nets.ts), drawn on the new net figure, built
-- to the item specs in content/specs/math/6/G.md. No prerequisites, so
-- nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-6-nets-surface-area',
 'math', '6',
 'Nets and surface area',
 'Tell what solid a net folds into, find a solid''s surface area from its net, and find the surface area of a box from its length, width and height.',
 ARRAY['CCSS.MATH.CONTENT.6.G.A.4'],
 ARRAY[]::TEXT[], 22, 15)
ON CONFLICT (id) DO NOTHING;
