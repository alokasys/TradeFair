-- V75: Grade 4 reading comprehension with real passages, after the grade 3
-- pilot (V74): one skill for reading literature (CCSS RL.4) and one for
-- reading informational text (RI.4). The passages and their questions live
-- in content/passages/ela/4/, built to the item specs in
-- content/specs/ela/4/reading.md. Literature passages are public domain:
-- Greek myths, plays written for fourth graders, tales from Greece, India and
-- West Africa, Black Beauty and three poems. Informational passages are
-- original, except Helen Keller's own account of learning a word, paired with
-- an original secondhand account for RI.4.6. RL.4.7 and RI.4.7 (visual and
-- oral presentations, charts and diagrams) wait until passages can carry
-- pictures. RL.4.10 and RI.4.10 are met by the passages themselves. No
-- prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-4-reading-literature',
 'ela', '4',
 'Reading literature: myths, plays, tales and poems',
 'Read Greek myths, short plays, tales from around the world, a story told by a horse, and poems, then answer questions about details, characters, word meanings, themes, how plays and poems are built, who tells a story, and how tales from different cultures compare.',
 ARRAY['CCSS.ELA-LITERACY.RL.4.1', 'CCSS.ELA-LITERACY.RL.4.2', 'CCSS.ELA-LITERACY.RL.4.3', 'CCSS.ELA-LITERACY.RL.4.4',
       'CCSS.ELA-LITERACY.RL.4.5', 'CCSS.ELA-LITERACY.RL.4.6', 'CCSS.ELA-LITERACY.RL.4.9', 'CCSS.ELA-LITERACY.RL.4.10'],
 ARRAY[]::TEXT[], 14, 20),

('ela-4-reading-informational',
 'ela', '4',
 'Reading informational text: science, history and firsthand accounts',
 'Read articles about fossils, canyons, energy, light, earthquakes, animals and American history, plus a firsthand account, then answer questions about main ideas, how texts are organized, causes and steps, word meanings, the author''s reasons and evidence, and how two texts or accounts compare.',
 ARRAY['CCSS.ELA-LITERACY.RI.4.1', 'CCSS.ELA-LITERACY.RI.4.2', 'CCSS.ELA-LITERACY.RI.4.3', 'CCSS.ELA-LITERACY.RI.4.4',
       'CCSS.ELA-LITERACY.RI.4.5', 'CCSS.ELA-LITERACY.RI.4.6', 'CCSS.ELA-LITERACY.RI.4.8', 'CCSS.ELA-LITERACY.RI.4.9',
       'CCSS.ELA-LITERACY.RI.4.10'],
 ARRAY[]::TEXT[], 15, 20)

ON CONFLICT (id) DO NOTHING;
