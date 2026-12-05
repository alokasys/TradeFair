-- Seed: Middle School Math Curriculum — Grades 6, 7, 8
-- Standards: Common Core State Standards for Mathematics (CCSS.MATH.CONTENT).
-- 8 skills per grade, chained into a genuine cross-grade prerequisite tree
-- (e.g. Grade 7 proportional relationships builds on Grade 6 ratios).
-- All inserts use ON CONFLICT (id) DO NOTHING for idempotency.

-- ═══════════════════════════════════════════════════════════════════
-- MATH — Grade 6
-- ═══════════════════════════════════════════════════════════════════

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES

('math-6-ratios-unit-rates',
 'math', '6',
 'Ratios and unit rates',
 'Understand the concept of a ratio and use ratio/rate language to describe a relationship between two quantities, including unit rates.',
 ARRAY['CCSS.MATH.CONTENT.6.RP.A.1', 'CCSS.MATH.CONTENT.6.RP.A.2'],
 ARRAY[]::TEXT[], 1, 15),

('math-6-percent-problems',
 'math', '6',
 'Solve percent problems',
 'Find a percent of a quantity as a rate per 100, and solve problems involving finding the whole given a part and the percent.',
 ARRAY['CCSS.MATH.CONTENT.6.RP.A.3'],
 ARRAY['math-6-ratios-unit-rates'], 2, 15),

('math-6-divide-fractions',
 'math', '6',
 'Divide fractions by fractions',
 'Interpret and compute quotients of fractions, and solve word problems involving division of fractions by fractions.',
 ARRAY['CCSS.MATH.CONTENT.6.NS.A.1'],
 ARRAY[]::TEXT[], 3, 15),

('math-6-negative-numbers',
 'math', '6',
 'Understand positive and negative numbers',
 'Understand that positive and negative numbers describe quantities having opposite directions or values, and locate them on a number line.',
 ARRAY['CCSS.MATH.CONTENT.6.NS.C.5', 'CCSS.MATH.CONTENT.6.NS.C.6'],
 ARRAY[]::TEXT[], 4, 15),

('math-6-absolute-value',
 'math', '6',
 'Absolute value and ordering rational numbers',
 'Interpret absolute value as magnitude, and order rational numbers including negatives on a number line.',
 ARRAY['CCSS.MATH.CONTENT.6.NS.C.7'],
 ARRAY['math-6-negative-numbers'], 5, 15),

('math-6-exponents',
 'math', '6',
 'Numerical expressions with exponents',
 'Write and evaluate numerical expressions involving whole-number exponents.',
 ARRAY['CCSS.MATH.CONTENT.6.EE.A.1'],
 ARRAY[]::TEXT[], 6, 15),

('math-6-one-step-equations',
 'math', '6',
 'Solve one-variable equations',
 'Solve real-world and mathematical problems by writing and solving one-variable equations and inequalities of the form x + p = q.',
 ARRAY['CCSS.MATH.CONTENT.6.EE.B.5', 'CCSS.MATH.CONTENT.6.EE.B.7'],
 ARRAY['math-6-exponents'], 7, 20),

('math-6-area-polygons',
 'math', '6',
 'Area of triangles and polygons',
 'Find the area of right triangles, other triangles, and polygons by composing into rectangles or decomposing into triangles.',
 ARRAY['CCSS.MATH.CONTENT.6.G.A.1'],
 ARRAY[]::TEXT[], 8, 15),

-- ═══════════════════════════════════════════════════════════════════
-- MATH — Grade 7
-- ═══════════════════════════════════════════════════════════════════

('math-7-proportional-relationships',
 'math', '7',
 'Analyze proportional relationships',
 'Decide whether two quantities are in a proportional relationship, and identify the constant of proportionality.',
 ARRAY['CCSS.MATH.CONTENT.7.RP.A.2'],
 ARRAY[]::TEXT[], 1, 15),

('math-7-percent-applications',
 'math', '7',
 'Multi-step percent problems',
 'Use proportional relationships to solve multistep percent problems, including tax, tip, markup, and discount.',
 ARRAY['CCSS.MATH.CONTENT.7.RP.A.3'],
 ARRAY['math-7-proportional-relationships'], 2, 20),

('math-7-add-subtract-rational',
 'math', '7',
 'Add and subtract rational numbers',
 'Apply properties of operations to add and subtract rational numbers, including combinations of positive and negative numbers.',
 ARRAY['CCSS.MATH.CONTENT.7.NS.A.1'],
 ARRAY[]::TEXT[], 3, 15),

('math-7-multiply-divide-rational',
 'math', '7',
 'Multiply and divide rational numbers',
 'Apply properties of operations to multiply and divide rational numbers, and understand rules for signs of the result.',
 ARRAY['CCSS.MATH.CONTENT.7.NS.A.2'],
 ARRAY['math-7-add-subtract-rational'], 4, 15),

('math-7-linear-expressions',
 'math', '7',
 'Simplify and expand linear expressions',
 'Apply properties of operations to add, subtract, factor, and expand linear expressions with rational coefficients.',
 ARRAY['CCSS.MATH.CONTENT.7.EE.A.1', 'CCSS.MATH.CONTENT.7.EE.A.2'],
 ARRAY[]::TEXT[], 5, 15),

('math-7-two-step-equations',
 'math', '7',
 'Solve two-step equations and inequalities',
 'Solve multistep real-life and mathematical problems using two-step equations and inequalities with rational numbers.',
 ARRAY['CCSS.MATH.CONTENT.7.EE.B.4'],
 ARRAY['math-7-linear-expressions'], 6, 20),

('math-7-circles',
 'math', '7',
 'Circumference and area of circles',
 'Know and use the formulas for the circumference and area of a circle to solve problems.',
 ARRAY['CCSS.MATH.CONTENT.7.G.B.4'],
 ARRAY[]::TEXT[], 7, 15),

('math-7-probability',
 'math', '7',
 'Probability of simple events',
 'Understand that probability of a chance event is a number between 0 and 1, and approximate probability from observed frequency.',
 ARRAY['CCSS.MATH.CONTENT.7.SP.C.5', 'CCSS.MATH.CONTENT.7.SP.C.7'],
 ARRAY[]::TEXT[], 8, 15),

-- ═══════════════════════════════════════════════════════════════════
-- MATH — Grade 8
-- ═══════════════════════════════════════════════════════════════════

('math-8-irrational-numbers',
 'math', '8',
 'Rational vs. irrational numbers',
 'Know that numbers that are not rational are called irrational, and convert repeating decimals into fractions.',
 ARRAY['CCSS.MATH.CONTENT.8.NS.A.1'],
 ARRAY[]::TEXT[], 1, 15),

('math-8-exponent-rules',
 'math', '8',
 'Laws of exponents',
 'Know and apply the properties of integer exponents to generate equivalent numerical expressions.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.A.1'],
 ARRAY[]::TEXT[], 2, 15),

('math-8-linear-equations',
 'math', '8',
 'Solve linear equations in one variable',
 'Solve linear equations with one variable, including equations with variables on both sides and equations with no or infinitely many solutions.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.C.7'],
 ARRAY[]::TEXT[], 3, 20),

('math-8-slope',
 'math', '8',
 'Understand slope as a unit rate',
 'Graph proportional relationships and interpret the unit rate as the slope of the graph, comparing two different proportional relationships.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.B.5'],
 ARRAY[]::TEXT[], 4, 15),

('math-8-systems-equations',
 'math', '8',
 'Solve systems of two linear equations',
 'Solve systems of two linear equations in two variables algebraically and estimate solutions by graphing.',
 ARRAY['CCSS.MATH.CONTENT.8.EE.C.8'],
 ARRAY['math-8-linear-equations', 'math-8-slope'], 5, 20),

('math-8-functions',
 'math', '8',
 'Define, evaluate, and compare functions',
 'Understand that a function assigns exactly one output to each input, and compare properties of two functions from different representations.',
 ARRAY['CCSS.MATH.CONTENT.8.F.A.1', 'CCSS.MATH.CONTENT.8.F.A.2'],
 ARRAY['math-8-slope'], 6, 15),

('math-8-pythagorean-theorem',
 'math', '8',
 'Pythagorean theorem applications',
 'Apply the Pythagorean Theorem to determine unknown side lengths in right triangles and to find distances in real-world problems.',
 ARRAY['CCSS.MATH.CONTENT.8.G.B.7'],
 ARRAY[]::TEXT[], 7, 15),

('math-8-scatter-plots',
 'math', '8',
 'Scatter plots and linear association',
 'Construct and interpret scatter plots to investigate patterns of association between two quantities, including linear association.',
 ARRAY['CCSS.MATH.CONTENT.8.SP.A.1', 'CCSS.MATH.CONTENT.8.SP.A.2'],
 ARRAY[]::TEXT[], 8, 15)

ON CONFLICT (id) DO NOTHING;
