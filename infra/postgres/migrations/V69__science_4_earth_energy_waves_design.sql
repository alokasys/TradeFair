-- V69: Grade 4 science for the NGSS expectations that had no skill
-- (4-ESS2-1, 4-ESS3-1, 4-ESS3-2, 4-PS3-3, 4-PS4-1, 4-PS4-2, 4-PS4-3) and the
-- 3-5 engineering band (3-5-ETS1-1 to 3-5-ETS1-3): weathering and erosion,
-- energy resources, reducing harm from natural hazards, collisions, waves,
-- light and seeing, sending information with patterns, and engineering
-- design. Their questions are hand-written items in
-- content/items/science/4/, built to the item specs in
-- content/specs/science/4/. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-4-weathering-erosion',
 'science', '4',
 'Weathering and erosion',
 'Tell weathering from erosion, and use observations and measurements as evidence of rock broken and moved by water, ice, wind and plants.',
 ARRAY['NGSS.4-ESS2-1'],
 ARRAY[]::TEXT[], 6, 15),

('sci-4-energy-resources',
 'science', '4',
 'Energy resources and the environment',
 'Sort energy resources into renewable and nonrenewable, and describe how using coal, oil, wind, sun and water affects the environment.',
 ARRAY['NGSS.4-ESS3-1'],
 ARRAY[]::TEXT[], 7, 15),

('sci-4-hazard-solutions',
 'science', '4',
 'Reducing harm from earthquakes, floods, tsunamis and volcanoes',
 'Compare solutions like flexible buildings, levees, warning systems and evacuation routes that reduce the harm natural hazards do to people.',
 ARRAY['NGSS.4-ESS3-2'],
 ARRAY[]::TEXT[], 8, 15),

('sci-4-collisions',
 'science', '4',
 'Energy in collisions',
 'Ask questions and predict how energy moves and changes into sound and heat when moving objects collide.',
 ARRAY['NGSS.4-PS3-3'],
 ARRAY[]::TEXT[], 9, 15),

('sci-4-waves',
 'science', '4',
 'Waves: amplitude and wavelength',
 'Use wave models to describe crests, troughs, amplitude and wavelength, and how waves carry energy that can move objects.',
 ARRAY['NGSS.4-PS4-1'],
 ARRAY[]::TEXT[], 10, 15),

('sci-4-seeing-light',
 'science', '4',
 'Light and how we see',
 'Model how light from a source reflects off objects and enters the eye, so we can see them.',
 ARRAY['NGSS.4-PS4-2'],
 ARRAY[]::TEXT[], 11, 15),

('sci-4-coded-information',
 'science', '4',
 'Sending information with patterns',
 'Send and decode messages with patterns like Morse code, drum beats and grids of 1s and 0s, and compare which solutions work best.',
 ARRAY['NGSS.4-PS4-3'],
 ARRAY[]::TEXT[], 12, 15),

('sci-4-engineering-design',
 'science', '4',
 'Engineering design: criteria, constraints and fair tests',
 'Define a design problem with criteria and constraints, compare solutions against them, and plan fair tests that find failure points.',
 ARRAY['NGSS.3-5-ETS1-1', 'NGSS.3-5-ETS1-2', 'NGSS.3-5-ETS1-3'],
 ARRAY[]::TEXT[], 13, 15)
ON CONFLICT (id) DO NOTHING;
