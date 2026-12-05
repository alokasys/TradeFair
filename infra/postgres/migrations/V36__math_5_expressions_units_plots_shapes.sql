-- V36: The last grade 5 math standards without a skill: writing and reading
-- expressions (CCSS 5.OA.A.2), converting units (5.MD.A.1), line plots with
-- fractions (5.MD.B.2), and categories of shapes (5.G.B.3 and 5.G.B.4). Their
-- questions come from runtime item families
-- (apps/api/src/families/math-5-expressions-units.ts and math-5-plots-shapes.ts),
-- built to the item specs in content/specs/math/5/OA.md, MD.md and G.md. No
-- prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-5-write-expressions',
 'math', '5',
 'Write and read expressions',
 'Write calculations like "add 8 and 7, then multiply by 2" as 2 × (8 + 7), read expressions back in words, and compare 3 × (18,932 + 921) with 18,932 + 921 without calculating.',
 ARRAY['CCSS.MATH.CONTENT.5.OA.A.2'],
 ARRAY[]::TEXT[], 17, 15),
('math-5-convert-units',
 'math', '5',
 'Convert measurement units',
 'Convert between feet and inches, hours and minutes, meters and centimeters and other units in one system, including decimals like 5 cm = 0.05 m, and solve problems that need a conversion first.',
 ARRAY['CCSS.MATH.CONTENT.5.MD.A.1'],
 ARRAY[]::TEXT[], 18, 15),
('math-5-line-plots',
 'math', '5',
 'Line plots with fractions',
 'Read line plots of measurements in halves, fourths and eighths, find totals, and share the total equally, as when water is poured so every glass holds the same.',
 ARRAY['CCSS.MATH.CONTENT.5.MD.B.2'],
 ARRAY[]::TEXT[], 19, 20),
('math-5-classify-shapes',
 'math', '5',
 'Categories of shapes',
 'Sort quadrilaterals into categories, see that a square is a rectangle and a rhombus, and that a shape has everything its bigger category has.',
 ARRAY['CCSS.MATH.CONTENT.5.G.B.3', 'CCSS.MATH.CONTENT.5.G.B.4'],
 ARRAY[]::TEXT[], 20, 15)
ON CONFLICT (id) DO NOTHING;
