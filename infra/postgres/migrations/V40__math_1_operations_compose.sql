-- V40: Grade 1 standards that had no skills: adding three numbers (CCSS
-- 1.OA.A.2), adding in any order and making a ten first (1.OA.B.3),
-- subtraction as a missing addend (1.OA.B.4), counting on and back
-- (1.OA.C.5), the unknown in any place (1.OA.D.8), subtracting tens
-- (1.NBT.C.6) and composing shapes (1.G.A.2). Their questions come from
-- runtime item families (apps/api/src/families/math-1-operations.ts and
-- math-1-compose.ts), built to the item specs in content/specs/math/1/. No
-- prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-1-add-three', 'math', '1', 'Add three numbers',
 'Solve stories that join three groups, with sums up to 20, and pick the equation that shows one.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.A.2'], ARRAY[]::TEXT[], 18, 10),
('math-1-add-properties', 'math', '1', 'Add in any order',
 'Use turn-around facts, and add two numbers that make a ten first.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.B.3'], ARRAY[]::TEXT[], 19, 10),
('math-1-subtract-think-add', 'math', '1', 'Subtract by thinking addition',
 'Find a difference as the number that adds on to make the total, and pick the addition fact that helps.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.B.4'], ARRAY[]::TEXT[], 20, 10),
('math-1-count-on', 'math', '1', 'Count on and count back',
 'Add by counting on and subtract by counting back, and say which numbers come next.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.C.5'], ARRAY[]::TEXT[], 21, 10),
('math-1-find-unknown', 'math', '1', 'Find the missing number',
 'Find the unknown number in an addition or subtraction equation, wherever it is.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.D.8'], ARRAY[]::TEXT[], 22, 10),
('math-1-subtract-tens', 'math', '1', 'Subtract tens',
 'Subtract multiples of 10 from 10 to 90, as tens and with an addition fact.',
 ARRAY['CCSS.MATH.CONTENT.1.NBT.C.6'], ARRAY[]::TEXT[], 23, 10),
('math-1-compose-shapes', 'math', '1', 'Make shapes from shapes',
 'Put squares, rectangles, triangles and trapezoids together, name the shape they make, and find the parts in a shape.',
 ARRAY['CCSS.MATH.CONTENT.1.G.A.2'], ARRAY[]::TEXT[], 24, 10)
ON CONFLICT (id) DO NOTHING;
