-- V24: Mass and liquid volume, CCSS 3.MD.A.2, which had no skill. Its
-- questions come from runtime item families
-- (apps/api/src/families/math-3-mass-volume.ts), built to the item spec in
-- content/specs/math/3/MD.md: estimating masses and capacities of everyday
-- things in grams, kilograms and liters, and one-step word problems in the
-- same units. Reading a scale or beaker waits for visuals. No prerequisite,
-- so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-mass-liquid-volume',
 'math', '3',
 'Mass and liquid volume',
 'Estimate the mass of everyday things in grams and kilograms and how much liquid they hold in liters, and solve one-step word problems with masses and volumes.',
 ARRAY['CCSS.MATH.CONTENT.3.MD.A.2'],
 ARRAY[]::TEXT[], 18, 15)
ON CONFLICT (id) DO NOTHING;
