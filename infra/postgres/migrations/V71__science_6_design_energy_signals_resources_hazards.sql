-- V71: Grade 6 science performance expectations that had no skill: defining
-- and evaluating design problems (NGSS MS-ETS1-1, MS-ETS1-2), testing and
-- improving designs with models (MS-ETS1-4), potential energy and energy
-- transfers (MS-PS3-2, MS-PS3-5), designing for thermal energy transfer
-- (MS-PS3-3), digital and analog signals (MS-PS4-3), why Earth's resources
-- are unevenly spread (MS-ESS3-1) and forecasting and reducing natural
-- hazards (MS-ESS3-2). Their questions are hand-written items in
-- content/items/science/6/, built to the item specs in
-- content/specs/science/6/. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-6-design-problems', 'science', '6', 'Defining and choosing designs',
 'State a design problem''s criteria and constraints precisely, including effects on people and nature, and compare competing designs with a systematic process.',
 ARRAY['NGSS.MS-ETS1-1', 'NGSS.MS-ETS1-2'], ARRAY[]::TEXT[], 9, 20),

('sci-6-design-testing', 'science', '6', 'Testing and improving designs',
 'Use models and prototypes to collect data, then test, modify and retest a design until it is the best it can be.',
 ARRAY['NGSS.MS-ETS1-4'], ARRAY[]::TEXT[], 10, 20),

('sci-6-potential-kinetic-energy', 'science', '6', 'Stored energy and energy transfer',
 'Describe how the arrangement of objects pulling or pushing at a distance stores energy, and argue that energy is transferred whenever an object speeds up or slows down.',
 ARRAY['NGSS.MS-PS3-2', 'NGSS.MS-PS3-5'], ARRAY[]::TEXT[], 11, 20),

('sci-6-thermal-design', 'science', '6', 'Designing for heat transfer',
 'Use conductors, insulators and radiation to design and test devices that speed up or slow down the flow of thermal energy.',
 ARRAY['NGSS.MS-PS3-3'], ARRAY[]::TEXT[], 12, 20),

('sci-6-digital-signals', 'science', '6', 'Digital and analog signals',
 'Compare analog and digital signals and use evidence to explain why digital signals carry and store information more reliably.',
 ARRAY['NGSS.MS-PS4-3'], ARRAY[]::TEXT[], 13, 20),

('sci-6-earth-resources', 'science', '6', 'Where Earth''s resources are',
 'Explain how past and present geologic processes left oil, coal, metal ores, groundwater and soil in some places and not others.',
 ARRAY['NGSS.MS-ESS3-1'], ARRAY[]::TEXT[], 14, 20),

('sci-6-natural-hazards', 'science', '6', 'Natural hazards',
 'Use data on earthquakes, volcanoes, storms and floods to forecast hazards where possible and to choose technologies that reduce their harm.',
 ARRAY['NGSS.MS-ESS3-2'], ARRAY[]::TEXT[], 15, 20)

ON CONFLICT (id) DO NOTHING;
