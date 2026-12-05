-- V63: Grade 8 ELA language standards that had no skill: verbals, voice and
-- mood (CCSS L.8.1), punctuation for pauses and omissions and spelling
-- (L.8.2), using voice and mood for effect (L.8.3), strategies for word
-- meaning (L.8.4) and academic and topic words (L.8.6). Their questions are
-- hand-written items in content/items/ela/8/, built to the item specs in
-- content/specs/ela/8/L.md. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-8-verbals-voice-mood', 'ela', '8', 'Verbals, voice and mood',
 'Explain what gerunds, participles and infinitives do; form active and passive verbs and the indicative, imperative, interrogative, conditional and subjunctive moods; and fix shifts in voice and mood.',
 ARRAY['CCSS.ELA-LITERACY.L.8.1'], ARRAY[]::TEXT[], 9, 15),

('ela-8-punctuation-spelling', 'ela', '8', 'Pauses, omissions and spelling',
 'Use commas, ellipses and dashes to show a pause or break, use an ellipsis to show words left out of a quotation, and spell grade-level words correctly.',
 ARRAY['CCSS.ELA-LITERACY.L.8.2'], ARRAY[]::TEXT[], 10, 15),

('ela-8-voice-mood-effects', 'ela', '8', 'Voice and mood for effect',
 'Choose active or passive voice to emphasize the actor or the action, and the conditional or subjunctive mood to express uncertainty or something contrary to fact.',
 ARRAY['CCSS.ELA-LITERACY.L.8.3'], ARRAY[]::TEXT[], 11, 15),

('ela-8-word-meaning-strategies', 'ela', '8', 'Figuring out word meanings',
 'Use context, Greek and Latin roots like cede, cred and ject, general and specialized references, and checks in context to find what words mean.',
 ARRAY['CCSS.ELA-LITERACY.L.8.4'], ARRAY[]::TEXT[], 12, 15),

('ela-8-academic-vocabulary', 'ela', '8', 'Academic and topic words',
 'Use argument words like rebuttal and corroborate, physics and chemistry words like inertia and reactant, and U.S. history words like federalism and Reconstruction.',
 ARRAY['CCSS.ELA-LITERACY.L.8.6'], ARRAY[]::TEXT[], 13, 15)
ON CONFLICT (id) DO NOTHING;
