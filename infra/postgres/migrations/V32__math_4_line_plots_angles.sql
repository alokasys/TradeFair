-- V32: Line plots of measurements in eighths with problems that add and
-- subtract them (CCSS 4.MD.B.4), and angle measure as additive (4.MD.C.7),
-- which had no skills. Their questions come from runtime item families
-- (apps/api/src/families/math-4-line-plots.ts and math-4-angles.ts), built to
-- the item specs in content/specs/math/4/MD.md, with line plots and angles
-- drawn by the browser from figure data. No prerequisite, so nobody is locked
-- out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-4-line-plots-fractions',
 'math', '4',
 'Line plots with eighths',
 'Read line plots of lengths in eighths of an inch, and add and subtract the lengths they show.',
 ARRAY['CCSS.MATH.CONTENT.4.MD.B.4'],
 ARRAY[]::TEXT[], 21, 15),
('math-4-angles-add',
 'math', '4',
 'Adding angles',
 'Find a whole angle from its parts and a missing part from the whole, on a diagram and in turns, and write an equation for the unknown angle.',
 ARRAY['CCSS.MATH.CONTENT.4.MD.C.7'],
 ARRAY[]::TEXT[], 22, 15)
ON CONFLICT (id) DO NOTHING;
