-- V34: Kindergarten number standards that had no skills: counting to 20 and
-- writing a count, 0 included (CCSS K.CC.A.3, K.CC.B.5), one more and the
-- same count however things are moved (K.CC.B.4), splitting numbers up to
-- 10 into two parts (K.OA.A.3), making 10 (K.OA.A.4), and teen numbers as
-- ten and some ones (K.NBT.A.1). Their questions come from runtime item
-- families (apps/api/src/families/math-K-number.ts), built to the item specs
-- in content/specs/math/K/, with pictures a child can count. No prerequisite,
-- so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-K-how-many',
 'math', 'K',
 'How many?',
 'Count up to 20 pictures in rows and rectangles to say how many, pick out a group with a given number, and use 0 for none.',
 ARRAY['CCSS.MATH.CONTENT.K.CC.B.5', 'CCSS.MATH.CONTENT.K.CC.A.3'],
 ARRAY[]::TEXT[], 8, 10),
('math-K-one-more',
 'math', 'K',
 'One more',
 'Find how many there are when one more comes, and see that moving things or counting them in another order never changes how many.',
 ARRAY['CCSS.MATH.CONTENT.K.CC.B.4'],
 ARRAY[]::TEXT[], 9, 10),
('math-K-number-pairs',
 'math', 'K',
 'Numbers in two parts',
 'Split numbers up to 10 into two parts in more than one way, and write a split as an equation such as 5 = 2 + 3.',
 ARRAY['CCSS.MATH.CONTENT.K.OA.A.3'],
 ARRAY[]::TEXT[], 10, 10),
('math-K-make-ten',
 'math', 'K',
 'Make 10',
 'Find the number that makes 10 with a number from 1 to 9, on a ten-frame and as an equation.',
 ARRAY['CCSS.MATH.CONTENT.K.OA.A.4'],
 ARRAY[]::TEXT[], 11, 10),
('math-K-teen-numbers',
 'math', 'K',
 'Teen numbers',
 'See the numbers 11 to 19 as ten ones and some more ones, on ten-frames and as equations such as 18 = 10 + 8.',
 ARRAY['CCSS.MATH.CONTENT.K.NBT.A.1'],
 ARRAY[]::TEXT[], 12, 10)
ON CONFLICT (id) DO NOTHING;

-- Adding and subtracting within 5 is the fluency K.OA.A.5 asks for; both
-- skills were tagged only with K.OA.A.1 and A.2.
UPDATE skills
SET ccss_standards = array_append(ccss_standards, 'CCSS.MATH.CONTENT.K.OA.A.5')
WHERE id IN ('math-K-add-within-5', 'math-K-subtract-within-5')
  AND NOT ('CCSS.MATH.CONTENT.K.OA.A.5' = ANY (ccss_standards));
