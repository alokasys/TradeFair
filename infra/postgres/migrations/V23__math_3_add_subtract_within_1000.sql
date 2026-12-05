-- V23: Adding and subtracting within 1000, CCSS 3.NBT.A.2, which had no
-- skill. Their questions come from runtime item families
-- (apps/api/src/families/math-3-add-subtract-1000.ts), built to the item spec
-- in content/specs/math/3/NBT.md: computing with and without regrouping,
-- including across zeros, choosing between answers made by named mistakes,
-- and checking with the inverse operation. No prerequisite, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-add-within-1000',
 'math', '3',
 'Add within 1000',
 'Add three-digit numbers with and without regrouping, spot the answer a forgotten regroup gives, and check a sum by subtracting.',
 ARRAY['CCSS.MATH.CONTENT.3.NBT.A.2'],
 ARRAY[]::TEXT[], 16, 15),
('math-3-subtract-within-1000',
 'math', '3',
 'Subtract within 1000',
 'Subtract three-digit numbers with and without regrouping, including across zeros, spot common subtraction mistakes, and check a difference by adding.',
 ARRAY['CCSS.MATH.CONTENT.3.NBT.A.2'],
 ARRAY[]::TEXT[], 17, 15)
ON CONFLICT (id) DO NOTHING;
