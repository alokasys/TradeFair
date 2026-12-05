-- V48: Grade 7 statistics and probability standards that had no skills:
-- representative samples (CCSS 7.SP.A.1), inferences from random samples
-- (7.SP.A.2), how far apart two distributions are (7.SP.B.3), comparing two
-- samples (7.SP.B.4), long-run relative frequency (7.SP.C.6) and compound
-- events (7.SP.C.8). Their questions come from runtime item families
-- (apps/api/src/families/math-7-statistics.ts), built to the item specs in
-- content/specs/math/7/SP.md. No prerequisite, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-7-sampling', 'math', '7', 'Representative samples',
 'Choose a sample that represents a whole group, and explain why a sample might not.',
 ARRAY['CCSS.MATH.CONTENT.7.SP.A.1'], ARRAY[]::TEXT[], 17, 15),
('math-7-sample-inferences', 'math', '7', 'Inferences from random samples',
 'Scale a random sample up to a whole group, and use several samples to see how far off an estimate might be.',
 ARRAY['CCSS.MATH.CONTENT.7.SP.A.2'], ARRAY[]::TEXT[], 18, 15),
('math-7-distribution-overlap', 'math', '7', 'How far apart two groups are',
 'Express the difference between two means as a multiple of the mean absolute deviation.',
 ARRAY['CCSS.MATH.CONTENT.7.SP.B.3'], ARRAY[]::TEXT[], 19, 15),
('math-7-compare-samples', 'math', '7', 'Compare two samples',
 'Compare two random samples by their means and ranges.',
 ARRAY['CCSS.MATH.CONTENT.7.SP.B.4'], ARRAY[]::TEXT[], 20, 15),
('math-7-relative-frequency', 'math', '7', 'Predict with relative frequency',
 'Predict how often something happens from its probability or from data collected so far.',
 ARRAY['CCSS.MATH.CONTENT.7.SP.C.6'], ARRAY[]::TEXT[], 21, 15),
('math-7-compound-events', 'math', '7', 'Compound events',
 'Count the outcomes of two stages and find the probability of a compound event.',
 ARRAY['CCSS.MATH.CONTENT.7.SP.C.8'], ARRAY[]::TEXT[], 22, 20)
ON CONFLICT (id) DO NOTHING;
