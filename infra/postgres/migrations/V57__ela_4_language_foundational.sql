-- V57: Grade 4 ELA language and foundational skills that had no skill:
-- grammar and usage (CCSS L.4.1), capitalization, punctuation and spelling
-- (L.4.2), word choice and formal English (L.4.3), figurative language and
-- word relationships (L.4.5), academic and topic words (L.4.6), reading
-- multisyllable words (RF.4.3) and reading accurately with context and
-- expression (RF.4.4). Their questions are hand-written items in
-- content/items/ela/4/, built to the item specs in content/specs/ela/4/.
-- No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-4-grammar-usage', 'ela', '4', 'Grammar and usage',
 'Use relative pronouns and adverbs, progressive tenses, helping verbs like can and must, adjective order and prepositional phrases; fix fragments and run-ons; and choose between words like to, too and two.',
 ARRAY['CCSS.ELA-LITERACY.L.4.1'], ARRAY[]::TEXT[], 7, 15),

('ela-4-capitalization-punctuation', 'ela', '4', 'Capitals, punctuation and spelling',
 'Capitalize names, places, titles and quotations; punctuate what people say and quotations from a text; put a comma before and, but or so in a compound sentence; and spell grade-level words.',
 ARRAY['CCSS.ELA-LITERACY.L.4.2'], ARRAY[]::TEXT[], 8, 15),

('ela-4-word-choice', 'ela', '4', 'Word choice and formal English',
 'Choose precise words, use punctuation for effect, and tell when formal English is needed and when informal English is fine.',
 ARRAY['CCSS.ELA-LITERACY.L.4.3'], ARRAY[]::TEXT[], 9, 15),

('ela-4-figurative-language', 'ela', '4', 'Similes, idioms and word relationships',
 'Explain similes and metaphors in context, the meaning of common idioms, adages and proverbs, and how synonyms and antonyms differ in shades of meaning.',
 ARRAY['CCSS.ELA-LITERACY.L.4.5'], ARRAY[]::TEXT[], 10, 15),

('ela-4-academic-vocabulary', 'ela', '4', 'Academic and topic words',
 'Use words that name precise actions and feelings, school words like summarize and evidence, and science words like habitat, erosion and endangered.',
 ARRAY['CCSS.ELA-LITERACY.L.4.6'], ARRAY[]::TEXT[], 11, 15),

('ela-4-decoding-multisyllable', 'ela', '4', 'Reading long words',
 'Read unfamiliar multisyllable words by dividing them into syllables, finding prefixes, base words and suffixes, and using letter-sound patterns.',
 ARRAY['CCSS.ELA-LITERACY.RF.4.3'], ARRAY[]::TEXT[], 12, 15),

('ela-4-reading-accuracy', 'ela', '4', 'Reading accurately',
 'Use context to check and fix words you misread, read with a purpose, and use punctuation and word clues to read aloud with expression.',
 ARRAY['CCSS.ELA-LITERACY.RF.4.4'], ARRAY[]::TEXT[], 13, 15)
ON CONFLICT (id) DO NOTHING;
