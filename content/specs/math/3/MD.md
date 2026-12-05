# Grade 3 math — Measurement & Data (MD)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.**

## 3.MD.A.1 — Time to the minute and time intervals

**Standard (CCSS, verbatim):**

> Tell and write time to the nearest minute and measure time intervals in minutes. Solve word problems involving addition and subtraction of time intervals in minutes, e.g., by representing the problem on a number line diagram.

**In the bank today:** `math-3-tell-time-minute`: 722 questions, but 720 share one template (a clock described in words). Only 1 is about a time interval.

**Skills:**

- Keep for reading time; add families with a clock visual.
- `math-3-elapsed-time` (new): intervals and word problems.

**In scope:**

- Reading time to the nearest minute.
- Intervals in minutes, including across the hour.

**Out of scope:**

- Intervals across noon or midnight (our choice).
- 24-hour time.

**Item families:**

- Clock → time (multiple choice, DOK 1). Needs a clock visual.
- Start and end → minutes (fill-in, DOK 2).
- Start and duration → end time (multiple choice, DOK 2).

**Misconceptions → wrong options:**

- Reads the hour the hand is approaching.
- Treats times as base-10 numbers: 3:20 − 2:45 as 320 − 245 = 75.
- Miscounts across the hour.

**Visuals:** An analog clock for reading time; a number line for intervals.

**Example (fill-in (number)):**

- Prompt: A movie starts at 2:45 and ends at 3:20. How many minutes long is it?
- Answer: Accepted: 35
- Explanation: From 2:45 to 3:00 is 15 minutes, and from 3:00 to 3:20 is 20 more: 15 + 20 = 35.
- Hint: How many minutes is it from 2:45 to 3:00?

**Review:** not reviewed. Reviewer: — Date: —

## 3.MD.A.2 — Mass and liquid volume

**Standard (CCSS, verbatim):**

> Measure and estimate liquid volumes and masses of objects using standard units of grams (g), kilograms (kg), and liters (l). Add, subtract, multiply, or divide to solve one-step word problems involving masses or volumes that are given in the same units, e.g., by using drawings (such as a beaker with a measurement scale) to represent the problem.

**In the bank today:** `math-3-mass-liquid-volume` (V24, v1.49.0): two runtime families in `apps/api/src/families/math-3-mass-volume.ts`. The scale-and-beaker family waits for visuals.

**Skills:**

- `math-3-mass-liquid-volume` (new)

**In scope:**

- Grams, kilograms and liters: estimating, and one-step problems in the same units.

**Out of scope:**

- The standard's footnotes exclude compound units such as cm³, finding the volume of a container, and multiplicative comparison ("times as much").

**Item families:**

- Best estimate (multiple choice, DOK 1). There are 37 everyday objects (a grape at 5 grams up to a horse at 500 kilograms) and 11 containers (a kettle at 2 liters up to a kiddie pool at 400 liters), each with a friendly typical value. It's asked both ways: "About how much mass does an apple have?" and "Which has a mass of about 200 grams?" The spec's "best estimate" wording read above the grade-3 limit for long names like "watermelon".
  - **Wrong choices:** the same number in the other mass unit, grams for a liquid, or an amount, or another object, at least 10 times off. So no wrong choice is a fair estimate.
  - **Benchmarks:** the paper clip (about 1 gram) and the 1-liter bottle of water (about 1 kilogram). They are left out of the questions because the hints use them.
  - **Checking:** the tests check every choice against a separate table of plausible ranges (`apps/api/src/families/mass-volume-ranges.json`), so a wrong fact fails the tests.
- One-step problem (fill-in, DOK 2). Eight stories: adding masses (grams, within 1000), adding and taking away liquids or flour, equal amounts (each bag or cooler), and sharing equally.
- Read a scale or beaker, once visuals exist (multiple choice, DOK 1). Not built yet.

**Misconceptions → wrong options:**

- Mixes up grams and kilograms (an apple weighs 2 kg).
- Uses a mass unit for a liquid volume.
- Misjudges how small a gram is (an apple weighs 2 grams; a paper clip is about 1 gram).
- Misreads the scale's intervals.

**Visuals:** A scale or beaker for reading items.

**Example (multiple choice):**

- Prompt: Which is the best estimate for the mass of an apple?
- Options: 200 grams (correct) · 2 kilograms · 200 kilograms · 2 grams
- Explanation: An apple is light enough to hold easily but heavier than a paper clip, which is about 1 gram. About 200 grams fits.
- Hint: A 1-liter bottle of water has a mass of about 1 kilogram. Is an apple heavier or lighter?

**Review:** not reviewed. Reviewer: — Date: —

## 3.MD.B.3 — Scaled picture and bar graphs

**Standard (CCSS, verbatim):**

> Draw a scaled picture graph and a scaled bar graph to represent a data set with several categories. Solve one- and two-step "how many more" and "how many less" problems using information presented in scaled bar graphs. For example, draw a bar graph in which each square in the bar graph might represent 5 pets.

**In the bank today:** `math-3-scaled-graphs` (V27, v1.52.0): three runtime families in `apps/api/src/families/math-3-scaled-graphs.ts`, with `picture-graph` and `bar-graph` figures drawn by the browser.

**Skills:**

- `math-3-scaled-graphs` (new)

**In scope:**

- Scales of 2, 5 or 10 per symbol or square (our choice; the standard's example uses 5); one- and two-step "how many more" and "how many less" problems.

**Out of scope:**

- Line graphs.
- Scales that need fractions of a symbol.

**Item families:**

- Read a value (multiple choice, DOK 1).
  - **Wrong choices:** the symbol or grid-step count (each counted as 1); for a bar ending halfway, the line below or above; and one step off. Every choice stays within 100.
  - **Data:** four categories from one survey (pets, fruits, sports, colors or seasons), each with a different value.
  - **Picture graphs** use 1–8 whole symbols, each standing for 2, 5 or 10.
  - **Bar graphs** count by 2s, 5s or 10s. A bar may end halfway between lines when half a step is a whole number (not for 5s).
- How many more or fewer (fill-in, DOK 2).
- Two-step comparison (fill-in, DOK 2): how many more one category has than two others together, or the two together than the one.
- **Wording:** "The graph shows which fruits kids like best." The first wording, "students' favorite fruits", read at grade 6.8.
- **Descriptions** say what's drawn, never the values: "Dogs: 4 symbols", "The Fall bar ends halfway between the 60 and 70 lines". So with Read aloud the scale is still the student's to apply.
- **Not built:** drawing a graph (needs an interactive figure).

**Misconceptions → wrong options:**

- Counts symbols as 1 each, ignoring the scale.
- Adds the two values for "how many more".
- Misreads a bar ending between gridlines.

**Visuals:** A graph is essential. Needs visual support, with a table as the read-aloud description.

**Example (fill-in (number), text version):**

- Prompt: In a bar graph each square stands for 5 pets. The Dogs bar has 4 squares and the Cats bar has 3 squares. How many more dogs than cats are there?
- Answer: Accepted: 5
- Explanation: Dogs: 4 × 5 = 20. Cats: 3 × 5 = 15. 20 − 15 = 5 more dogs.
- Hint: How many pets does one square stand for?

**Review:** not reviewed. Reviewer: — Date: —

## 3.MD.B.4 — Measuring to ½ and ¼ inch; line plots

**Standard (CCSS, verbatim):**

> Generate measurement data by measuring lengths using rulers marked with halves and fourths of an inch. Show the data by making a line plot, where the horizontal scale is marked off in appropriate units— whole numbers, halves, or quarters.

**In the bank today:** `math-3-measure-line-plots` (V26, v1.51.0): two runtime families in `apps/api/src/families/math-3-measure-line-plots.ts`, with `ruler` and `line-plot` figures drawn by the browser.

**Skills:**

- `math-3-measure-line-plots` (new)

**In scope:**

- Rulers marked in halves and fourths of an inch; line plots in whole numbers, halves or quarters.
- Lengths written as a ruler shows them, such as 4 3/4 inches (our reading; arithmetic with mixed numbers stays out of scope until grade 4).

**Out of scope:**

- Eighths and sixteenths.
- Metric fractions.

**Item families:**

- Read a length off a ruler (multiple choice, DOK 1).
  - **Ruler:** 0 to 6 inches, marked in halves or fourths. The object starts at 0 and ends 2 to 5 3/4 inches along.
  - **Wrong choices:** one inch short (starting at 1); the marks read as the other size (fourths as halves, halves as fourths); and only the part past the last whole inch.
  - **Length:** at least 2 whole inches, so "starting at 1" and "only the part" never coincide.
- Read a line plot (fill-in, DOK 2). The scale runs over two wholes in halves or fourths, with 1 to 5 Xs on at least three marks. The questions are how many at a length, how many more at one length than another, how many longer than a whole number, and how many in all. The labels for fourths alternate between two rows, so mixed numbers don't overlap on a phone.
- Making a line plot from data (drag to place Xs) isn't built: it needs an interactive figure.

**Misconceptions → wrong options:**

- Starts measuring at 1 instead of 0.
- Counts tick marks instead of spaces.
- Mixes up halves and fourths.
- Reports only the part past the last whole inch (3/4).

**Visuals:** A ruler and a line plot are essential.

**Example (multiple choice):**

- Prompt: A ruler is marked in fourths of an inch. A pencil starts at 0 and ends 3 marks after the 4-inch mark. How long is the pencil?
- Options: 4 3/4 inches (correct) · 3 3/4 inches · 5 1/2 inches · 3/4 inch
- Explanation: Each mark after 4 adds 1/4 inch, so 3 marks after 4 inches is 4 3/4 inches. (3 3/4 comes from starting at 1; 5 1/2 from reading the marks as halves; 3/4 drops the whole inches.)
- Hint: How much does each mark between whole inches add?

**Review:** not reviewed. Reviewer: — Date: —

## 3.MD.C.5 — Area as an attribute; unit squares

**Standard (CCSS, verbatim):**

> Recognize area as an attribute of plane figures and understand concepts of area measurement.
>
> - **A.** A square with side length 1 unit, called "a unit square," is said to have "one square unit" of area, and can be used to measure area.
> - **B.** A plane figure which can be covered without gaps or overlaps by n unit squares is said to have an area of n square units.

**In the bank today:** `math-3-area`: 403 questions, but 400 share one template ("A rectangle is N units long and N units wide. What is its area?"); 78 area and perimeter prompts say "1 units".

**Skills:**

- Keep `math-3-area`; add concept families.

**In scope:**

- Unit square, square units, covering a shape without gaps or overlaps.

**Out of scope:**

- Formulas for shapes other than rectangles.

**Item families:**

- Which tiling measures the area correctly: no gaps, no overlaps (multiple choice, DOK 2). Needs a visual.
- Which unit is used for area (multiple choice, DOK 1).

**Misconceptions → wrong options:**

- Counts the squares along the edges only.
- Reports area in plain units instead of square units.
- Accepts a tiling with gaps.
- Adds the rows and columns (3 + 5 = 8).
- Confuses area with perimeter (16).

**Visuals:** Grids and tilings.

**Example (multiple choice):**

- Prompt: A rectangle is covered with unit squares, with no gaps: 3 rows of 5 squares. What is its area?
- Options: 15 square units (correct) · 8 square units · 16 square units · 15 units
- Explanation: 3 rows of 5 unit squares is 15 unit squares, so the area is 15 square units.
- Hint: How many squares are in each row, and how many rows are there?

**Review:** not reviewed. Reviewer: — Date: —

## 3.MD.C.6 — Measuring area by counting squares

**Standard (CCSS, verbatim):**

> Measure areas by counting unit squares (square cm, square m, square in, square ft, and improvised units).

**In the bank today:** Tagged on `math-3-area`, but none of its 403 questions counts squares.

**Skills:**

- A new family in `math-3-area`.

**In scope:**

- Square cm, m, in and ft, and improvised units; counting on a grid.

**Out of scope:**

- Partial squares.

**Item families:**

- Count the unit squares in a figure (fill-in, DOK 1). Needs a grid visual.

**Misconceptions → wrong options:**

- Double-counts or skips squares.
- Counts the grid lines instead of squares.

**Visuals:** A grid is essential.

**Example (fill-in (number)):**

- Prompt: A shape on square-inch grid paper covers 2 full rows of 6 squares and 1 more square. What is its area in square inches?
- Answer: Accepted: 13
- Explanation: 2 rows of 6 is 12 squares, plus 1 more makes 13 square inches.
- Hint: Count the squares in each row first.

**Review:** not reviewed. Reviewer: — Date: —

## 3.MD.C.7 — Area with multiplication and addition

**Standard (CCSS, verbatim):**

> Relate area to the operations of multiplication and addition.
>
> - **A.** Find the area of a rectangle with whole-number side lengths by tiling it, and show that the area is the same as would be found by multiplying the side lengths.
> - **B.** Multiply side lengths to find areas of rectangles with whole-number side lengths in the context of solving real world and mathematical problems, and represent whole-number products as rectangular areas in mathematical reasoning.
> - **C.** Use tiling to show in a concrete case that the area of a rectangle with whole-number side lengths a and b + c is the sum of a × b and a × c. Use area models to represent the distributive property in mathematical reasoning.
> - **D.** Recognize area as additive. Find areas of rectilinear figures by decomposing them into non-overlapping rectangles and adding the areas of the non-overlapping parts, applying this technique to solve real world problems.

**In the bank today:** `math-3-area` covers 3.MD.C.7.B (length × width). Nothing covers .A (tiling equals multiplying), .C (area model of the distributive property) or .D (adding the areas of non-overlapping rectangles).

**Skills:**

- Keep `math-3-area` for .A and .B.
- `math-3-area-decompose` (new) for .C and .D.

**In scope:**

- Rectangles with whole-number sides; rectilinear figures made of non-overlapping rectangles.

**Out of scope:**

- Overlapping decompositions.
- Non-rectilinear shapes.

**Item families:**

- Rectangle area in a real-world context (fill-in, DOK 2).
- Area model for a × (b + c) (multiple choice, DOK 2).
- L-shaped figure → total area (fill-in, DOK 2). Needs a visual.

**Misconceptions → wrong options:**

- Mixes up area and perimeter (adds the sides).
- Adds the side lengths of the parts instead of their areas.
- Counts the overlap twice.

**Visuals:** Area models and rectilinear figures.

**Example (fill-in (number)):**

- Prompt: An L-shaped floor is made of a 4 m by 3 m rectangle and a 2 m by 2 m rectangle that do not overlap. What is the total area in square meters?
- Answer: Accepted: 16
- Explanation: 4 × 3 = 12 and 2 × 2 = 4. The parts don't overlap, so the total is 12 + 4 = 16 square meters.
- Hint: Find each rectangle's area first.

**Review:** not reviewed. Reviewer: — Date: —

## 3.MD.D.8 — Perimeter

**Standard (CCSS, verbatim):**

> Solve real world and mathematical problems involving perimeters of polygons, including finding the perimeter given the side lengths, finding an unknown side length, and exhibiting rectangles with the same perimeter and different areas or with the same area and different perimeters.

**In the bank today:** `math-3-perimeter`: 403 questions, but 400 share one template ("A rectangle is N units long and N units wide. What is its perimeter?"). One item finds a square's side from its perimeter; none compares same-perimeter, different-area rectangles.

**Skills:**

- Keep `math-3-perimeter`; add families.

**In scope:**

- Perimeter of polygons.
- An unknown side from the perimeter.
- Rectangles with the same perimeter and different areas, or the same area and different perimeters.

**Out of scope:**

- Circumference.

**Item families:**

- Polygon → perimeter (fill-in, DOK 1).
- Perimeter and one side → the other side (fill-in, DOK 2).
- Same perimeter, different area (multiple choice, DOK 3).

**Misconceptions → wrong options:**

- Mixes up perimeter and area.
- Uses only the two given sides of a rectangle (6 + 4 = 10).
- Subtracts one side from the perimeter only (20 − 6 = 14).
- Forgets to halve what is left for the two remaining sides (20 − 6 − 6 = 8).

**Visuals:** Optional: labelled polygons.

**Example (fill-in (number)):**

- Prompt: A rectangle has a perimeter of 20 cm. One side is 6 cm long. How long is the side next to it?
- Answer: Accepted: 4 (as multiple choice: 14 from 20 − 6; 8 from 20 − 6 − 6)
- Explanation: Opposite sides are equal, so two 6 cm sides use 12 cm. The other two sides share 8 cm, so each is 4 cm.
- Hint: How much of the 20 cm do the two 6 cm sides use?

**Review:** not reviewed. Reviewer: — Date: —

---

Standard text: Common Core State Standards © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
