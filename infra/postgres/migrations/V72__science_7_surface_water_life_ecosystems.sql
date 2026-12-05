-- V72: Grade 7 science performance expectations that had no skill: how
-- geologic processes change Earth's surface at different scales (NGSS
-- MS-ESS2-2), the water cycle (MS-ESS2-4), photosynthesis and how food is
-- rearranged in organisms (MS-LS1-6, MS-LS1-7), reproduction and growth
-- (MS-LS1-4, MS-LS1-5), interactions among organisms (MS-LS2-2) and
-- ecosystem change and biodiversity solutions (MS-LS2-4, MS-LS2-5). Their
-- questions are hand-written items in content/items/science/7/, built to the
-- item specs in content/specs/science/7/. No prerequisites, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-7-earth-surface-processes', 'science', '7', 'Shaping Earth''s surface',
 'Explain how weathering, erosion, deposition, plate motion and eruptions change Earth''s surface over seconds to millions of years and from meters to continents.',
 ARRAY['NGSS.MS-ESS2-2'], ARRAY[]::TEXT[], 9, 20),

('sci-7-water-cycle', 'science', '7', 'The water cycle',
 'Model how water moves and changes state through the oceans, air, land, ice and living things, driven by the Sun''s energy and gravity.',
 ARRAY['NGSS.MS-ESS2-4'], ARRAY[]::TEXT[], 10, 20),

('sci-7-photosynthesis-respiration', 'science', '7', 'Photosynthesis and using food',
 'Explain how photosynthesis brings matter and energy into living things, and how food is broken down and rebuilt for growth and energy.',
 ARRAY['NGSS.MS-LS1-6', 'NGSS.MS-LS1-7'], ARRAY[]::TEXT[], 11, 20),

('sci-7-reproduction-growth', 'science', '7', 'Reproduction and growth',
 'Explain how animal behaviors and plant structures help organisms reproduce, and how genes and the environment affect growth.',
 ARRAY['NGSS.MS-LS1-4', 'NGSS.MS-LS1-5'], ARRAY[]::TEXT[], 12, 20),

('sci-7-ecosystem-interactions', 'science', '7', 'Interactions in ecosystems',
 'Predict patterns of competition, predation and mutualism that repeat across different ecosystems.',
 ARRAY['NGSS.MS-LS2-2'], ARRAY[]::TEXT[], 13, 20),

('sci-7-ecosystem-change', 'science', '7', 'Ecosystem change and biodiversity',
 'Use evidence to argue how physical and living changes affect populations, and evaluate solutions that protect biodiversity and ecosystem services.',
 ARRAY['NGSS.MS-LS2-4', 'NGSS.MS-LS2-5'], ARRAY[]::TEXT[], 14, 20)

ON CONFLICT (id) DO NOTHING;
