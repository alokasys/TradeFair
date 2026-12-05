# Grade 5 math — Geometry (G)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.** Covers 5.G.A.1–A.2 and 5.G.B.3–B.4.

Official limit for this cluster: points are graphed "in the first quadrant". Negative coordinates and the other quadrants are grade 6 (6.NS.C.6, 6.NS.C.8).

## 5.G.A.1 — Axes, origin and ordered pairs

**Standard (CCSS, verbatim):**

> Use a pair of perpendicular number lines, called axes, to define a coordinate system, with the intersection of the lines (the origin) arranged to coincide with the 0 on each line and a given point in the plane located by using an ordered pair of numbers, called its coordinates. Understand that the first number indicates how far to travel from the origin in the direction of one axis, and the second number indicates how far to travel in the direction of the second axis, with the convention that the names of the two axes and the coordinates correspond (e.g., x-axis and x-coordinate, y-axis and y-coordinate).

**In the bank today:** `math-5-coordinate-plane`: 208 generated questions in 5 prompt patterns, plus 3 hand-written, all text only. Before v1.53.1, its 252 generated items all used negative coordinates or quadrants. 120 of them were worded "-1 units left of the origin", a double negative that described a different point from the keyed answer.

**Skills:**

- Keep `math-5-coordinate-plane`, text only; first quadrant only.
- `math-5-coordinate-grid` (new, V43, v1.71.0): runtime families in `apps/api/src/families/math-5-coordinate-grid.ts`, each drawn on the coordinate-grid figure.

**In scope:**

- Whole-number coordinates 0 to 10 (our choice).
- Points on the axes, such as (0, 7).

**Out of scope:**

- Negative coordinates and quadrant names (grade 6).
- Fractional coordinates (our choice for now).

**Item families:**

- Moves from the origin → coordinates (multiple choice, DOK 1).
- Distances from the axes → coordinates (multiple choice, DOK 1).
- Coordinates → distance from one axis (multiple choice, DOK 1).
- Which axis a point with a 0 coordinate lies on (multiple choice, DOK 2).
- On the grid (`math-5-coordinate-grid`):
  - **Read a point** (multiple choice, DOK 1). "What are the coordinates of point Q?" Three named points, one of them asked about; they may sit on an axis.
  - **Find a point** (multiple choice, DOK 1). "Which point is at (3, 5)?" The choices are four named points: the right one, the one with the coordinates swapped, one a gridline off along an axis, and one anywhere else.
  - **On an axis** (multiple choice, DOK 2). "Which point is on the y-axis?" One point is on each axis, and one is a square off each.

**Misconceptions → wrong options:**

- Swaps the coordinates: (5, 3) for (3, 5).
- Counts the starting line as 1, so lands one unit past the point: (4, 5).
- Reads "above the x-axis" as the x-coordinate.
- Adds or subtracts the two coordinates to get a distance.
- Thinks (0, 7) is on the x-axis because "x is 0".

**Visuals:** The coordinate-grid figure (since v1.71.0): 0 to 10 on each axis, gridlines at every whole number, axes marked x and y, and points named with letters. Points are P, Q, R, S, T and W, never A to D, which letter the choices, nor O, X or Y. Its description says where each point lines up on each axis ("Point Q lines up with 3 on the x-axis and 5 on the y-axis."), which a screen reader user needs. So the items test which number comes first, not counting gridlines. Hand-written items can't carry figures yet.

**Example (multiple choice):**

- Prompt: Start at the origin. Move 3 units right and 5 units up. What are the coordinates of the point you reach?
- Options: (3, 5) (correct) · (5, 3) · (4, 5) · (3, 6)
- Explanation: The first coordinate is the distance right from the origin and the second is the distance up, so the point is (3, 5).
- Hint: Which number tells you how far to go right?

## 5.G.A.2 — Graphing points in context

**Standard (CCSS, verbatim):**

> Represent real world and mathematical problems by graphing points in the first quadrant of the coordinate plane, and interpret coordinate values of points in the context of the situation.

**In the bank today:** `math-5-coordinate-plane`: 58 of its generated questions, in 4 contexts (plant growth, savings, reading, a town map).

**Skills:**

- Keep `math-5-coordinate-plane`.
- `math-5-coordinate-grid` (V43), for graphs drawn on the grid.

**In scope:**

- Two quantities, each 1 to 10, one shown on each axis.
- Sentences that name the y-quantity first, so the order of mention isn't the order of the pair.

**Out of scope:**

- Distances between points (6.NS.C.8).

**Item families:**

- Situation → point, with axis labels given (multiple choice, DOK 2).
- On the grid (`math-5-coordinate-grid`), with a story and axis titles (weeks and height, days and chapters read, and so on), four points rising from left to right:
  - **Read the graph** (fill-in, DOK 2). "How tall was the sunflower after 6 weeks, in centimeters?" or "After how many weeks was the sunflower 8 centimeters tall?" The point asked about never has equal coordinates, so reading the wrong axis gives a different number.
  - **What a point shows** (multiple choice, DOK 2). "What does point P show?" → "After 4 weeks, the sunflower was 9 centimeters tall." Wrong options swap the numbers, or move one a gridline along either axis.

**Misconceptions → wrong options:**

- Writes the quantities in the order the sentence mentions them, not in axis order.
- Swaps the axes.
- Off by one when counting along a gridline.

**Visuals:** The coordinate-grid figure with axis titles ("Weeks", "Height (cm)"). Text-only items stay acceptable when they give the axis labels in words.

**Example (multiple choice):**

- Prompt: A graph shows how tall a sunflower grew. The x-axis shows weeks, and the y-axis shows height in centimeters. Which point shows that the sunflower was 9 centimeters tall after 4 weeks?
- Options: (4, 9) (correct) · (9, 4) · (5, 9) · (4, 10)
- Explanation: The x-axis shows weeks, so 4 comes first. The y-axis shows height in centimeters, so 9 comes second: (4, 9).
- Hint: Which quantity goes on the x-axis?

**Review:** none yet.

## 5.G.B.3 and 5.G.B.4 — Categories of shapes

**Standards (CCSS, verbatim):**

> 5.G.B.3: Understand that attributes belonging to a category of two-dimensional figures also belong to all subcategories of that category. For example, all rectangles have four right angles and squares are rectangles, so all squares have four right angles.

> 5.G.B.4: Classify two-dimensional figures in a hierarchy based on properties.

**In the bank today:** no skill.

**Skills:**

- `math-5-classify-shapes` (new, V36), three families in `apps/api/src/families/math-5-plots-shapes.ts`.

**In scope:**

- Quadrilaterals, parallelograms, rectangles, rhombuses and squares, with inclusive definitions: a square is a rectangle and a rhombus.
- **Out:** trapezoids, because curricula define them two ways ("exactly one" or "at least one" pair of parallel sides), and the earlier trapezoid item was changed for that reason. Triangles too, where "isosceles" has the same problem.

**Item families:**

- **Which is true?** (multiple choice, DOK 2). "Which statement is true?" (or false) over statements like "Every square is a rectangle."
- **Inherits** (multiple choice, DOK 2). The standard's own reasoning: "Every rectangle has four right angles. Each square is also a rectangle. So which one of these is true?" Shorter wordings, and "parallelogram" with "quadrilateral" in one prompt, read above grade 8.
- **Hierarchy** (multiple choice, DOK 2). "Which list goes from the most general to the most specific category?"

**Misconceptions → wrong options:**

- A category inside another read backwards: every rectangle is a square.
- Siblings taken for one inside the other: every rhombus is a rectangle.
- An attribute that only some members have, or that depends on size.

The wrong choices avoid "always", "never" and "only", which the answer-cue check would flag; they say "Every", "Some" and "No" instead.

**Visuals:** a diagram of the hierarchy would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: Every rectangle has four right angles. Each square is also a rectangle. So which one of these is true?
- Options: Every square has four right angles. (correct) · Some squares have four right angles, but not all of them. · No square has four right angles. · It depends on how big the square is.
- Explanation: Every square is a rectangle, and every rectangle has four right angles. So every square has four right angles too: a shape keeps everything that belongs to its bigger category.
- Hint: If every rectangle has it, and a square is one kind of rectangle, does a square have it?

**Review:** not reviewed. Reviewer: — Date: —
