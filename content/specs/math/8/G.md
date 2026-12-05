# Grade 8 math — Geometry on the coordinate plane (G)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.** Covers 8.G.A.1–4 and 8.G.B.8 (V52). 8.G.A.5 and 8.G.B.6 are in another batch (see the README), 8.G.B.7 belongs to `math-8-pythagorean-theorem`, and 8.G.C.9 to the volume skill.

All three skills are runtime families in `apps/api/src/families/math-8-geometry.ts`, created by migration V52.

**The plane and its drawings:**

- **The plane:** the coordinate-grid figure in four quadrants, −8 to 8 on each axis. Every point keeps to grade 6's readability rules: inside ±7, off the axis numbers, and with no point where another's letter is drawn.
- **Two shapes:** a shape and its image (`image`) are drawn together, the image dashed, with its corners named with primes: P′ is the image of P. Their boxes don't touch.
- **Moves:** rotations are about the origin, by 90° either way or 180°. Dilations are centered at the origin, as 8.G.A.3 describes with coordinates.

## 8.G.A.1 — Properties of rigid moves

**Standard (CCSS, verbatim):**

> Verify experimentally the properties of rotations, reflections, and translations:
>
> a. Lines are taken to lines, and line segments to line segments of the same length.
>
> b. Angles are taken to angles of the same measure.
>
> c. Parallel lines are taken to parallel lines.

**Skill:** `math-8-transformations` (new, V52), with 8.G.A.3.

**Item families:**

- **What must be true** (multi-select, DOK 2). "Triangle PQR is rotated 90° clockwise about the origin, making triangle P′Q′R′. Which must be true? Select all that apply."
  - **Rigid moves:** lengths, angles and area stay the same, and the triangles are congruent.
  - **Dilations by 2 or 3** (a quarter of the questions, for contrast with 8.G.A.3–4): lengths are multiplied, angles stay the same, and the triangles are similar.

**Misconceptions → wrong options:** a rigid move doubling a length or the area; an angle growing; a dilation keeping lengths or area, or multiplying an angle; an image in the same place.

**Out of scope for now:** "parallel lines are taken to parallel lines" (part c). It needs a figure with a pair of parallel segments, and a rotation turns "parallel to the x-axis" into "parallel to the y-axis", which a statement would have to say.

## 8.G.A.3 — Moves on coordinates

**Standard (CCSS, verbatim):**

> Describe the effect of dilations, translations, rotations, and reflections on two-dimensional figures using coordinates.

**Item families:**

- **Where a point goes** (multiple choice, DOK 1). A triangle is drawn. "Triangle PQR is reflected across the x-axis. What are the coordinates of P′, the image of point P?" The moves are translations, reflections across either axis, rotations, and a dilation by 2.
- **Which rule** (multiple choice, DOK 2). A triangle and its image are drawn. "Which rule maps triangle PQR onto it?", with choices such as (x, y) → (−y, x) and (x, y) → (x − 3, y + 2).

**Misconceptions → wrong options:**

- **Reflections:** the other axis, a half turn, or swapping the coordinates (a reflection across y = x).
- **Quarter turns:** the other direction, a half turn, or the swap.
- **Half turns:** a reflection across either axis, or (−y, −x).
- **Translations:**
  - the amounts swapped between x and y;
  - both directions reversed;
  - one direction reversed.
- **Dilations:** adding the scale factor, or multiplying only one coordinate.

A wrong rule never maps every corner onto its image; the generator checks.

## 8.G.A.2 — Congruence by a sequence of moves

**Standard (CCSS, verbatim):**

> Understand that a two-dimensional figure is congruent to another if the second can be obtained from the first by a sequence of rotations, reflections, and translations; given two congruent figures, describe a sequence that exhibits the congruence between them.

**Skill:** `math-8-congruence-similarity` (new, V52), with 8.G.A.4.

**Item families:**

- **Which sequence** (multiple choice, DOK 2). The image is a reflection or rotation followed by a translation. "Which sequence of moves maps triangle PQR onto triangle P′Q′R′?"
- **Congruent, similar or neither** (multiple choice, DOK 2), shared with 8.G.A.4. Two rectangles or two right triangles, sides along the grid lines.

**Misconceptions → wrong options:**

- **Which sequence:**
  - the other flip or turn, then the same slide;
  - the right flip or turn, then the slide reversed;
  - a slide alone that takes one corner to its image (P to P′) but not the others.
- **Congruent, similar or neither:**
  - adding the same amount to each side and calling it similar (2 by 3 and 4 by 5);
  - stretching one side only;
  - "You can't tell from the graph", when the grid gives every length.

## 8.G.A.4 — Similarity by moves and dilations

**Standard (CCSS, verbatim):**

> Understand that a two-dimensional figure is similar to another if the second can be obtained from the first by a sequence of rotations, reflections, translations, and dilations; given two similar two-dimensional figures, describe a sequence that exhibits the similarity between them.

**Item families:**

- **Congruent, similar or neither** (see 8.G.A.2). Similar shapes have sides multiplied by 2 or by 1/2, and either shape may be turned.
- **Scale factor** (fill-in, DOK 1). A triangle and its dilation centered at the origin. Either "What is the scale factor?" (2 or 3), or "Side PQ is 2 units long. How long is side P′Q′?".
  - A factor of 3 leaves room only for corners at 1 and 2, so that triangle stays in the first quadrant, away from the axis numbers.

**Out of scope for now:** describing a sequence that includes a dilation, as a multiple-choice family. The scale-factor items cover the dilation part.

## 8.G.B.8 — Distance between two points

**Standard (CCSS, verbatim):**

> Apply the Pythagorean Theorem to find the distance between two points in a coordinate system.

**Skill:** `math-8-distance-coordinates` (new, V52).

**Item families:**

- **Distance** (fill-in, DOK 2). Two points whose horizontal and vertical distances make a 3-4-5, 6-8-10 or 5-12-13 triangle. "What is the distance between point P and point Q?"
- **On a map** (fill-in, DOK 2). The same with squares of 5, 10, 20 or 100 meters, sized to the place: a campground, a park, a lake, a town.
- **Estimate** (multiple choice, DOK 2). Legs of 1 to 8 that don't make a whole-number distance. "The distance between point P and point Q is between which two whole numbers?"

**Misconceptions → wrong options** (estimate): the neighbouring whole numbers; adding the legs instead (between a + b − 1 and a + b). Fill-in hints name the first step: draw the right triangle and find its legs.

**Example (fill-in):**

- Prompt: What is the distance between point W and point R? (W at (−4, 7), R at (1, −5))
- Answer: 13
- Explanation: Make a right triangle with WR as its longest side. Its legs are 5 and 12 units long. 5² + 12² = 25 + 144 = 169, so the distance is √169 = 13.

**Review:** none yet.
