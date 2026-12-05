-- V49: Grade 8 standards that had no skills: rational approximations of
-- irrational numbers (CCSS 8.NS.A.2), square and cube roots (8.EE.A.2),
-- estimating with a single digit times a power of 10 (8.EE.A.3), and
-- operations in scientific notation (8.EE.A.4). Their questions come from
-- runtime item families (apps/api/src/families/math-8-roots-powers.ts), built
-- to the item specs in content/specs/math/8/NS-EE.md. No prerequisite, so
-- nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-8-irrational-estimates', 'math', '8', 'Estimate irrational numbers',
 'Find the whole numbers a square root lies between, estimate it to the nearest tenth, and compare it with other numbers.',
 ARRAY['CCSS.MATH.CONTENT.8.NS.A.2'], ARRAY[]::TEXT[], 9, 15),
('math-8-roots', 'math', '8', 'Square and cube roots',
 'Solve x² = p and x³ = p, evaluate roots of perfect squares and cubes, and tell which roots are irrational.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.A.2'], ARRAY[]::TEXT[], 10, 15),
('math-8-scientific-estimates', 'math', '8', 'Estimate with powers of 10',
 'Estimate very large and very small numbers as a single digit times a power of 10, and compare them.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.A.3'], ARRAY[]::TEXT[], 11, 15),
('math-8-scientific-operations', 'math', '8', 'Operations in scientific notation',
 'Multiply, divide and add numbers in scientific notation, change units, and read calculator displays.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.A.4'], ARRAY[]::TEXT[], 12, 20)
ON CONFLICT (id) DO NOTHING;
