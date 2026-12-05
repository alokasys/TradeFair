-- V41: Grade 2 standards that had no skills: adding up to four two-digit
-- numbers (CCSS 2.NBT.B.6), explaining why place-value strategies work
-- (2.NBT.B.9), measuring one thing with two different units (2.MD.A.2) and
-- line plots of lengths in whole inches (2.MD.D.9). Their questions come from
-- runtime item families (apps/api/src/families/math-2-batch.ts), built to the
-- item specs in content/specs/math/2/. No prerequisite, so nobody is locked
-- out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-2-add-four', 'math', '2', 'Add up to four numbers',
 'Add three or four two-digit numbers by adding the tens, then the ones.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.B.6'], ARRAY[]::TEXT[], 23, 10),
('math-2-explain-strategies', 'math', '2', 'Why strategies work',
 'Show adding with tens and ones, explain why making a ten works, and check a subtraction by adding.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.B.9'], ARRAY[]::TEXT[], 24, 10),
('math-2-measure-two-units', 'math', '2', 'Measure with two units',
 'Measure one thing with a short unit and a long one, and explain why the longer unit takes fewer.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.A.2'], ARRAY[]::TEXT[], 25, 10),
('math-2-line-plots', 'math', '2', 'Line plots of lengths',
 'Read line plots of lengths in whole inches: how many at a length, how many in all, the most common length, and how many more.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.D.9'], ARRAY[]::TEXT[], 26, 10)
ON CONFLICT (id) DO NOTHING;
