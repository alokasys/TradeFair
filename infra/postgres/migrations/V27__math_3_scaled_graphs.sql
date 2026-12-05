-- V27: Scaled picture and bar graphs, CCSS 3.MD.B.3, which had no skill. Its
-- questions come from runtime item families
-- (apps/api/src/families/math-3-scaled-graphs.ts), built to the item spec in
-- content/specs/math/3/MD.md, with picture and bar graphs drawn by the
-- browser from figure data. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-scaled-graphs',
 'math', '3',
 'Scaled picture and bar graphs',
 'Read picture graphs where each symbol stands for 2, 5 or 10, and bar graphs with a scale counting by 2s, 5s or 10s, and solve one- and two-step how-many-more and how-many-fewer problems.',
 ARRAY['CCSS.MATH.CONTENT.3.MD.B.3'],
 ARRAY[]::TEXT[], 21, 15)
ON CONFLICT (id) DO NOTHING;
