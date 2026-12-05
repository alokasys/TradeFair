# Grade 3 math — Geometry (G)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.**

## 3.G.A.1 — Quadrilaterals and shared attributes

**Standard (CCSS, verbatim):**

> Understand that shapes in different categories (e.g., rhombuses, rectangles, and others) may share attributes (e.g., having four sides), and that the shared attributes can define a larger category (e.g., quadrilaterals). Recognize rhombuses, rectangles, and squares as examples of quadrilaterals, and draw examples of quadrilaterals that do not belong to any of these subcategories.

**In the bank today:** `math-3-quadrilaterals` (V29, v1.56.0): three runtime families in `apps/api/src/families/math-3-geometry.ts`, with a `polygons` figure: shapes on a dot grid. The browser marks equal sides with ticks and right angles with a small square, worked out from the corners.

**Skills:**

- `math-3-quadrilaterals` (new)

**In scope:**

- Rhombuses, rectangles and squares as quadrilaterals; shared attributes; quadrilaterals that are none of these.

**Out of scope:**

- Trapezoid definitions, which vary by curriculum.
- Angle measures.

**Item families:**

- Attributes → every name that fits (multi-select, DOK 2). One drawn shape (square, rectangle, rhombus, parallelogram, kite, other quadrilateral or triangle); the choices are quadrilateral, rhombus, rectangle, square and triangle.
- Which statement is true (multiple choice, DOK 2), about a square, rectangle or rhombus.
- Which is a quadrilateral but not a rhombus, rectangle or square (multiple choice, DOK 2). Four shapes P–S; the prompt is "All four shapes are quadrilaterals. Which one is not a square, a rectangle or a rhombus?" As one sentence it read at grade 7.6.
- **Shapes:**
  - Every shape is randomly turned and flipped, and squares are sometimes drawn tilted, so naming by orientation fails.
  - The "other quadrilaterals" were found by search: no two sides equal, no right angle and no parallel sides (trapezoids are out of scope). The first hand-drawn ones all hid a right angle, which the tests caught.

**Misconceptions → wrong options:**

- Thinks a square is not a rectangle.
- Thinks a rhombus must be tilted.
- Names shapes by orientation.
- Thinks special shapes such as squares are not quadrilaterals.

**Visuals:** Shape drawings help; attribute items work as text.

**Example (multiple choice):**

- Prompt: Which statement about a square is true?
- Options: It is a rectangle and a rhombus. (correct) · It is a rectangle but not a rhombus. · It is a rhombus but not a rectangle. · It is not a quadrilateral.
- Explanation: A square has 4 right angles, so it is a rectangle, and 4 equal sides, so it is a rhombus. With 4 sides it is a quadrilateral.
- Hint: List what a square has: how many sides, what kind of angles?

**Review:** not reviewed. Reviewer: — Date: —

## 3.G.A.2 — Partitioning shapes into equal areas

**Standard (CCSS, verbatim):**

> Partition shapes into parts with equal areas. Express the area of each part as a unit fraction of the whole. For example, partition a shape into 4 parts with equal area, and describe the area of each part as 1/4 of the area of the shape.

**In the bank today:** `math-3-partition-shapes` (V29, v1.56.0): three runtime families in `apps/api/src/families/math-3-geometry.ts`, with a `partition` figure: rectangles of unit squares split into parts. A faint grid shows the squares, and thick lines show the parts.

**Skills:**

- `math-3-partition-shapes` (new)

**In scope:**

- Equal-area parts (not necessarily the same shape); each part as a unit fraction; denominators 2, 3, 4, 6 and 8 (our choice, following the 3.NF limit).

**Out of scope:**

- Unequal parts named as fractions.

**Item families:**

- Which picture shows fourths (multiple choice, DOK 1). Four shapes P–S; the target is halves, thirds, fourths or sixths. The wrong shapes have the right number of uneven parts, or even parts of a different number.
- Each part → unit fraction (multiple choice, DOK 1). Strips of 3, 4, 6 or 8 with one part shaded. The wrong choices are n/1, 1/(n−1) (counting the lines) and n/n.
- Equal area with different shapes: are these halves? (multiple choice, DOK 3). Half the time the rectangle is split into two equal-area parts that are different shapes (checked under every turn and flip); otherwise into uneven parts. Only one choice gives the right verdict with the right reason.

**Misconceptions → wrong options:**

- Thinks equal parts must be the same shape.
- Names unequal parts as fourths.
- Writes the number of parts as the numerator (4/1).
- Counts the dividing lines instead of the parts (3 lines, so 1/3).
- Names the whole instead of one part (4/4).

**Visuals:** Partitioned shapes are essential for most families.

**Example (multiple choice):**

- Prompt: A rectangle is split into 4 parts with equal area. What fraction of the rectangle is one part?
- Options: 1/4 (correct) · 4/1 · 1/3 · 4/4
- Explanation: The whole is split into 4 parts of equal area, so each part is 1/4 of the whole.
- Hint: How many equal parts make the whole?

**Review:** not reviewed. Reviewer: — Date: —

---

Standard text: Common Core State Standards © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
