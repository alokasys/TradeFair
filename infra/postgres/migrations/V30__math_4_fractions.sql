-- V30: Comparing fractions with different numerators and denominators
-- (CCSS 4.NF.A.2) and tenths as hundredths (4.NF.C.5), which had no skills.
-- Their questions come from runtime item families
-- (apps/api/src/families/math-4-fractions.ts), built to the item specs in
-- content/specs/math/4/NF.md. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-4-compare-fractions',
 'math', '4',
 'Compare fractions',
 'Compare fractions with different numerators and denominators using a common denominator or 1/2, and see that a comparison only makes sense when both fractions are of the same whole.',
 ARRAY['CCSS.MATH.CONTENT.4.NF.A.2'],
 ARRAY[]::TEXT[], 17, 15),
('math-4-tenths-hundredths',
 'math', '4',
 'Tenths and hundredths',
 'Write tenths as hundredths, and add tenths and hundredths by writing them both as hundredths.',
 ARRAY['CCSS.MATH.CONTENT.4.NF.C.5'],
 ARRAY[]::TEXT[], 18, 15)
ON CONFLICT (id) DO NOTHING;
