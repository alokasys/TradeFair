-- V59: Grade 5 ELA language and foundational skills that had no skill:
-- grammar and usage (CCSS L.5.1), punctuation and spelling (L.5.2),
-- sentence style and varieties of English (L.5.3), figurative language and
-- word relationships (L.5.5), transition and topic words (L.5.6), reading
-- multisyllable words (RF.5.3) and reading accurately with context and
-- expression (RF.5.4). Their questions are hand-written items in
-- content/items/ela/5/, built to the item specs in content/specs/ela/5/.
-- No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-5-grammar-usage', 'ela', '5', 'Grammar and usage',
 'Explain what conjunctions, prepositions and interjections do; form and use the perfect tenses; use tense to show time and order; fix shifts in tense; and use pairs like either/or and neither/nor.',
 ARRAY['CCSS.ELA-LITERACY.L.5.1'], ARRAY[]::TEXT[], 7, 15),

('ela-5-punctuation-spelling', 'ela', '5', 'Commas, titles and spelling',
 'Use commas in a series, after an introductory part, with yes and no, tag questions and names; mark titles with italics or quotation marks; and spell grade-level words.',
 ARRAY['CCSS.ELA-LITERACY.L.5.2'], ARRAY[]::TEXT[], 8, 15),

('ela-5-sentence-style', 'ela', '5', 'Sentence style and kinds of English',
 'Combine, shorten and expand sentences for meaning and interest, and compare the kinds of English characters use in stories, plays and poems.',
 ARRAY['CCSS.ELA-LITERACY.L.5.3'], ARRAY[]::TEXT[], 9, 15),

('ela-5-figurative-language', 'ela', '5', 'Figurative language, idioms and homographs',
 'Interpret similes, metaphors and personification in context, explain idioms, adages and proverbs, and use synonyms, antonyms and homographs to understand words.',
 ARRAY['CCSS.ELA-LITERACY.L.5.5'], ARRAY[]::TEXT[], 10, 15),

('ela-5-academic-vocabulary', 'ela', '5', 'Transition and topic words',
 'Use words that signal contrast, addition, result and example, like however and therefore, and science and social studies words like ecosystem, orbit and democracy.',
 ARRAY['CCSS.ELA-LITERACY.L.5.6'], ARRAY[]::TEXT[], 11, 15),

('ela-5-decoding-multisyllable', 'ela', '5', 'Reading long words',
 'Read unfamiliar multisyllable words using syllable patterns, stress, Greek and Latin word parts, suffixes and letter-sound patterns.',
 ARRAY['CCSS.ELA-LITERACY.RF.5.3'], ARRAY[]::TEXT[], 12, 15),

('ela-5-reading-accuracy', 'ela', '5', 'Reading accurately',
 'Use context to check and fix misread words, read words with two pronunciations, read with a purpose, and use text clues to read aloud with expression.',
 ARRAY['CCSS.ELA-LITERACY.RF.5.4'], ARRAY[]::TEXT[], 13, 15)
ON CONFLICT (id) DO NOTHING;
