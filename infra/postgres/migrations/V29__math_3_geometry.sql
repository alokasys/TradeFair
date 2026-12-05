-- V29: Quadrilaterals (CCSS 3.G.A.1) and partitioning shapes into equal
-- areas (3.G.A.2), which had no skills. Their questions come from runtime
-- item families (apps/api/src/families/math-3-geometry.ts), built to the item
-- specs in content/specs/math/3/G.md, with shapes drawn by the browser from
-- figure data. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-quadrilaterals',
 'math', '3',
 'Quadrilaterals',
 'Name quadrilaterals from their sides and angles, see that a square is also a rectangle and a rhombus, and find quadrilaterals that are none of these.',
 ARRAY['CCSS.MATH.CONTENT.3.G.A.1'],
 ARRAY[]::TEXT[], 22, 15),
('math-3-partition-shapes',
 'math', '3',
 'Equal parts of shapes',
 'Find shapes split into halves, thirds, fourths or sixths, name one equal part as a unit fraction, and see that equal parts can have different shapes.',
 ARRAY['CCSS.MATH.CONTENT.3.G.A.2'],
 ARRAY[]::TEXT[], 23, 15)
ON CONFLICT (id) DO NOTHING;
