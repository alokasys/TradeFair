-- V61: Grade 6 ELA language standards that had no skill: pronouns and
-- standard English (CCSS L.6.1), punctuating extra information and spelling
-- (L.6.2), sentence variety and consistent style and tone (L.6.3),
-- strategies for word meaning (L.6.4) and academic and topic words (L.6.6).
-- Their questions are hand-written items in content/items/ela/6/, built to
-- the item specs in content/specs/ela/6/L.md. No prerequisites, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-6-pronouns-usage', 'ela', '6', 'Pronouns and standard English',
 'Use pronouns in the right case, use intensive pronouns, fix shifts in pronoun number and person and vague pronouns, and recognize and fix nonstandard English.',
 ARRAY['CCSS.ELA-LITERACY.L.6.1'], ARRAY[]::TEXT[], 9, 15),

('ela-6-punctuation-spelling', 'ela', '6', 'Commas, dashes, parentheses and spelling',
 'Use commas, parentheses and dashes to set off extra information, and spell grade-level words correctly.',
 ARRAY['CCSS.ELA-LITERACY.L.6.2'], ARRAY[]::TEXT[], 10, 15),

('ela-6-style-tone', 'ela', '6', 'Sentence variety, style and tone',
 'Vary sentence patterns for meaning, interest and style, and keep a consistent style and tone.',
 ARRAY['CCSS.ELA-LITERACY.L.6.3'], ARRAY[]::TEXT[], 11, 15),

('ela-6-word-meaning-strategies', 'ela', '6', 'Figuring out word meanings',
 'Use context, Greek and Latin roots and affixes, dictionaries, glossaries and thesauruses to find and check what words mean.',
 ARRAY['CCSS.ELA-LITERACY.L.6.4'], ARRAY[]::TEXT[], 12, 15),

('ela-6-academic-vocabulary', 'ela', '6', 'Academic and topic words',
 'Use school words like analyze, evaluate and justify, science words like density and photosynthesis, and history words like empire, dynasty and republic.',
 ARRAY['CCSS.ELA-LITERACY.L.6.6'], ARRAY[]::TEXT[], 13, 15)
ON CONFLICT (id) DO NOTHING;
