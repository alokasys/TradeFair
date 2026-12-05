-- V70: Grade 5 science performance expectations that had no skill: Earth's
-- systems interacting and where Earth's water is (NGSS 5-ESS2-1, 5-ESS2-2),
-- protecting Earth's resources (5-ESS3-1), gravity pulling down (5-PS2-1) and
-- the energy in food coming from the Sun (5-PS3-1). Their questions are
-- hand-written items in content/items/science/5/, built to the item specs in
-- content/specs/science/5/. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-5-earth-systems', 'science', '5', 'Earth''s systems and water',
 'Describe how the geosphere, biosphere, hydrosphere and atmosphere interact, and how Earth''s water is split among oceans, ice, groundwater, lakes and rivers.',
 ARRAY['NGSS.5-ESS2-1', 'NGSS.5-ESS2-2'], ARRAY[]::TEXT[], 6, 20),

('sci-5-protecting-earth', 'science', '5', 'Protecting Earth''s resources',
 'Describe how farming, industry and everyday life affect land, water, air, living things and space, and how communities use science to protect them.',
 ARRAY['NGSS.5-ESS3-1'], ARRAY[]::TEXT[], 7, 20),

('sci-5-gravity-down', 'science', '5', 'Gravity pulls down',
 'Use evidence to argue that Earth''s gravity pulls objects down, toward Earth''s center, wherever they are on Earth.',
 ARRAY['NGSS.5-PS2-1'], ARRAY[]::TEXT[], 8, 20),

('sci-5-energy-from-food', 'science', '5', 'Energy in food comes from the Sun',
 'Trace the energy animals use to move, grow, heal and keep warm back through their food to sunlight captured by plants.',
 ARRAY['NGSS.5-PS3-1'], ARRAY[]::TEXT[], 9, 20)

ON CONFLICT (id) DO NOTHING;
