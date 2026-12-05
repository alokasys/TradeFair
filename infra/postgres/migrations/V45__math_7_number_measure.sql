-- V45: Grade 7 standards that had no skills: unit rates with fractions
-- (CCSS 7.RP.A.1), word problems with rational numbers (7.NS.A.3),
-- multi-step problems with numbers in any form (7.EE.B.3), scale drawings
-- (7.G.A.1), and area, volume and surface area (7.G.B.6). Their questions
-- come from runtime item families (apps/api/src/families/math-7-number-measure.ts),
-- built to the item specs in content/specs/math/7/. No prerequisite, so nobody
-- is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-7-unit-rates-fractions', 'math', '7', 'Unit rates with fractions',
 'Find unit rates when both quantities are fractions, compare two rates, and find a price per pound.',
 ARRAY['CCSS.MATH.CONTENT.7.RP.A.1'], ARRAY[]::TEXT[], 9, 15),
('math-7-rational-word-problems', 'math', '7', 'Word problems with rational numbers',
 'Solve problems about temperatures, elevations and money with positive and negative decimals.',
 ARRAY['CCSS.MATH.CONTENT.7.NS.A.3'], ARRAY[]::TEXT[], 10, 15),
('math-7-multi-step-rational', 'math', '7', 'Multi-step problems in any form',
 'Solve multi-step problems with fractions, decimals and percents, and check answers by estimating.',
 ARRAY['CCSS.MATH.CONTENT.7.EE.B.3'], ARRAY[]::TEXT[], 11, 20),
('math-7-scale-drawings', 'math', '7', 'Scale drawings',
 'Find actual lengths and areas from a scale drawing, and redraw at a different scale.',
 ARRAY['CCSS.MATH.CONTENT.7.G.A.1'], ARRAY[]::TEXT[], 12, 15),
('math-7-area-volume-surface', 'math', '7', 'Area, volume and surface area',
 'Find the area of composite shapes, the volume of prisms, and the surface area of boxes.',
 ARRAY['CCSS.MATH.CONTENT.7.G.B.6'], ARRAY[]::TEXT[], 13, 20)
ON CONFLICT (id) DO NOTHING;
