-- V10: Grades 6 and 8 had only math skills — no ELA, science, or
-- social_studies curriculum existed at all for either grade (V7/V8 only
-- widened math + the grade_level check constraints). Adds a standards-
-- aligned skill set for all three in both grades, matching the density
-- pattern used for grade 7 in V9 (8 skills/subject), sequenced so grade 6
-- sits before grade 7's existing topics and grade 8 builds on them.

-- ══════════════════════════════════════════════════════════════════
-- GRADE 6
-- ══════════════════════════════════════════════════════════════════

-- ─── Science (NGSS Middle School) ──────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-6-scientific-method',
 'science', '6',
 'Scientific method and inquiry',
 'Plan and conduct an investigation using controlled variables, and distinguish a hypothesis from a conclusion.',
 ARRAY['NGSS.MS-ETS1-3'],
 ARRAY[]::TEXT[], 1, 20),

('sci-6-matter-structure',
 'science', '6',
 'Atoms, molecules, and states of matter',
 'Develop models to describe that matter is made of particles too small to see, and relate particle arrangement to the states of matter.',
 ARRAY['NGSS.MS-PS1-1', 'NGSS.MS-PS1-4'],
 ARRAY[]::TEXT[], 2, 20),

('sci-6-energy-transfer',
 'science', '6',
 'Energy forms and transfer',
 'Describe kinetic and potential energy, and explain how thermal energy transfers between objects by conduction, convection, and radiation.',
 ARRAY['NGSS.MS-PS3-1', 'NGSS.MS-PS3-4'],
 ARRAY[]::TEXT[], 3, 20),

('sci-6-waves-properties',
 'science', '6',
 'Properties of waves',
 'Use models to describe wavelength, amplitude, and frequency, and relate wave properties to sound and light.',
 ARRAY['NGSS.MS-PS4-1', 'NGSS.MS-PS4-2'],
 ARRAY[]::TEXT[], 4, 20),

('sci-6-classification-living-things',
 'science', '6',
 'Classification of living things',
 'Use evidence to group organisms based on shared characteristics, and describe the purpose of taxonomic classification.',
 ARRAY['NGSS.MS-LS4-2'],
 ARRAY[]::TEXT[], 5, 20),

('sci-6-cell-theory-basics',
 'science', '6',
 'Introduction to cell theory',
 'Describe the basic principles of cell theory and distinguish unicellular from multicellular organisms.',
 ARRAY['NGSS.MS-LS1-1'],
 ARRAY['sci-6-classification-living-things'], 6, 20),

('sci-6-rock-cycle',
 'science', '6',
 'Rocks, minerals, and the rock cycle',
 'Describe how igneous, sedimentary, and metamorphic rocks form and transform into one another through the rock cycle.',
 ARRAY['NGSS.MS-ESS2-1'],
 ARRAY[]::TEXT[], 7, 20),

('sci-6-human-impact-environment',
 'science', '6',
 'Human impact on the environment',
 'Construct an argument supported by evidence for how increases in human population and per-capita resource use affect Earth''s systems.',
 ARRAY['NGSS.MS-ESS3-3', 'NGSS.MS-ESS3-4'],
 ARRAY[]::TEXT[], 8, 20)

ON CONFLICT (id) DO NOTHING;

-- ─── Social Studies (World History: Early Civilizations — typical 6th grade scope) ──
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-6-early-humans',
 'social_studies', '6',
 'Early humans and the Neolithic Revolution',
 'Describe how early humans migrated, developed tools, and transitioned from hunting-gathering to farming and settled life.',
 ARRAY['NCSS.II.a'],
 ARRAY[]::TEXT[], 1, 15),

('ss-6-river-valley-civilizations',
 'social_studies', '6',
 'River valley civilizations',
 'Compare how early civilizations (Mesopotamia, Egypt, the Indus Valley, and China) developed around major rivers.',
 ARRAY['NCSS.II.a', 'NCSS.III.a'],
 ARRAY['ss-6-early-humans'], 2, 15),

('ss-6-early-writing-systems',
 'social_studies', '6',
 'Early writing systems',
 'Describe how early writing systems, such as cuneiform and hieroglyphics, developed and why they mattered to early civilizations.',
 ARRAY['NCSS.II.a'],
 ARRAY['ss-6-river-valley-civilizations'], 3, 15),

('ss-6-ancient-greece',
 'social_studies', '6',
 'Ancient Greece',
 'Describe the political structure, philosophy, and culture of ancient Greece, including the origins of democracy.',
 ARRAY['NCSS.II.c', 'NCSS.VI.a'],
 ARRAY[]::TEXT[], 4, 15),

('ss-6-ancient-rome',
 'social_studies', '6',
 'Ancient Rome',
 'Describe the development of the Roman Republic and Empire, including its government, law, and engineering achievements.',
 ARRAY['NCSS.II.c', 'NCSS.VI.a'],
 ARRAY[]::TEXT[], 5, 15),

('ss-6-world-religions',
 'social_studies', '6',
 'Origins of world religions',
 'Describe the basic origins and beliefs of major world religions and their influence on early civilizations.',
 ARRAY['NCSS.I.b'],
 ARRAY[]::TEXT[], 6, 15),

('ss-6-trade-routes',
 'social_studies', '6',
 'Early trade routes',
 'Explain how trade routes such as the Silk Road and trans-Saharan routes connected distant civilizations and spread goods and ideas.',
 ARRAY['NCSS.III.g', 'NCSS.VII.b'],
 ARRAY['ss-6-river-valley-civilizations'], 7, 15),

('ss-6-geography-tools',
 'social_studies', '6',
 'Geography tools and skills',
 'Use latitude, longitude, and map projections to locate places and interpret geographic data.',
 ARRAY['NCSS.III.a'],
 ARRAY[]::TEXT[], 8, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA (CCSS Grade 6) ─────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-6-theme-central-idea',
 'ela', '6',
 'Theme and central idea',
 'Determine a theme or central idea of a text and how it is conveyed through particular details.',
 ARRAY['CCSS.ELA-LITERACY.RL.6.2'],
 ARRAY[]::TEXT[], 1, 15),

('ela-6-plot-structure',
 'ela', '6',
 'Plot structure',
 'Describe how a story''s plot unfolds through exposition, rising action, climax, falling action, and resolution.',
 ARRAY['CCSS.ELA-LITERACY.RL.6.3'],
 ARRAY['ela-6-theme-central-idea'], 2, 15),

('ela-6-point-of-view',
 'ela', '6',
 'Point of view',
 'Explain how an author develops the point of view of the narrator or speaker in a text.',
 ARRAY['CCSS.ELA-LITERACY.RL.6.6'],
 ARRAY[]::TEXT[], 3, 15),

('ela-6-figurative-language',
 'ela', '6',
 'Figurative language',
 'Determine the meaning of words and phrases as used in a text, including figurative language such as metaphor and personification.',
 ARRAY['CCSS.ELA-LITERACY.RL.6.4'],
 ARRAY[]::TEXT[], 4, 15),

('ela-6-summarizing',
 'ela', '6',
 'Objective summarizing',
 'Provide an objective summary of a text, distinct from personal opinions or judgments.',
 ARRAY['CCSS.ELA-LITERACY.RL.6.2', 'CCSS.ELA-LITERACY.RI.6.2'],
 ARRAY['ela-6-theme-central-idea'], 5, 15),

('ela-6-argument-writing',
 'ela', '6',
 'Argument writing: claims and reasons',
 'Write arguments to support claims with clear reasons and relevant evidence.',
 ARRAY['CCSS.ELA-LITERACY.W.6.1'],
 ARRAY[]::TEXT[], 6, 15),

('ela-6-word-relationships',
 'ela', '6',
 'Word relationships and nuance',
 'Use the relationship between words, including synonyms, antonyms, and shades of meaning, to better understand each word.',
 ARRAY['CCSS.ELA-LITERACY.L.6.5'],
 ARRAY[]::TEXT[], 7, 15),

('ela-6-citing-evidence',
 'ela', '6',
 'Citing textual evidence',
 'Cite textual evidence to support analysis of what a text says explicitly as well as inferences drawn from it.',
 ARRAY['CCSS.ELA-LITERACY.RI.6.1'],
 ARRAY[]::TEXT[], 8, 15)

ON CONFLICT (id) DO NOTHING;

-- ══════════════════════════════════════════════════════════════════
-- GRADE 8
-- ══════════════════════════════════════════════════════════════════

-- ─── Science (NGSS Middle School) ──────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-8-newtons-laws',
 'science', '8',
 'Newton''s laws of motion',
 'Apply Newton''s three laws of motion to predict the effect of forces on the motion of objects.',
 ARRAY['NGSS.MS-PS2-1', 'NGSS.MS-PS2-2'],
 ARRAY[]::TEXT[], 1, 20),

('sci-8-chemical-reactions',
 'science', '8',
 'Chemical reactions',
 'Describe evidence of chemical reactions and the idea that atoms are rearranged, not created or destroyed, during a reaction.',
 ARRAY['NGSS.MS-PS1-2', 'NGSS.MS-PS1-5'],
 ARRAY[]::TEXT[], 2, 20),

('sci-8-genetics-dna',
 'science', '8',
 'DNA and heredity',
 'Describe the structure of DNA and how genetic information is passed from parents to offspring.',
 ARRAY['NGSS.MS-LS3-1'],
 ARRAY[]::TEXT[], 3, 20),

('sci-8-evolution-natural-selection',
 'science', '8',
 'Evolution and natural selection',
 'Explain how natural selection leads to adaptations in populations, using evidence such as the fossil record.',
 ARRAY['NGSS.MS-LS4-2', 'NGSS.MS-LS4-4'],
 ARRAY['sci-8-genetics-dna'], 4, 20),

('sci-8-earth-history',
 'science', '8',
 'Earth''s geologic history',
 'Use rock strata and the fossil record as evidence to construct a scientific explanation for Earth''s 4.6-billion-year history.',
 ARRAY['NGSS.MS-ESS1-4'],
 ARRAY[]::TEXT[], 5, 20),

('sci-8-space-systems',
 'science', '8',
 'Stars, galaxies, and the universe',
 'Describe the scale of stars, galaxies, and the universe, and explain patterns in the apparent motion of celestial objects.',
 ARRAY['NGSS.MS-ESS1-1', 'NGSS.MS-ESS1-2'],
 ARRAY[]::TEXT[], 6, 20),

('sci-8-electricity-magnetism',
 'science', '8',
 'Electricity and magnetism',
 'Construct and interpret diagrams of simple electric circuits, and describe the relationship between electricity and magnetism.',
 ARRAY['NGSS.MS-PS2-3', 'NGSS.MS-PS2-5'],
 ARRAY[]::TEXT[], 7, 20),

('sci-8-human-impact-climate',
 'science', '8',
 'Human impact and climate change',
 'Analyze and interpret data on the factors that have caused the rise in global temperatures and the effects of climate change.',
 ARRAY['NGSS.MS-ESS3-5'],
 ARRAY[]::TEXT[], 8, 20)

ON CONFLICT (id) DO NOTHING;

-- ─── Social Studies (U.S. History: Colonial Era to Reconstruction — typical 8th grade scope) ──
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-8-colonial-america',
 'social_studies', '8',
 'Colonial America',
 'Describe the economic, social, and political development of the thirteen colonies, including regional differences.',
 ARRAY['NCSS.II.d'],
 ARRAY[]::TEXT[], 1, 15),

('ss-8-road-to-revolution',
 'social_studies', '8',
 'The road to revolution',
 'Analyze the causes of the American Revolution, including taxation policies and colonial responses such as the Stamp Act and Boston Tea Party.',
 ARRAY['NCSS.VI.b'],
 ARRAY['ss-8-colonial-america'], 2, 15),

('ss-8-constitutional-convention',
 'social_studies', '8',
 'The Constitutional Convention',
 'Describe the debates at the Constitutional Convention, including the Federalist and Anti-Federalist positions on ratification.',
 ARRAY['NCSS.VI.c'],
 ARRAY['ss-8-road-to-revolution'], 3, 15),

('ss-8-civics-branches-government',
 'social_studies', '8',
 'Civics: branches of government',
 'Explain the powers and responsibilities of the three branches of the federal government and the system of checks and balances.',
 ARRAY['NCSS.VI.a', 'NCSS.VI.c'],
 ARRAY['ss-8-constitutional-convention'], 4, 15),

('ss-8-westward-expansion',
 'social_studies', '8',
 'Westward expansion',
 'Describe the causes and consequences of U.S. westward expansion, including the Louisiana Purchase and Manifest Destiny.',
 ARRAY['NCSS.III.c'],
 ARRAY[]::TEXT[], 5, 15),

('ss-8-slavery-abolition',
 'social_studies', '8',
 'Slavery and the abolition movement',
 'Describe the institution of slavery in the United States and the growth of the abolition movement in the decades before the Civil War.',
 ARRAY['NCSS.II.d'],
 ARRAY[]::TEXT[], 6, 15),

('ss-8-civil-war-reconstruction',
 'social_studies', '8',
 'The Civil War and Reconstruction',
 'Analyze the causes and consequences of the Civil War and evaluate the successes and failures of Reconstruction.',
 ARRAY['NCSS.II.d'],
 ARRAY['ss-8-slavery-abolition'], 7, 15),

('ss-8-industrialization',
 'social_studies', '8',
 'Industrialization in America',
 'Describe how industrialization transformed the American economy, workforce, and daily life in the 19th century.',
 ARRAY['NCSS.VII.c'],
 ARRAY[]::TEXT[], 8, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA (CCSS Grade 8) ─────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-8-theme-development',
 'ela', '8',
 'Theme development over a text',
 'Analyze how a theme or central idea develops over the course of a text, including how it emerges and is refined by details.',
 ARRAY['CCSS.ELA-LITERACY.RL.8.2'],
 ARRAY[]::TEXT[], 1, 15),

('ela-8-character-analysis',
 'ela', '8',
 'Character analysis',
 'Analyze how particular lines of dialogue or incidents reveal aspects of a character or provoke a decision.',
 ARRAY['CCSS.ELA-LITERACY.RL.8.3'],
 ARRAY['ela-8-theme-development'], 2, 15),

('ela-8-author-craft',
 'ela', '8',
 'Author''s craft and structure',
 'Compare and contrast the structure of two or more texts and analyze how differing structures contribute to meaning and style.',
 ARRAY['CCSS.ELA-LITERACY.RL.8.5', 'CCSS.ELA-LITERACY.RI.8.5'],
 ARRAY[]::TEXT[], 3, 15),

('ela-8-argument-evaluation',
 'ela', '8',
 'Evaluating arguments',
 'Delineate and evaluate the argument and specific claims in a text, assessing whether the reasoning is sound and evidence is relevant and sufficient.',
 ARRAY['CCSS.ELA-LITERACY.RI.8.8'],
 ARRAY[]::TEXT[], 4, 15),

('ela-8-comparing-genres',
 'ela', '8',
 'Comparing genres and mediums',
 'Analyze the extent to which a filmed or live production of a story or drama stays faithful to or departs from the text or script.',
 ARRAY['CCSS.ELA-LITERACY.RL.8.7'],
 ARRAY[]::TEXT[], 5, 15),

('ela-8-figurative-language-adv',
 'ela', '8',
 'Advanced figurative language',
 'Interpret figures of speech such as verbal irony and analogy in context, and analyze their effect on meaning and tone.',
 ARRAY['CCSS.ELA-LITERACY.L.8.5'],
 ARRAY[]::TEXT[], 6, 15),

('ela-8-vocabulary-nuance',
 'ela', '8',
 'Vocabulary nuance and connotation',
 'Distinguish among the connotations of words with similar denotations to understand their precise meaning.',
 ARRAY['CCSS.ELA-LITERACY.L.8.5'],
 ARRAY[]::TEXT[], 7, 15),

('ela-8-research-synthesis',
 'ela', '8',
 'Research and synthesizing sources',
 'Gather relevant information from multiple sources and synthesize it, avoiding plagiarism and following a standard format for citation.',
 ARRAY['CCSS.ELA-LITERACY.W.8.8'],
 ARRAY[]::TEXT[], 8, 15)

ON CONFLICT (id) DO NOTHING;
