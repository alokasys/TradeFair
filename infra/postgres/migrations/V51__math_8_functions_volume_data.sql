-- V51: Grade 8 standards that had no skills: linear and nonlinear functions
-- (CCSS 8.F.A.3), modeling with linear functions (8.F.B.4), volume of
-- cylinders, cones and spheres (8.G.C.9), using a linear model of data
-- (8.SP.A.3), and two-way tables (8.SP.A.4). Their questions come from
-- runtime item families (apps/api/src/families/math-8-functions-data.ts),
-- built to the item specs in content/specs/math/8/F-G-SP.md. No
-- prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-8-linear-functions', 'math', '8', 'Linear and nonlinear functions',
 'Tell which equations and tables are linear, and read the slope and y-intercept from y = mx + b.',
 ARRAY['CCSS.MATH.CONTENT.8.F.A.3'], ARRAY[]::TEXT[], 13, 15),
('math-8-linear-models', 'math', '8', 'Model with linear functions',
 'Write a linear function from two points, a story or a table, and explain what its rate of change and initial value mean.',
 ARRAY['CCSS.MATH.CONTENT.8.F.B.4'], ARRAY[]::TEXT[], 14, 20),
('math-8-cylinders-cones-spheres', 'math', '8', 'Volume of cylinders, cones and spheres',
 'Find the volume of cylinders, cones and spheres, find a missing height, and compare the three solids.',
 ARRAY['CCSS.MATH.CONTENT.8.G.C.9'], ARRAY[]::TEXT[], 15, 20),
('math-8-line-of-fit', 'math', '8', 'Use a line of fit',
 'Make predictions with the equation of a line of fit, and explain what its slope and intercept mean.',
 ARRAY['CCSS.MATH.CONTENT.8.SP.A.3'], ARRAY[]::TEXT[], 16, 15),
('math-8-two-way-tables', 'math', '8', 'Two-way tables',
 'Complete two-way tables, find relative frequencies, and decide whether two things are associated.',
 ARRAY['CCSS.MATH.CONTENT.8.SP.A.4'], ARRAY[]::TEXT[], 17, 15)
ON CONFLICT (id) DO NOTHING;
