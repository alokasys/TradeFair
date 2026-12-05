-- V64: Grade 3 ELA language and foundational skills (CCSS RF.3.3, RF.3.4,
-- L.3.2, L.3.3 and L.3.6): word analysis, reading for meaning, capitals,
-- commas, quotation marks and spelling, word choice and written English,
-- and academic words. Their questions are hand-written items in
-- content/items/ela/3/, built to the item specs in content/specs/ela/3/.
-- No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-3-word-analysis',
 'ela', '3',
 'Prefixes, suffixes and long words',
 'Know what common prefixes and suffixes mean, read words with -tion, -sion, -able and -ous, split long words into syllables, and read tricky words like island and though.',
 ARRAY['CCSS.ELA-LITERACY.RF.3.3'],
 ARRAY[]::TEXT[], 7, 15),

('ela-3-reading-for-meaning',
 'ela', '3',
 'Reading prose and poems for meaning',
 'Read short texts and poems and answer questions, use punctuation to read with expression, tell what a text is for, and fix a misread word.',
 ARRAY['CCSS.ELA-LITERACY.RF.3.4'],
 ARRAY[]::TEXT[], 8, 15),

('ela-3-conventions',
 'ela', '3',
 'Titles, commas, dialogue, possessives and spelling',
 'Capitalize titles, use commas in places and dates, punctuate dialogue, form possessives, spell words with suffixes, and use a dictionary''s ABC order and guide words.',
 ARRAY['CCSS.ELA-LITERACY.L.3.2'],
 ARRAY[]::TEXT[], 9, 15),

('ela-3-word-choice',
 'ela', '3',
 'Choosing words and writing standard English',
 'Choose exact, vivid words for effect, and change the way people talk into standard written English.',
 ARRAY['CCSS.ELA-LITERACY.L.3.3'],
 ARRAY[]::TEXT[], 10, 15),

('ela-3-academic-words',
 'ela', '3',
 'Direction words, subject words, and words for time and place',
 'Know what direction words like compare, predict and summarize ask, use grade 3 science, math and social studies words, and use words like during, meanwhile, beneath and between.',
 ARRAY['CCSS.ELA-LITERACY.L.3.6'],
 ARRAY[]::TEXT[], 11, 15)
ON CONFLICT (id) DO NOTHING;
