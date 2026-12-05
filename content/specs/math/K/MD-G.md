# Kindergarten math — measurement, data and shapes (stage 2)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All four skills are runtime families in `apps/api/src/families/math-K-measure-shapes.ts`, created by migration V37. Every question is multiple choice. Choices are words, or a picture with its word ("🐘 elephant"); Read aloud says the words, so a child who can't read yet can answer.

## K.MD.A.1 and K.MD.A.2 — Measure and compare

**Standards (CCSS, verbatim):**

> K.MD.A.1: Describe measurable attributes of objects, such as length or weight. Describe several measurable attributes of a single object.
>
> K.MD.A.2: Directly compare two objects with a measurable attribute in common, to see which object has "more of"/"less of" the attribute, and describe the difference. For example, directly compare the heights of two children and describe one child as taller/shorter.

**In the bank today:** no skill.

**Skill:** `math-K-measure`.

**In scope:**

- Weight, length, height and how much something holds.
- Everyday things whose sizes are never in doubt (our choice): the answer is at least twice the thing it's compared with, and every wrong choice at most half. Things that vary too much, like dogs (a small dog is lighter than a big cat) or trees, are left out.

**Item families:**

- **Compare** (multiple choice, DOK 1). "Which one is heavier than a cat? 🐱", with one heavier thing and three lighter ones. Also lighter, longer, shorter, taller, holds more and holds less.
- **What to measure** (multiple choice, DOK 1). "Look at the crayon. What can you measure?" One choice is a measurable attribute of that thing ("how long it is"). The others can't be measured: "what color it is", "who it belongs to".

**Misconceptions → wrong options:** mixing up "more" and "less"; confusing length with height; taking color, a name or an owner for something to measure.

**Example:**

- Prompt: Which one is taller than a giraffe? 🦒
- Options: 🏢 building (correct) · 🐱 cat · 🧒 child · 🐌 snail
- Explanation: A building is taller than a giraffe. A snail, a cat and a child are all shorter.
- Hint: Think about standing each one up next to the other.

**Review:** not reviewed. Reviewer: — Date: —

## K.MD.B.3 — Sort and count

**Standard (CCSS, verbatim):**

> Classify objects into given categories; count the numbers of objects in each category and sort the categories by count.

**In the bank today:** no skill.

**Skill:** `math-K-sort-count`.

**In scope:** two to four kinds of fruit, animals, toys, shapes or vehicles, mixed together in rows of five. There are at most 7 of a kind (our choice).

**Item families:**

- **How many of one kind** (multiple choice, DOK 1). "Sort the fruit. How many bananas are there?"
- **Most or fewest** (multiple choice, DOK 2). "Sort the animals and count each kind. Which kind has the most?" Four kinds with different counts.

**Misconceptions → wrong options:** counting every picture instead of one kind; giving the count of another kind; one off.

**Review:** not reviewed. Reviewer: — Date: —

## K.G.A.3 — Flat and solid shapes

**Standard (CCSS, verbatim):**

> Identify shapes as two-dimensional (lying in a plane, "flat") or three-dimensional ("solid").

**In the bank today:** no skill. `math-K-shapes-2d` names flat shapes only.

**Skill:** `math-K-flat-solid`, also tagged K.G.A.2 for naming solids.

**In scope:**

- **Flat:** squares, triangles and diamonds, drawn as flat tiles. There are no circles: some phones draw 🔴 as a shiny ball.
- **Solid:** spheres (balls, an orange, a globe), cubes (a box, a present), cylinders (a can, a drum, a paper roll) and a cone (an ice cream cone).

**Item families:**

- **Flat or solid** (multiple choice, DOK 1). "Which one is solid?" or "Which one is flat?"
- **Name the solid** (multiple choice, DOK 1). "Which one is shaped like a cylinder?" One thing of each solid.

**Misconceptions → wrong options:** a picture of a solid taken as flat because it's drawn on a screen; mixing up a cylinder and a cone.

**Review:** not reviewed. Reviewer: — Date: —

## K.G.B.5 — Build shapes

**Standard (CCSS, verbatim):**

> Model shapes in the world by building shapes from components (e.g., sticks and clay balls) and drawing shapes.

**In the bank today:** no skill.

**Skill:** `math-K-build-shapes`.

**In scope:** triangles, squares, rectangles and hexagons, the flat shapes K.G.A.1 names, built from sticks for the sides and clay balls for the corners.

**Out of scope:** drawing shapes, which needs drawing on screen.

**Item families:**

- **How many** (multiple choice, DOK 1). "Ana builds a hexagon with sticks and clay balls. How many clay balls does Ana need?"
- **Which shape** (multiple choice, DOK 2). "Ben makes a shape with 4 sticks, all the same length, joined at the ends. What shape did Ben make?" A square and a rectangle are told apart by their sticks' lengths.

**Misconceptions → wrong options:** one off; a rectangle for a square, or the other way round.

**Review:** not reviewed. Reviewer: — Date: —

## K.G.B.6 — Put shapes together

**Standard (CCSS, verbatim):**

> Compose simple shapes to form larger shapes. For example, "Can you join these two triangles with full sides touching to make a rectangle?"

**In the bank today:** no skill.

**Skill:** `math-K-compose-shapes` (V38): runtime families in `apps/api/src/families/math-K-compose.ts`.

**Figure:** a `polygons` figure with `together` (v1.66.0). It draws the parts on one grid, touching where they meet, with alternate parts shaded so the lines between them show. It has no names or tick marks.

**In scope:** twelve compositions on whole grid points, each turned or flipped four ways:
- squares into a rectangle or a big square;
- triangles into a square, a rectangle or a big triangle;
- rectangles into a square or a longer rectangle;
- two four-sided shapes into a hexagon.

**Out of scope:**
- A hexagon from six triangles: equilateral triangles have no whole-number corners.
- Children moving the shapes themselves, which needs dragging.

**Item families:**

- **What shape** (multiple choice, DOK 2). "Two triangles touch side to side. What big shape do they make?" A square is a rectangle too, so the two are never offered together.
- **How many** (multiple choice, DOK 1). "Look at the shape. How many triangles are in it?"

**Description for screen readers:** it names the parts but never the whole, unless the prompt does. "2 triangles put together with their longest sides touching, each one shaded." For counting, it lists each part: "A shape made of triangles: triangle, triangle, triangle, triangle."

**Misconceptions → wrong options:** naming one of the parts instead of the whole; counting the outline's sides instead of the parts.

**Judging:** the tests work out the whole from the parts' corners, not from the generator. Edges two parts share are inside, and the outline's corners name the shape. The e2e helper does the same from the drawn polygons.

**Review:** not reviewed. Reviewer: — Date: —
