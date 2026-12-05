-- V39: Volume with unit cubes (CCSS 5.MD.C.3, 5.MD.C.4, and 5.MD.C.5 a and
-- c). Its questions come from runtime item families
-- (apps/api/src/families/math-5-volume.ts) on a new figure that draws boxes
-- of unit cubes, built to the item spec in content/specs/math/5/MD.md. No
-- prerequisite, so nobody is locked out.
--
-- math-5-volume said it measured volume by counting unit cubes, but every
-- question gives the edges and uses the formulas, which the new skill now
-- leads up to. The seed file that creates it (S2) says the same.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-5-volume-cubes',
 'math', '5',
 'Volume with unit cubes',
 'Count the unit cubes that pack a box, see a box as layers of cubes, and add the volumes of two boxes put together.',
 ARRAY['CCSS.MATH.CONTENT.5.MD.C.3', 'CCSS.MATH.CONTENT.5.MD.C.4', 'CCSS.MATH.CONTENT.5.MD.C.5'],
 ARRAY[]::TEXT[], 21, 15)
ON CONFLICT (id) DO NOTHING;

UPDATE skills
SET description = 'Find the volume of a box with length × width × height or with the area of its base × height, find a missing edge, and add the volumes of two boxes.'
WHERE id = 'math-5-volume';
