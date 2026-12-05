-- V31: A digit is worth ten times as much in the place to its left (CCSS
-- 4.NBT.A.1), and multistep word problems with remainders to interpret
-- (4.OA.A.3), which had no skills. Their questions come from runtime item
-- families (apps/api/src/families/math-4-place-value.ts and
-- math-4-multistep.ts), built to the item specs in content/specs/math/4/NBT.md
-- and OA.md. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-4-place-value-times-ten',
 'math', '4',
 'Place value: ten times as much',
 'See that a digit is worth ten times as much in the place to its left: multiply and divide by 10, and compare what the same digit is worth in different places.',
 ARRAY['CCSS.MATH.CONTENT.4.NBT.A.1'],
 ARRAY[]::TEXT[], 19, 15),
('math-4-multistep-word-problems',
 'math', '4',
 'Multistep word problems',
 'Solve word problems that take more than one step, decide what a remainder means in a story, and pick the equation that matches a problem.',
 ARRAY['CCSS.MATH.CONTENT.4.OA.A.3'],
 ARRAY[]::TEXT[], 20, 20)
ON CONFLICT (id) DO NOTHING;
