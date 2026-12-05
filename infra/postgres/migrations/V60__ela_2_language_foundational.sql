-- V60: Grade 2 ELA language and foundational skills (CCSS RF.2.3, RF.2.4,
-- L.2.3, L.2.5 and L.2.6): phonics and word analysis, reading for meaning,
-- formal and informal English, shades of meaning, and describing with
-- adjectives and adverbs. Their questions are hand-written items in
-- content/items/ela/2/, built to the item specs in content/specs/ela/2/.
-- No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-2-phonics',
 'ela', '2',
 'Vowel teams, syllables and tricky words',
 'Read vowel teams like ai, oa and igh, split two-syllable words, break words into prefix, base and suffix, tell which sound ea, ow, oo, c and g make, and spell words like said and friend.',
 ARRAY['CCSS.ELA-LITERACY.RF.2.3'],
 ARRAY[]::TEXT[], 7, 15),

('ela-2-reading-for-meaning',
 'ela', '2',
 'Reading for meaning',
 'Read short texts and answer who, what, where and why, tell what a text is for, and use the rest of the sentence to catch and fix a misread word.',
 ARRAY['CCSS.ELA-LITERACY.RF.2.4'],
 ARRAY[]::TEXT[], 8, 15),

('ela-2-formal-informal',
 'ela', '2',
 'Formal and informal English',
 'Tell formal English from informal, choose which fits a friend, a principal, a letter or a report, and say things the formal way.',
 ARRAY['CCSS.ELA-LITERACY.L.2.3'],
 ARRAY[]::TEXT[], 9, 15),

('ela-2-shades-of-meaning',
 'ela', '2',
 'Describing things and shades of meaning',
 'Describe foods, places and things, and tell apart close words like toss, throw and hurl or thin, slender and scrawny.',
 ARRAY['CCSS.ELA-LITERACY.L.2.5'],
 ARRAY[]::TEXT[], 10, 15),

('ela-2-describing-words',
 'ela', '2',
 'Describing with adjectives and adverbs',
 'Choose exact describing words, use adverbs that tell how, when and where, tell adjectives from adverbs, and make -ly words.',
 ARRAY['CCSS.ELA-LITERACY.L.2.6'],
 ARRAY[]::TEXT[], 11, 15)
ON CONFLICT (id) DO NOTHING;
