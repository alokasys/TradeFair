-- V25: Fractions on a number line, CCSS 3.NF.A.2, which had no skill. Its
-- questions come from runtime item families
-- (apps/api/src/families/math-3-fractions-number-line.ts), built to the item
-- spec in content/specs/math/3/NF.md, and are the first to carry a figure:
-- a number line sent as data and drawn by the browser. No prerequisite, so
-- nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-fractions-number-line',
 'math', '3',
 'Fractions on a number line',
 'Name the fraction at a point on a number line, find the point for a fraction, and count jumps of a unit fraction from 0, including fractions greater than 1.',
 ARRAY['CCSS.MATH.CONTENT.3.NF.A.2'],
 ARRAY[]::TEXT[], 19, 15)
ON CONFLICT (id) DO NOTHING;
