-- V50: Grade 6 statistics (CCSS 6.SP.A.1–3 and 6.SP.B.4–5): statistical
-- questions, measures of center and variation, dot plots, histograms and box
-- plots, and summaries of data in lists. Their questions come from runtime
-- item families (apps/api/src/families/math-6-statistics.ts), drawn on the
-- line-plot figure (as a dot plot) and the new histogram and box-plot figures,
-- built to the item specs in content/specs/math/6/SP.md. No prerequisites, so
-- nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-6-statistical-questions',
 'math', '6',
 'Statistical questions',
 'Tell a statistical question, whose answers vary, from a question with a single answer, and tell what a measure of center or of variation says about data.',
 ARRAY['CCSS.MATH.CONTENT.6.SP.A.1', 'CCSS.MATH.CONTENT.6.SP.A.3'],
 ARRAY[]::TEXT[], 19, 15),

('math-6-data-displays',
 'math', '6',
 'Dot plots, histograms and box plots',
 'Read dot plots, histograms and box plots: counts, the median, the range and quartiles, outliers, and the share of the data in each part of a box plot.',
 ARRAY['CCSS.MATH.CONTENT.6.SP.A.2', 'CCSS.MATH.CONTENT.6.SP.B.4'],
 ARRAY[]::TEXT[], 20, 15),

('math-6-data-summaries',
 'math', '6',
 'Mean, median and spread',
 'Find the mean, median, mean absolute deviation and interquartile range of a data set, and choose the better measure of center when there is an outlier.',
 ARRAY['CCSS.MATH.CONTENT.6.SP.B.5'],
 ARRAY[]::TEXT[], 21, 20)
ON CONFLICT (id) DO NOTHING;
