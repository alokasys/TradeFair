# Grade 6 math — Geometry (G)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.** Covers 6.G.A.2 and 6.G.A.3 (batch 2), and 6.G.A.4 (batch 4, V55). 6.G.A.1 (areas of polygons) belongs to `math-6-area-polygons`.

The batch-2 skills' families are in `apps/api/src/families/math-6-geometry.ts`, and the nets skill's in `math-6-nets.ts`.

## 6.G.A.2 — Volume with fractional edges

**Standard (CCSS, verbatim):**

> Find the volume of a right rectangular prism with fractional edge lengths by packing it with unit cubes of the appropriate unit fraction edge lengths, and show that the volume is the same as would be found by multiplying the edge lengths of the prism. Apply the formulas V = l w h and V = b h to find volumes of right rectangular prisms with fractional edge lengths in the context of solving real-world and mathematical problems.

**In the bank today:** no skill. Grade 5's volume skills use whole numbers.

**Skills:**

- `math-6-volume-fractions` (new, V47): three families.

**In scope:**

- Cubes 1/2, 1/3 or 1/4 of a unit on an edge, packing a box up to 6 by 4 by 5 cubes.
- Edges in halves and fourths, up to 5 3/4 (our choice). Bases from 1 1/2 to 12 3/4 square units.
- Inches, feet and centimeters, each with things of a fitting size: a jewelry box in inches, a toy chest in feet, a tea tin in centimeters.

**Item families** (multiple choice; the answers are fractions):

- **Packed with small cubes** (DOK 2), drawn on the `cubes` figure. "This box is packed with cubes that are 1/2 inch on each edge, with no gaps. What is the volume of the box?" The explanation multiplies the edges too, as the standard asks.
- **Length × width × height** (DOK 1).
- **Base × height** (DOK 2).

**Misconceptions → wrong options:**

- The number of cubes taken as the volume, or the edge fraction used once or twice instead of three times.
- Adding the edges; multiplying the whole-number parts and the fraction parts separately; leaving out an edge.
- Adding the base and height, dividing them, or halving the product as for a triangle.

**Example (multiple choice):**

- Prompt: This box is packed with cubes that are 1/2 inch on each edge, with no gaps. What is the volume of the box?
- Options: 5 5/8 cubic inches (correct) · 45 cubic inches · 22 1/2 cubic inches · 11 1/4 cubic inches
- Explanation: Each cube is 1/2 × 1/2 × 1/2 = 1/8 cubic inch. There are 5 × 3 × 3 = 45 cubes, so the volume is 45 × 1/8 = 5 5/8 cubic inches. Multiplying the edges gives the same: 2 1/2 × 1 1/2 × 1 1/2 = 5 5/8.
- Hint: What is the volume of one small cube? How many cubes are there?

## 6.G.A.3 — Polygons on the coordinate plane

**Standard (CCSS, verbatim):**

> Draw polygons in the coordinate plane given coordinates for the vertices; use coordinates to find the length of a side joining points with the same first coordinate or the same second coordinate. Apply these techniques in the context of solving real-world and mathematical problems.

**In the bank today:** no skill.

**Skills:**

- `math-6-polygons-coordinates` (new, V47): three families on the coordinate-grid figure. With `polygon`, the figure joins the points in order.

**In scope:** rectangles and right triangles with sides along the grid, at least 3 units each, in all four quadrants. Corners are named P, Q, R, S in order around the shape.

**Item families:**

- **Side length** (fill-in, DOK 1). "What is the length of side PQ of rectangle PQRS, in units?"
- **Perimeter or area** (fill-in, DOK 2). Plain, or a garden on a plan in meters ("How many meters of fence go around it?").
- **Fourth corner** (multiple choice, DOK 2). Three corners shown; "What are the coordinates of corner S?"

**Misconceptions → wrong options:** for the fourth corner, the coordinates swapped and a sign changed. For lengths, subtracting the absolute values across an axis (fill-in; the explanation shows why to add).

**Example (multiple choice):**

- Prompt: Points P, Q and R are three corners of rectangle PQRS. What are the coordinates of corner S?
- Options: (−3, −2) (correct) · (−2, −3) · (3, −2) · (−3, 2)
- Explanation: S is across from Q. It has the same x-coordinate as P, −3, and the same y-coordinate as R, −2. So S is at (−3, −2).
- Hint: Which corner is S lined up with going up and down? Which one going side to side?

## 6.G.A.4 — Nets and surface area

**Standard (CCSS, verbatim):**

> Represent three-dimensional figures using nets made up of rectangles and triangles, and use the nets to find the surface area of these figures. Apply these techniques in the context of solving real-world and mathematical problems.

**In the bank today:** no skill.

**Skills:**

- `math-6-nets-surface-area` (new, V55): three families.

**In scope:**

- **Nets** of four solids:
  - rectangular prisms, up to 5 by 4 by 5 (our choice);
  - cubes with edges 2 or 3;
  - triangular prisms with 3-4-5 right triangles at the ends;
  - square pyramids with a base of 2, 4 or 6 and triangles taller than half the base, so they meet above it.
- **Layouts:**
  - a box's four sides in a row, with its top and bottom on either side as wide as them, sometimes turned upright;
  - a prism's three rectangles in any order;
  - a pyramid's triangles on all four sides of its base.
- **Boxes in stories:** closed boxes, and boxes with no top.

**Item families:**

- **Which solid** (multiple choice, DOK 1). "Which solid can this net be folded into?"
- **Surface area from the net** (fill-in, DOK 2). Each square on the grid is 1 square centimeter or 1 square inch.
- **Boxes in stories** (fill-in, DOK 2). Wrapping paper on a gift box, cardboard on a cereal box, paint on a toy chest, and the wood of a planter or the glass of a fish tank with no top.

**Misconceptions → wrong options:**

- **Which solid:**
  - a cube for a box whose faces aren't all the same square (a cube is never offered against a cube's own net, since a cube is a rectangular prism too);
  - a triangular pyramid for a net with triangles;
  - a pyramid for a prism.
- **Fill-in:**
  - counting only the faces you can see;
  - forgetting the matching face of each pair;
  - giving the volume. The hints say it's the area of the outside, not the space inside.

**Visuals:** the new `net` figure. Faces sit on a light grid of unit squares, shaded in turn so the fold lines show. The text alternative lists every face as it is drawn: "a 4 by 3 rectangle", "a right triangle with legs of 3 and 4", "a triangle with a base of 4 and a height of 3".

**Checks:** besides the usual, the family tests check that every net folds:

- the strip of sides is in one row;
- the ends are on opposite sides of the strip, each on a face of the right width;
- a prism's right angles sit on the edge between the faces as wide as its legs;
- a pyramid's triangles are all the same height, and taller than half the base.

Two deliberate breaks in the generator each made the check fail.

**Example (fill-in):**

- Prompt: This net folds into a triangular prism. Each square on the grid is 1 square centimeter. What is the surface area of the triangular prism, in square centimeters?
- Answer: 60 (three rectangles 3 by 4, 5 by 4 and 4 by 4, and two right triangles with legs of 3 and 4)
- Explanation: The surface area is the area of all the faces together. Add the areas of the faces: 3 × 4 + 5 × 4 + 4 × 4 + 2 × (3 × 4 ÷ 2) = 12 + 20 + 16 + 12 = 60.

**Review:** none yet.
