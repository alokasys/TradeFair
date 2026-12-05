-- V74: Grade 3 reading comprehension with real passages, the pilot of the
-- passage model (owner's decisions, 2026-12-02): one skill for reading
-- literature (CCSS RL.3) and one for reading informational text (RI.3).
-- Each passage carries 4 to 6 questions across the strand's standards; the
-- passages and their questions live in content/passages/ela/3/, built to the
-- item specs in content/specs/ela/3/reading.md. Literature passages are public
-- domain; informational ones are original. RL.3.7 and RI.3.7 (illustrations,
-- maps) wait until passages can carry pictures. RL.3.10 and RI.3.10 (reading
-- grade-band texts independently) are met by the passages themselves. No
-- prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-3-reading-literature',
 'ela', '3',
 'Reading literature: fables, tales and poems',
 'Read fables, folktales, a legend and poems, then answer questions about details, characters, word meanings, the lesson, how the parts fit together, and the narrator''s point of view.',
 ARRAY['CCSS.ELA-LITERACY.RL.3.1', 'CCSS.ELA-LITERACY.RL.3.2', 'CCSS.ELA-LITERACY.RL.3.3', 'CCSS.ELA-LITERACY.RL.3.4',
       'CCSS.ELA-LITERACY.RL.3.5', 'CCSS.ELA-LITERACY.RL.3.6', 'CCSS.ELA-LITERACY.RL.3.9', 'CCSS.ELA-LITERACY.RL.3.10'],
 ARRAY[]::TEXT[], 12, 20),

('ela-3-reading-informational',
 'ela', '3',
 'Reading informational text: animals, science and history',
 'Read short articles about animals, science and history, then answer questions about main ideas, steps and causes, word meanings, headings, the author''s point of view, and how two texts compare.',
 ARRAY['CCSS.ELA-LITERACY.RI.3.1', 'CCSS.ELA-LITERACY.RI.3.2', 'CCSS.ELA-LITERACY.RI.3.3', 'CCSS.ELA-LITERACY.RI.3.4',
       'CCSS.ELA-LITERACY.RI.3.5', 'CCSS.ELA-LITERACY.RI.3.6', 'CCSS.ELA-LITERACY.RI.3.8', 'CCSS.ELA-LITERACY.RI.3.9',
       'CCSS.ELA-LITERACY.RI.3.10'],
 ARRAY[]::TEXT[], 13, 20)

ON CONFLICT (id) DO NOTHING;
