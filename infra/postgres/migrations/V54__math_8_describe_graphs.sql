-- V54: Grade 8's last standard without a skill: describing a function
-- qualitatively from its graph (CCSS 8.F.B.5). Its questions come from
-- runtime item families (apps/api/src/families/math-8-describe-graphs.ts),
-- built to the item spec in content/specs/math/8/F-B-5.md, and draw their
-- graphs on the coordinate grid's open path. No prerequisite, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-8-describe-graphs', 'math', '8', 'Describe graphs',
 'Tell where a graph of a situation goes up, stays level or goes down, how fast, and for how long.',
 ARRAY['CCSS.MATH.CONTENT.8.F.B.5'], ARRAY[]::TEXT[], 29, 15)
ON CONFLICT (id) DO NOTHING;
