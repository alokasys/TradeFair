-- V68: Grade 3 science for the NGSS expectations that had no skill
-- (3-ESS2-2, 3-LS1-1, 3-LS4-1, 3-LS4-2, 3-PS2-3 and 3-PS2-4): climates of the
-- world, life cycle patterns, fossils, variation and survival, and magnets
-- and static electricity. Their questions are hand-written items in
-- content/items/science/3/, built to the item specs in
-- content/specs/science/3/. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-3-world-climates',
 'science', '3',
 'Climates around the world',
 'Tell weather from climate, describe tropical, desert, polar and temperate climates, and read temperature and rain data for a region.',
 ARRAY['NGSS.3-ESS2-2'],
 ARRAY[]::TEXT[], 6, 15),

('sci-3-life-cycle-patterns',
 'science', '3',
 'Life cycles: different but alike',
 'Compare the life cycles of plants and animals, from beans to butterflies to people, and find the birth, growth, reproduction and death they all share.',
 ARRAY['NGSS.3-LS1-1'],
 ARRAY[]::TEXT[], 7, 15),

('sci-3-fossils',
 'science', '3',
 'Fossils and life long ago',
 'Use fossils and rock layers as evidence of the plants, animals and environments of long ago.',
 ARRAY['NGSS.3-LS4-1'],
 ARRAY[]::TEXT[], 8, 15),

('sci-3-variation-survival',
 'science', '3',
 'Differences that help living things survive',
 'Explain how differences among animals and plants of one kind, like color, speed or root length, help some survive, find mates and have young.',
 ARRAY['NGSS.3-LS4-2'],
 ARRAY[]::TEXT[], 9, 15),

('sci-3-magnets-static',
 'science', '3',
 'Magnets and static electricity',
 'Explore pushes and pulls without touching from magnets and static electricity, and use magnets to solve design problems.',
 ARRAY['NGSS.3-PS2-3', 'NGSS.3-PS2-4'],
 ARRAY[]::TEXT[], 10, 15)
ON CONFLICT (id) DO NOTHING;
