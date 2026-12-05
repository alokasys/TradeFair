# Grade 4 math — Measurement & Data (MD)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

## 4.MD.B.4 — Line plots with fractions of a unit

**Standard (CCSS, verbatim):**

> Make a line plot to display a data set of measurements in fractions of a unit (1/2, 1/4, 1/8). Solve problems involving addition and subtraction of fractions by using information presented in line plots. For example, from a line plot find and interpret the difference in length between the longest and shortest specimens in an insect collection.

**In the bank today:** no skill. Grade 3's `math-3-measure-line-plots` reads line plots in halves and fourths.

**Skills:**

- `math-4-line-plots-fractions` (new, V32): three runtime families in `apps/api/src/families/math-4-line-plots.ts`. The line plot is a figure (`line-plot`, now with 8 parts a whole) drawn by the browser.

**In scope:**

- One inch in eighths: insects, beetles and seeds from 0 to 1 inch; seashells from 1 to 2; leaves, feathers and crayons from 2 to 3.
- At least four lengths used, up to 5 Xs on each.
- **Labels in eighths** (2/8, 4/8, 6/8), our choice: every sum and difference then has like denominators, which is grade 4's fraction work (4.NF.B.3).

**Out of scope:**

- Making the line plot (students read it here; drawing one needs an input we don't have).
- Halves and fourths on the same scale as eighths.

**Item families:**

- **Longest minus shortest** (multiple choice, DOK 2). The standard's own example.
- **End to end** (fill-in, DOK 2). All of one length laid end to end, in eighths of an inch. Lengths under an inch, at least two of them.
- **Longer than half** (fill-in, DOK 1). Count the Xs to the right of the 4/8 mark, not on it.

**Misconceptions → wrong options:**

- Counting the marks instead of the spaces between them (one eighth too many).
- Miscounting the other way, by one or two eighths.
- Giving the longest length instead of the difference.
- Counting the Xs on the mark as longer than it.

**Visuals:** **Essential** (the line plot). The description lists every length with its count of Xs, so screen-reader users can answer.

**Example (multiple choice):**

- Figure: a line plot from 0 to 1 inch in eighths. 1/8 inch: 2 Xs. 3/8 inch: 1 X. 5/8 inch: 4 Xs. 7/8 inch: 2 Xs.
- Prompt: The line plot shows the lengths of some insects. What is the difference in length between the longest and the shortest?
- Options: 6/8 inch (correct) · 7/8 inch · 5/8 inch · 1 inch
- Explanation: The longest is 7/8 inch and the shortest is 1/8 inch. 7/8 − 1/8 = 6/8, so the difference is 6/8 inch.
- Hint: Find the Xs farthest to the right and farthest to the left. Then subtract.

**Review:** not reviewed. Reviewer: — Date: —

## 4.MD.C.7 — Angle measure is additive

**Standard (CCSS, verbatim):**

> Recognize angle measure as additive. When an angle is decomposed into non-overlapping parts, the angle measure of the whole is the sum of the angle measures of the parts. Solve addition and subtraction problems to find unknown angles on a diagram in real world and mathematical problems, e.g., by using an equation with a symbol for the unknown angle measure.

**In the bank today:** no skill. `math-4-angles` (42 questions, 4.MD.C.5 and C.6) names and measures angles, but never adds them.

**Skills:**

- `math-4-angles-add` (new, V32): four runtime families in `apps/api/src/families/math-4-angles.ts`. Each question draws a new figure, `angle`: rays from one vertex, to scale, with an arc and a label on each angle.

**In scope:**

- Angles up to a straight angle (180°), in multiples of 5°. Every part is at least 25°, so its label has room.
- Wholes of 90° and 180° often; other sizes too.
- Two or three parts.
- The first ray is usually flat, sometimes turned up to 60°.
- Real-world turns (a skater, a sprinkler), drawn as the angle turned.

**Out of scope:**

- Angles over 180° (our choice: the drawing stays in a half turn).
- Measuring with a protractor (4.MD.C.6).

**Item families:**

- **Whole from parts** (fill-in, DOK 1).
- **Missing part** (fill-in, DOK 2). Two parts, or three with the middle one unknown.
- **Which equation?** (multiple choice, DOK 2). The unknown is marked x. The right equation is "a + x = whole", "x + a = whole" or "whole − a = x".
- **Turns** (fill-in, DOK 2). Two turns in the same direction, or what's left of a turn, each drawn.

**Misconceptions → wrong options:**

- Adding the part to the whole (60 + 140 = x).
- Treating x as more than the whole (x − 60 = 140).
- Putting the whole where a part goes (x + 140 = 60).

**Visuals:** **Essential** (the angle diagram). The description gives every known measure and says which angle is unknown, never its size.

**Example (fill-in):**

- Figure: an angle of 90° split into two angles that share a ray. One measures 35°, and the other is marked with a question mark.
- Prompt: What is the measure of the angle marked with a question mark?
- Accepted answer: 55
- Explanation: The two parts add up to the whole: 35° + ? = 90°. So ? = 90° − 35° = 55°.
- Hint: The two parts together make the whole angle.

**Review:** not reviewed. Reviewer: — Date: —
