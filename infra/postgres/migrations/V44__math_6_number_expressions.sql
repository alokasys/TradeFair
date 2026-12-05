-- V44: Grade 6 computation and expressions (CCSS 6.NS.B.2–4, 6.EE.A.2–4,
-- 6.EE.B.6, 6.EE.B.8 and 6.EE.C.9), the grade-6 standards that had no skill
-- and need no figure of their own. Their questions come from runtime item
-- families (apps/api/src/families/math-6-number-system.ts and
-- math-6-expressions.ts), built to the item specs in content/specs/math/6/.
-- No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-6-long-division',
 'math', '6',
 'Divide multi-digit numbers',
 'Divide multi-digit whole numbers with the standard algorithm, including quotients with a zero digit, and decide what a remainder means in a story.',
 ARRAY['CCSS.MATH.CONTENT.6.NS.B.2'],
 ARRAY[]::TEXT[], 9, 15),

('math-6-decimal-operations',
 'math', '6',
 'Add, subtract, multiply and divide decimals',
 'Use the standard algorithms to add, subtract, multiply and divide multi-digit decimals, placing the decimal point correctly.',
 ARRAY['CCSS.MATH.CONTENT.6.NS.B.3'],
 ARRAY[]::TEXT[], 10, 15),

('math-6-gcf-lcm',
 'math', '6',
 'Greatest common factor and least common multiple',
 'Find the greatest common factor of two numbers up to 100 and the least common multiple of two numbers up to 12, and use the distributive property to factor a sum.',
 ARRAY['CCSS.MATH.CONTENT.6.NS.B.4'],
 ARRAY[]::TEXT[], 11, 15),

('math-6-variable-expressions',
 'math', '6',
 'Expressions with variables',
 'Write expressions with letters from words and stories, name their parts, and evaluate them, formulas included.',
 ARRAY['CCSS.MATH.CONTENT.6.EE.A.2', 'CCSS.MATH.CONTENT.6.EE.B.6'],
 ARRAY[]::TEXT[], 12, 15),

('math-6-equivalent-expressions',
 'math', '6',
 'Equivalent expressions',
 'Use the distributive property and combine like terms to write equivalent expressions, and tell which expressions are equivalent.',
 ARRAY['CCSS.MATH.CONTENT.6.EE.A.3', 'CCSS.MATH.CONTENT.6.EE.A.4'],
 ARRAY[]::TEXT[], 13, 15),

('math-6-inequalities',
 'math', '6',
 'Inequalities',
 'Write inequalities of the form x > c or x < c for a condition, and recognize that they have infinitely many solutions.',
 ARRAY['CCSS.MATH.CONTENT.6.EE.B.8'],
 ARRAY[]::TEXT[], 14, 15),

('math-6-dependent-variables',
 'math', '6',
 'Dependent and independent variables',
 'Tell the dependent variable from the independent one, and write the equation that links them from a story, a table or a graph.',
 ARRAY['CCSS.MATH.CONTENT.6.EE.C.9'],
 ARRAY[]::TEXT[], 15, 15)
ON CONFLICT (id) DO NOTHING;
