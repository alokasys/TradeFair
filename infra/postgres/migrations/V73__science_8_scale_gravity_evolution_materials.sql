-- V73: Grade 8 science performance expectations that had no skill: scale
-- properties of solar system objects (NGSS MS-ESS1-3), gravity depending on
-- mass (MS-PS2-4), patterns in the fossil record and in embryos (MS-LS4-1,
-- MS-LS4-3), technologies that shape inherited traits (MS-LS4-5), natural
-- selection with numbers (MS-LS4-6), synthetic materials (MS-PS1-3) and
-- designing devices that release or absorb thermal energy (MS-PS1-6). Their
-- questions are hand-written items in content/items/science/8/, built to the
-- item specs in content/specs/science/8/. No prerequisites, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-8-solar-system-scale', 'science', '8', 'Scale of the solar system',
 'Analyze data on the sizes, distances, orbits, layers and surface features of planets, moons and other objects to compare them and find patterns.',
 ARRAY['NGSS.MS-ESS1-3'], ARRAY[]::TEXT[], 9, 20),

('sci-8-gravity-mass', 'science', '8', 'Gravity and mass',
 'Use evidence to argue that gravity always attracts and that its strength depends on the masses of the objects and the distance between them.',
 ARRAY['NGSS.MS-PS2-4'], ARRAY[]::TEXT[], 10, 20),

('sci-8-fossil-embryo-patterns', 'science', '8', 'Patterns in fossils and embryos',
 'Find patterns of change, extinction and increasing complexity in the fossil record, and compare embryos to reveal relationships hidden in adults.',
 ARRAY['NGSS.MS-LS4-1', 'NGSS.MS-LS4-3'], ARRAY[]::TEXT[], 11, 20),

('sci-8-shaping-inheritance', 'science', '8', 'Technology and inherited traits',
 'Describe how selective breeding, genetic engineering, cloning and gene editing change inherited traits, and weigh their effects on society.',
 ARRAY['NGSS.MS-LS4-5'], ARRAY[]::TEXT[], 12, 20),

('sci-8-selection-math', 'science', '8', 'Natural selection by the numbers',
 'Use percents, ratios and probabilities to explain how natural selection makes traits more or less common in a population over time.',
 ARRAY['NGSS.MS-LS4-6'], ARRAY[]::TEXT[], 13, 20),

('sci-8-synthetic-materials', 'science', '8', 'Synthetic materials',
 'Describe how synthetic materials are made from natural resources by chemical processes, and how they affect society.',
 ARRAY['NGSS.MS-PS1-3'], ARRAY[]::TEXT[], 14, 20),

('sci-8-thermal-chemistry-design', 'science', '8', 'Designing hot and cold packs',
 'Design, test and improve a device that releases or absorbs thermal energy through a chemical process, using amount, time and temperature data.',
 ARRAY['NGSS.MS-PS1-6'], ARRAY[]::TEXT[], 15, 20)

ON CONFLICT (id) DO NOTHING;
