-- V66: Grade 1 science for the NGSS expectations that had no skill (1-LS1-2,
-- 1-LS3-1, 1-PS4-3 and 1-PS4-4): how parents help their young survive, how
-- young plants and animals are like their parents, light and materials, and
-- sending messages with light and sound. Their questions are hand-written
-- items in content/items/science/1/, built to the item specs in
-- content/specs/science/1/. No prerequisites, so nobody is locked out.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-1-parents-and-young',
 'science', '1',
 'How parents help their young',
 'Tell how animal parents feed, protect and teach their young, and how young animals signal what they need.',
 ARRAY['NGSS.1-LS1-2'],
 ARRAY[]::TEXT[], 6, 15),

('sci-1-like-their-parents',
 'science', '1',
 'Young plants and animals and their parents',
 'Find ways young plants and animals are like their parents, and ways they are a little different.',
 ARRAY['NGSS.1-LS3-1'],
 ARRAY[]::TEXT[], 7, 15),

('sci-1-light-and-materials',
 'science', '1',
 'Light and materials',
 'Test what happens when light shines on glass, wax paper, cardboard and mirrors: it goes through, partly through, is blocked or bounces.',
 ARRAY['NGSS.1-PS4-3'],
 ARRAY[]::TEXT[], 8, 15),

('sci-1-signals-far-away',
 'science', '1',
 'Sending messages with light and sound',
 'Use light and sound, like flashlights, bells, whistles and cup phones, to send messages far away, and test which signal works best.',
 ARRAY['NGSS.1-PS4-4'],
 ARRAY[]::TEXT[], 9, 15)
ON CONFLICT (id) DO NOTHING;
