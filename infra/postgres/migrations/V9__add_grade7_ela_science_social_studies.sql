-- V9: Grade 7 had only math skills — no ELA, science, or social_studies
-- curriculum existed at all for middle school outside math (V7/V8 only
-- widened math + the grade_level check constraints, not any other
-- subject's skill catalog). Adds a standards-aligned skill set for all
-- three, matching the K-5 density pattern (6-8 skills/subject) and
-- math-7's existing 8.

-- ─── Science (NGSS Middle School) ──────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-7-cell-structure',
 'science', '7',
 'Cell structure and function',
 'Conduct an investigation to provide evidence that living things are made of cells; describe the function of major cell structures.',
 ARRAY['NGSS.MS-LS1-1', 'NGSS.MS-LS1-2'],
 ARRAY[]::TEXT[], 1, 20),

('sci-7-body-systems',
 'science', '7',
 'Human body systems',
 'Use argument supported by evidence for how body systems interact to sense the environment and maintain homeostasis.',
 ARRAY['NGSS.MS-LS1-3', 'NGSS.MS-LS1-8'],
 ARRAY['sci-7-cell-structure'], 2, 20),

('sci-7-genetics-heredity',
 'science', '7',
 'Genetics and heredity',
 'Develop and use a model to describe why structural changes to genes (mutations) may affect proteins and may result in beneficial, harmful, or neutral effects; use evidence to explain patterns of inheritance.',
 ARRAY['NGSS.MS-LS3-1', 'NGSS.MS-LS3-2'],
 ARRAY['sci-7-cell-structure'], 3, 20),

('sci-7-ecosystems-energy',
 'science', '7',
 'Ecosystem energy and matter',
 'Develop a model to describe the cycling of matter and flow of energy among living and nonliving parts of an ecosystem.',
 ARRAY['NGSS.MS-LS2-1', 'NGSS.MS-LS2-3'],
 ARRAY[]::TEXT[], 4, 20),

('sci-7-plate-tectonics',
 'science', '7',
 'Plate tectonics',
 'Analyze and interpret data on the distribution of fossils and rocks, continental shapes, and seafloor structures to provide evidence of past plate motions.',
 ARRAY['NGSS.MS-ESS2-1', 'NGSS.MS-ESS2-3'],
 ARRAY[]::TEXT[], 5, 20),

('sci-7-weather-climate',
 'science', '7',
 'Weather and climate systems',
 'Collect data to provide evidence for how the motions and complex interactions of air masses result in changes in weather conditions; describe the role of water in the atmosphere on weather patterns.',
 ARRAY['NGSS.MS-ESS2-5', 'NGSS.MS-ESS2-6'],
 ARRAY['sci-7-plate-tectonics'], 6, 20),

('sci-7-chemical-physical-changes',
 'science', '7',
 'Chemical and physical changes',
 'Analyze and interpret data on the properties of substances before and after they interact to determine if a chemical reaction has occurred.',
 ARRAY['NGSS.MS-PS1-2', 'NGSS.MS-PS1-4'],
 ARRAY[]::TEXT[], 7, 20),

('sci-7-periodic-table-basics',
 'science', '7',
 'Matter and the periodic table',
 'Develop models to describe the atomic composition of simple molecules and extended structures; use the periodic table as a model to predict relative properties of elements.',
 ARRAY['NGSS.MS-PS1-1'],
 ARRAY['sci-7-chemical-physical-changes'], 8, 20)

ON CONFLICT (id) DO NOTHING;

-- ─── Social Studies (World Geography & Cultures — typical 7th grade scope) ──
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-7-world-geography-regions',
 'social_studies', '7',
 'World geographic regions',
 'Identify and describe major world regions by their physical geography, location, and defining characteristics.',
 ARRAY['NCSS.III.a', 'NCSS.III.b'],
 ARRAY[]::TEXT[], 1, 15),

('ss-7-climate-vegetation',
 'social_studies', '7',
 'Climate and vegetation patterns',
 'Explain how climate zones and vegetation patterns influence where and how people live in different world regions.',
 ARRAY['NCSS.III.d'],
 ARRAY['ss-7-world-geography-regions'], 2, 15),

('ss-7-cultural-diffusion',
 'social_studies', '7',
 'Cultural diffusion and exchange',
 'Describe how trade, migration, and communication spread ideas, goods, and customs between cultures.',
 ARRAY['NCSS.I.a', 'NCSS.III.g'],
 ARRAY['ss-7-world-geography-regions'], 3, 15),

('ss-7-ancient-civilizations',
 'social_studies', '7',
 'Ancient and classical civilizations',
 'Compare the political, social, and economic structures of major ancient and classical world civilizations.',
 ARRAY['NCSS.II.a', 'NCSS.II.c'],
 ARRAY[]::TEXT[], 4, 15),

('ss-7-government-systems',
 'social_studies', '7',
 'Comparative government systems',
 'Compare types of government (democracy, monarchy, dictatorship, theocracy) and how each distributes political power.',
 ARRAY['NCSS.VI.a', 'NCSS.VI.c'],
 ARRAY[]::TEXT[], 5, 15),

('ss-7-human-rights',
 'social_studies', '7',
 'Human rights and global citizenship',
 'Explain basic human rights principles and identify examples of their protection or violation in historical and current contexts.',
 ARRAY['NCSS.X.a', 'NCSS.X.c'],
 ARRAY['ss-7-government-systems'], 6, 15),

('ss-7-global-economics',
 'social_studies', '7',
 'Global economic interdependence',
 'Explain how international trade, resources, and specialization create economic interdependence among world regions.',
 ARRAY['NCSS.VII.b', 'NCSS.VII.d'],
 ARRAY['ss-7-cultural-diffusion'], 7, 15),

('ss-7-current-events-media-literacy',
 'social_studies', '7',
 'Current events and media literacy',
 'Analyze news sources for perspective and reliability, and connect current global events to geographic and historical context.',
 ARRAY['NCSS.X.d'],
 ARRAY['ss-7-human-rights'], 8, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA (CCSS Grade 7) ─────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-7-theme-analysis',
 'ela', '7',
 'Theme analysis',
 'Determine a theme or central idea of a text and analyze its development over the course of the text.',
 ARRAY['CCSS.ELA-LITERACY.RL.7.2'],
 ARRAY[]::TEXT[], 1, 15),

('ela-7-character-development',
 'ela', '7',
 'Character development and interaction',
 'Analyze how particular elements of a story or drama interact, including how setting shapes character and plot.',
 ARRAY['CCSS.ELA-LITERACY.RL.7.3'],
 ARRAY['ela-7-theme-analysis'], 2, 15),

('ela-7-figurative-language',
 'ela', '7',
 'Figurative language and word choice',
 'Determine the meaning of words and phrases as used in a text, including figurative and connotative meanings; analyze the impact of specific word choices on meaning and tone.',
 ARRAY['CCSS.ELA-LITERACY.RL.7.4', 'CCSS.ELA-LITERACY.L.7.5'],
 ARRAY[]::TEXT[], 3, 15),

('ela-7-text-structure-analysis',
 'ela', '7',
 'Informational text structure',
 'Analyze how two or more authors writing about the same topic shape their presentations of key information by emphasis and interpretation of facts.',
 ARRAY['CCSS.ELA-LITERACY.RI.7.5', 'CCSS.ELA-LITERACY.RI.7.9'],
 ARRAY[]::TEXT[], 4, 15),

('ela-7-citing-evidence',
 'ela', '7',
 'Citing textual evidence',
 'Cite several pieces of textual evidence to support analysis of what a text says explicitly as well as inferences drawn from it.',
 ARRAY['CCSS.ELA-LITERACY.RI.7.1'],
 ARRAY['ela-7-text-structure-analysis'], 5, 15),

('ela-7-argument-claims-evidence',
 'ela', '7',
 'Argument: claims and evidence',
 'Evaluate the argument and specific claims in a text, assessing whether the reasoning is sound and the evidence is relevant and sufficient.',
 ARRAY['CCSS.ELA-LITERACY.RI.7.8', 'CCSS.ELA-LITERACY.W.7.1'],
 ARRAY['ela-7-citing-evidence'], 6, 15),

('ela-7-narrative-writing-elements',
 'ela', '7',
 'Narrative writing elements',
 'Identify and analyze narrative technique, including dialogue, pacing, and description, to develop experiences and events.',
 ARRAY['CCSS.ELA-LITERACY.W.7.3'],
 ARRAY['ela-7-character-development'], 7, 15),

('ela-7-vocabulary-context-clues',
 'ela', '7',
 'Vocabulary from context',
 'Use context as a clue to the meaning of a word or phrase; verify the meaning using a dictionary or by checking the inferred meaning in context.',
 ARRAY['CCSS.ELA-LITERACY.L.7.4'],
 ARRAY[]::TEXT[], 8, 15)

ON CONFLICT (id) DO NOTHING;
