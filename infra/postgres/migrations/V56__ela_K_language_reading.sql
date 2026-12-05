-- V56: Kindergarten ELA language and reading (CCSS L.K.1, L.K.2, L.K.4,
-- L.K.5, L.K.6 and RF.K.4): grammar and usage, capitals and end marks,
-- word meanings, word relationships, everyday words, and reading short
-- sentences. Their questions are hand-written items in content/items/ela/K/,
-- built to the item specs in content/specs/ela/K/. No prerequisites, so
-- nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-K-grammar-words',
 'ela', 'K',
 'Nouns, verbs, plurals and question words',
 'Tell naming words from action words, add -s or -es for more than one, use who, what, where, when, why and how, pick the small word that fits (in, on, to, from), and build whole sentences.',
 ARRAY['CCSS.ELA-LITERACY.L.K.1'],
 ARRAY[]::TEXT[], 6, 15),

('ela-K-capitals-punctuation',
 'ela', 'K',
 'Capitals, end marks and spelling sounds',
 'Start a sentence and the word I with a capital letter, end a sentence with a period or a question mark, and write the letters for short vowel and ending sounds.',
 ARRAY['CCSS.ELA-LITERACY.L.K.2'],
 ARRAY[]::TEXT[], 7, 15),

('ela-K-word-meanings',
 'ela', 'K',
 'Words with two meanings and word parts',
 'Tell which meaning a word has in a sentence (a duck, or to duck), and use -s, -ed, re-, un-, pre-, -ful and -less to work out what a word means.',
 ARRAY['CCSS.ELA-LITERACY.L.K.4'],
 ARRAY[]::TEXT[], 8, 15),

('ela-K-word-sorting',
 'ela', 'K',
 'Sorting words, opposites and shades of meaning',
 'Sort things into groups, match words to their opposites, connect words to real life, and tell apart words like walk, tiptoe and stomp.',
 ARRAY['CCSS.ELA-LITERACY.L.K.5'],
 ARRAY[]::TEXT[], 9, 15),

('ela-K-everyday-words',
 'ela', 'K',
 'Everyday words',
 'Use words for home and family, the body, feelings, weather and seasons, school, community helpers and stories.',
 ARRAY['CCSS.ELA-LITERACY.L.K.6'],
 ARRAY[]::TEXT[], 10, 10),

('ela-K-reading-sentences',
 'ela', 'K',
 'Read short sentences',
 'Read short sentences made of sight words and words to sound out, then match a picture, find a detail, check that a word makes sense, put a tiny story in order, and tell what a sign or label is for.',
 ARRAY['CCSS.ELA-LITERACY.RF.K.4'],
 ARRAY[]::TEXT[], 11, 15)
ON CONFLICT (id) DO NOTHING;
