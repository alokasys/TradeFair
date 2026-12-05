-- V67: Grade 2 science for the NGSS expectations that had no skill
-- (2-ESS1-1, 2-ESS2-1, 2-ESS2-3, 2-LS2-2, 2-PS1-2, 2-PS1-3) and the K-2
-- engineering band (K-2-ETS1-1 to K-2-ETS1-3): fast and slow Earth changes,
-- slowing wind and water, water on Earth, seeds and pollen, materials for a
-- job, building new objects from pieces, and engineering design. Their
-- questions are hand-written items in content/items/science/2/, built to the
-- item specs in content/specs/science/2/. No prerequisites, so nobody is
-- locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-2-fast-slow-changes',
 'science', '2',
 'Fast and slow changes to Earth',
 'Tell Earth changes that happen fast, like earthquakes, floods and landslides, from slow ones, like canyons forming and mountains wearing down.',
 ARRAY['NGSS.2-ESS1-1'],
 ARRAY[]::TEXT[], 6, 15),

('sci-2-wind-water-solutions',
 'science', '2',
 'Stopping wind and water from changing land',
 'Compare ways to slow wind and water from wearing away land, like windbreaks, sea walls, levees, sand fences and plants, using test results.',
 ARRAY['NGSS.2-ESS2-1'],
 ARRAY[]::TEXT[], 7, 15),

('sci-2-water-on-earth',
 'science', '2',
 'Where water is on Earth',
 'Find where Earth''s water is, in oceans, lakes, rivers, glaciers and underground, and tell where it is solid or liquid.',
 ARRAY['NGSS.2-ESS2-3'],
 ARRAY[]::TEXT[], 8, 15),

('sci-2-seeds-and-pollen',
 'science', '2',
 'Animals that spread seeds and pollen',
 'Explain how bees, birds, squirrels and other animals carry pollen and seeds, and use simple models that copy them.',
 ARRAY['NGSS.2-LS2-2'],
 ARRAY[]::TEXT[], 9, 15),

('sci-2-materials-for-jobs',
 'science', '2',
 'Choosing the best material',
 'Use test results to pick materials that are waterproof, absorbent, strong, flexible or clear enough for a job.',
 ARRAY['NGSS.2-PS1-2'],
 ARRAY[]::TEXT[], 10, 15),

('sci-2-pieces-new-objects',
 'science', '2',
 'Taking apart and building new',
 'Show that an object made of pieces can be taken apart and built into something new from the same pieces.',
 ARRAY['NGSS.2-PS1-3'],
 ARRAY[]::TEXT[], 11, 15),

('sci-2-engineering-design',
 'science', '2',
 'Solving problems like an engineer',
 'Define a problem, explain how an object''s shape helps it work, and compare test results from two designs.',
 ARRAY['NGSS.K-2-ETS1-1', 'NGSS.K-2-ETS1-2', 'NGSS.K-2-ETS1-3'],
 ARRAY[]::TEXT[], 12, 15)
ON CONFLICT (id) DO NOTHING;
