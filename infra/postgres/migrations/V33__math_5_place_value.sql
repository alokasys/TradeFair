-- V33: Grade 5 place value (CCSS 5.NBT.A.1–A.4), which had no skills: a digit
-- is worth 10 times as much as one place to its right and 1/10 of one place to
-- its left, powers of 10 and exponents, reading, writing and comparing
-- decimals to thousandths, and rounding decimals. Their questions come from
-- runtime item families (apps/api/src/families/math-5-decimals.ts), built to
-- the item specs in content/specs/math/5/NBT.md. No prerequisite, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-5-powers-of-ten',
 'math', '5',
 'Place value and powers of 10',
 'See that a digit is worth 10 times as much one place to the left and 1/10 as much one place to the right, move the decimal point when multiplying or dividing by 10, 100 or 1,000, and write powers of 10 with exponents.',
 ARRAY['CCSS.MATH.CONTENT.5.NBT.A.1', 'CCSS.MATH.CONTENT.5.NBT.A.2'],
 ARRAY[]::TEXT[], 8, 15),
('math-5-decimal-place-value',
 'math', '5',
 'Decimals to thousandths',
 'Read and write decimals to thousandths in words and in expanded form, compare them, and round them to any place.',
 ARRAY['CCSS.MATH.CONTENT.5.NBT.A.3', 'CCSS.MATH.CONTENT.5.NBT.A.4'],
 ARRAY[]::TEXT[], 9, 15)
ON CONFLICT (id) DO NOTHING;
