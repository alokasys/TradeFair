-- V35: Grade 5 multi-digit multiplication (CCSS 5.NBT.B.5), division with
-- 2-digit divisors (5.NBT.B.6), adding and subtracting fractions with unlike
-- denominators (5.NF.A.1), fraction word problems (5.NF.A.2), fractions as
-- division (5.NF.B.3), multiplication as scaling (5.NF.B.5) and fraction
-- multiplication problems (5.NF.B.6), which had no skills. Their questions
-- come from runtime item families (apps/api/src/families/math-5-multiply-divide.ts,
-- math-5-fractions.ts and math-5-fraction-multiply.ts), built to the item
-- specs in content/specs/math/5/NBT.md and NF.md. The first file also adds
-- division to math-5-decimals-operations (5.NBT.B.7), which needs no schema
-- change. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-5-multiply-multidigit',
 'math', '5',
 'Multiply multi-digit numbers',
 'Multiply numbers like 856 × 31 and 609 × 412 with the standard algorithm, write each partial product in its place, and solve word problems about equal groups.',
 ARRAY['CCSS.MATH.CONTENT.5.NBT.B.5'],
 ARRAY[]::TEXT[], 10, 20),
('math-5-divide-two-digit',
 'math', '5',
 'Divide by 2-digit numbers',
 'Divide numbers up to 9,999 by 2-digit numbers, by taking away groups place by place, with and without remainders, and solve word problems about equal groups and shares.',
 ARRAY['CCSS.MATH.CONTENT.5.NBT.B.6'],
 ARRAY[]::TEXT[], 11, 20),
('math-5-fractions-unlike',
 'math', '5',
 'Add and subtract unlike fractions',
 'Add and subtract fractions and mixed numbers with different denominators by renaming them with a common denominator.',
 ARRAY['CCSS.MATH.CONTENT.5.NF.A.1'],
 ARRAY[]::TEXT[], 12, 20),
('math-5-fraction-word-problems',
 'math', '5',
 'Fraction word problems',
 'Solve word problems that add or subtract fractions of the same whole, and use benchmark fractions to tell whether an answer makes sense.',
 ARRAY['CCSS.MATH.CONTENT.5.NF.A.2'],
 ARRAY[]::TEXT[], 13, 15),
('math-5-fraction-as-division',
 'math', '5',
 'Fractions as division',
 'See that a fraction is its numerator divided by its denominator, share things equally to get fraction and mixed-number answers, and tell which two whole numbers a share lies between.',
 ARRAY['CCSS.MATH.CONTENT.5.NF.B.3'],
 ARRAY[]::TEXT[], 14, 15),
('math-5-multiply-scaling',
 'math', '5',
 'Multiplying as resizing',
 'Tell without multiplying whether a product is bigger, smaller or the same as a factor, by comparing the fraction with 1, and see why multiplying by 5/5 keeps a fraction the same.',
 ARRAY['CCSS.MATH.CONTENT.5.NF.B.5'],
 ARRAY[]::TEXT[], 15, 15),
('math-5-fraction-multiply-problems',
 'math', '5',
 'Fraction multiplication problems',
 'Solve word problems with a fraction of a group, a part of a part, and a mixed number times a whole number.',
 ARRAY['CCSS.MATH.CONTENT.5.NF.B.6'],
 ARRAY[]::TEXT[], 16, 20)
ON CONFLICT (id) DO NOTHING;
