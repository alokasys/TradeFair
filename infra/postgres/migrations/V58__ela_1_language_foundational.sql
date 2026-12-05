-- V58: Grade 1 ELA language and foundational skills (CCSS RF.1.1, RF.1.2,
-- RF.1.4, L.1.4, L.1.5 and L.1.6): features of a sentence, sounds in words,
-- reading for meaning, word meanings, word relationships, and joining words.
-- Their questions are hand-written items in content/items/ela/1/, built to
-- the item specs in content/specs/ela/1/. No prerequisites, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-1-sentence-features',
 'ela', '1',
 'Features of a sentence',
 'Find where sentences start and end, count the words and sentences, and spot a missing capital or end mark.',
 ARRAY['CCSS.ELA-LITERACY.RF.1.1'],
 ARRAY[]::TEXT[], 7, 15),

('ela-1-sounds-in-words',
 'ela', '1',
 'Sounds in words',
 'Tell long vowel sounds from short ones, blend sounds into words, find the first, middle and last sound, and count the sounds in words with blends and digraphs.',
 ARRAY['CCSS.ELA-LITERACY.RF.1.2'],
 ARRAY[]::TEXT[], 8, 15),

('ela-1-reading-for-meaning',
 'ela', '1',
 'Reading for meaning',
 'Read short texts and answer questions, tell what happens next, and use the rest of the sentence to catch and fix a misread word.',
 ARRAY['CCSS.ELA-LITERACY.RF.1.4'],
 ARRAY[]::TEXT[], 9, 15),

('ela-1-word-meanings',
 'ela', '1',
 'Word meanings, word parts and root words',
 'Use clues in a sentence to work out a new word, use un-, re-, -ful, -less, -er and -ly, and find root words like look in looks, looked and looking.',
 ARRAY['CCSS.ELA-LITERACY.L.1.4'],
 ARRAY[]::TEXT[], 10, 15),

('ela-1-word-relationships',
 'ela', '1',
 'Sorting and defining words, and shades of meaning',
 'Sort words into groups, define a word by its group and what makes it different, connect words to real life, and tell apart words like glance, stare and glare or warm, hot and boiling.',
 ARRAY['CCSS.ELA-LITERACY.L.1.5'],
 ARRAY[]::TEXT[], 11, 15),

('ela-1-conjunctions',
 'ela', '1',
 'Joining words: because, so, and, but, or',
 'Join ideas with because, so, and, but and or, and with before, after and when, and finish sentences that give a reason or a result.',
 ARRAY['CCSS.ELA-LITERACY.L.1.6'],
 ARRAY[]::TEXT[], 12, 10)
ON CONFLICT (id) DO NOTHING;
