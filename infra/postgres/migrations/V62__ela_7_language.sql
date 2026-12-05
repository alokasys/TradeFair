-- V62: Grade 7 ELA language standards that had no skill: phrases, clauses,
-- sentence types and modifiers (CCSS L.7.1), commas between coordinate
-- adjectives and spelling (L.7.2), precise and concise language (L.7.3) and
-- academic and topic words (L.7.6). Their questions are hand-written items
-- in content/items/ela/7/, built to the item specs in
-- content/specs/ela/7/L.md. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-7-phrases-clauses', 'ela', '7', 'Phrases, clauses and modifiers',
 'Explain what phrases and clauses do, choose simple, compound, complex and compound-complex sentences to show how ideas relate, and fix misplaced and dangling modifiers.',
 ARRAY['CCSS.ELA-LITERACY.L.7.1'], ARRAY[]::TEXT[], 9, 15),

('ela-7-commas-spelling', 'ela', '7', 'Commas between adjectives and spelling',
 'Use a comma between coordinate adjectives but not cumulative ones, and spell grade-level words correctly.',
 ARRAY['CCSS.ELA-LITERACY.L.7.2'], ARRAY[]::TEXT[], 10, 15),

('ela-7-concise-language', 'ela', '7', 'Precise and concise language',
 'Choose precise words and cut wordiness and redundancy without losing meaning.',
 ARRAY['CCSS.ELA-LITERACY.L.7.3'], ARRAY[]::TEXT[], 11, 15),

('ela-7-academic-vocabulary', 'ela', '7', 'Academic and topic words',
 'Use argument words like claim, counterclaim and credible, science words like heredity and compound, and history words like feudalism and guild.',
 ARRAY['CCSS.ELA-LITERACY.L.7.6'], ARRAY[]::TEXT[], 12, 15)
ON CONFLICT (id) DO NOTHING;
