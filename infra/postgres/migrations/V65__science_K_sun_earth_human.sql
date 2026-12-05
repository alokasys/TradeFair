-- V65: Kindergarten science for the NGSS expectations that had no skill
-- (K-PS3-1, K-PS3-2, K-ESS2-2, K-ESS3-1, K-ESS3-2 and K-ESS3-3): sunlight
-- and shade, living things changing their surroundings, needs and homes,
-- weather forecasts, and caring for land, water, air and living things.
-- Their questions are hand-written items in content/items/science/K/, built
-- to the item specs in content/specs/science/K/. No prerequisites, so nobody
-- is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-K-sunlight-warming',
 'science', 'K',
 'Sunlight, warmth and shade',
 'See how sunlight warms sand, rocks and water, and choose and test things that make shade to keep a spot cooler.',
 ARRAY['NGSS.K-PS3-1', 'NGSS.K-PS3-2'],
 ARRAY[]::TEXT[], 6, 10),

('sci-K-changing-places',
 'science', 'K',
 'How living things change their places',
 'Tell how animals, plants and people change the places they live, like dams, nests, roots and gardens, to get what they need.',
 ARRAY['NGSS.K-ESS2-2'],
 ARRAY[]::TEXT[], 7, 10),

('sci-K-needs-and-homes',
 'science', 'K',
 'What living things need and where they live',
 'Match plants and animals to places that give them food, water, air and shelter, and use a model of a park or farm.',
 ARRAY['NGSS.K-ESS3-1'],
 ARRAY[]::TEXT[], 8, 10),

('sci-K-weather-forecasts',
 'science', 'K',
 'Weather forecasts and staying safe',
 'Know what a weather forecast is for, and how people get ready for storms, floods, snow and heat.',
 ARRAY['NGSS.K-ESS3-2'],
 ARRAY[]::TEXT[], 9, 10),

('sci-K-caring-for-earth',
 'science', 'K',
 'Caring for land, water, air and animals',
 'Choose ways to make less trash, save water and energy, keep the air clean and protect plants and animals.',
 ARRAY['NGSS.K-ESS3-3'],
 ARRAY[]::TEXT[], 10, 10)
ON CONFLICT (id) DO NOTHING;

-- No kindergarten expectation covers the five senses, and NGSS has no
-- K-PS4-1, so the skill carries no standard rather than a made-up one.
UPDATE skills SET ccss_standards = ARRAY[]::TEXT[] WHERE id = 'sci-K-five-senses';
