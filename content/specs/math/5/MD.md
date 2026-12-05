# Grade 5 math — Measurement & Data (MD)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.** Covers 5.MD.A.1 and 5.MD.B.2. Volume (5.MD.C) has a skill already and isn't specified yet.

## 5.MD.A.1 — Convert units within a system

**Standard (CCSS, verbatim):**

> Convert among different-sized standard measurement units within a given measurement system (e.g., convert 5 cm to 0.05 m), and use these conversions in solving multi-step, real world problems.

**In the bank today:** no skill.

**Skills:**

- `math-5-convert-units` (new, V36), three families in `apps/api/src/families/math-5-expressions-units.ts`.

**In scope:**

- Customary: feet and inches, yards and feet, gallons and quarts, pounds and ounces. Hours and minutes too.
- Metric: meters and centimeters, kilograms and grams, kilometers and meters, liters and milliliters.
- Big to small as fill-in (whole-number answers). Small to big as multiple choice, because the answer is a decimal (5 cm = 0.05 m).

**Item families:**

- **Convert** (fill-in, DOK 1). "6 meters = ? centimeters"
- **Metric decimals** (multiple choice, DOK 1). "4,205 grams = how many kilograms?", the standard's own example with other numbers.
- **Multi-step** (fill-in, DOK 2). "A ribbon is 3 yards long. Ana cuts off 4 feet. How many feet of ribbon are left?"

**Misconceptions → wrong options:**

- Dividing by 10 too few or too many times: 42.05 or 0.4205 kilograms for 4,205 grams.
- Not converting at all: 4,205 kilograms.

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: 4,205 grams = how many kilograms?
- Options: 4.205 kilograms (correct) · 42.05 kilograms · 0.4205 kilograms · 4,205 kilograms
- Explanation: 1 gram is 1/1000 of a kilogram, so divide by 1,000: 4,205 ÷ 1,000 = 4.205. Dividing by 1,000 moves each digit 3 places to the right.
- Hint: Is a kilogram bigger or smaller than a gram? Then should the number get bigger or smaller?

**Review:** not reviewed. Reviewer: — Date: —

## 5.MD.B.2 — Line plots with fractions

**Standard (CCSS, verbatim):**

> Make a line plot to display a data set of measurements in fractions of a unit (1/2, 1/4, 1/8). Use operations on fractions for this grade to solve problems involving information presented in line plots. For example, given different measurements of liquid in identical beakers, find the amount of liquid each beaker would contain if the total amount in all the beakers were redistributed equally.

**In the bank today:** no skill. Grade 4's `math-4-line-plots-fractions` (4.MD.B.4) adds and subtracts in eighths only.

**Skills:**

- `math-5-line-plots` (new, V36), three families in `apps/api/src/families/math-5-plots-shapes.ts`, drawn on the existing line plot figure.

**In scope:**

- One whole inch marked in halves, fourths or eighths, as the standard lists.
- The standard's own example, with water heights in identical glasses: the same height in each glass means the same amount.
- An equal share's denominator is one a fifth grader works with (up to 12), so the answer is never 13/18.

**Item families:**

- **Total** (multiple choice, DOK 2). "If all the leaves were laid end to end, how long would they be altogether?"
- **Share equally** (multiple choice, DOK 3). "If the water were poured so that every glass held the same amount, how high would the water be in each glass?"
- **One length** (multiple choice, DOK 2). "What is the total length of the ribbon scraps that are 3/4 inch long?"

**Misconceptions → wrong options:**

- Adding each length once, ignoring how many Xs it has.
- Counting the Xs instead of adding lengths.
- For an equal share: the middle of the plot, the most common height, or the total not divided.
- For one length: the length alone, the count alone, or the two added.

**Visuals:** **essential**: the line plot, drawn by the browser from data, with a text alternative that lists every stack.

**Example (multiple choice):**

- Prompt: The line plot shows how high the water is in 5 identical glasses. If the water were poured so that every glass held the same amount, how high would the water be in each glass?
- Figure: 1/2 inch: 2 Xs. 1 inch: 3 Xs.
- Options: 4/5 inch (correct) · 3/4 inch · 1 inch · 4 inches
- Explanation: First find all the water: 2 × 1/2 + 3 × 1 = 4 inches. Then share it among the 5 glasses: 4 ÷ 5 = 4/5. Each glass would hold 4/5 inch of water.
- Hint: Find how much water there is in all the glasses together first. Then share it equally.

**Review:** not reviewed. Reviewer: — Date: —

## 5.MD.C.3 — What volume is

**Standard (CCSS, verbatim):**

> Recognize volume as an attribute of solid figures and understand concepts of volume measurement.

The two parts: (a) a unit cube, with side length 1 unit, has one cubic unit of volume and can be used to measure volume; (b) a solid packed without gaps or overlaps by n unit cubes has a volume of n cubic units.

**In the bank today:** `math-5-volume`, 337 questions. All but two give a box's three edges and ask for its volume; none shows unit cubes.

**Skills:**

- `math-5-volume-cubes` (new, V39), three families in `apps/api/src/families/math-5-volume.ts`, drawn on a new figure: boxes built from unit cubes.

**In scope:**

- Boxes from 2 to 6 cubes long, 2 to 4 wide and 2 to 5 tall, so a fifth grader can see every layer (our choice).
- Unit cubes, 1-centimeter cubes and 1-inch cubes, with the matching cubic units.

**Item families:** **Count the cubes** (fill-in, DOK 1), below.

**Misconceptions → wrong answers:** counting only the cubes you can see, or only the faces on the outside.

**Visuals:** **essential**: the box of unit cubes, drawn by the browser in an oblique view, with a text alternative giving its length, width and height in cubes.

**Example (fill-in):**

- Prompt: This box is packed with unit cubes, with no gaps. What is its volume, in cubic units?
- Figure: A box built from cubes, 4 cubes long, 3 cubes wide and 2 cubes tall.
- Answer: 24
- Explanation: The bottom layer has 4 × 3 = 12 cubes, and there are 2 layers: 12 × 2 = 24. The box holds 24 cubes, so its volume is 24 cubic units.
- Hint: How many cubes are in the bottom layer? How many layers are there?

**Review:** not reviewed. Reviewer: — Date: —

## 5.MD.C.4 — Measure volume by counting cubes

**Standard (CCSS, verbatim):**

> Measure volumes by counting unit cubes, using cubic cm, cubic in, cubic ft, and improvised units.

**In the bank today:** one hand-written question asks which unit measures volume.

**Skills:** `math-5-volume-cubes`'s **Count the cubes** family (see 5.MD.C.3), in cubic units, cubic centimeters and cubic inches. Cubic feet appear in `math-5-volume`'s formula questions.

**Visuals:** **essential**, as for 5.MD.C.3.

**Review:** not reviewed. Reviewer: — Date: —

## 5.MD.C.5 — Volume with multiplication and addition

**Standard (CCSS, verbatim):**

> Relate volume to the operations of multiplication and addition and solve real world and mathematical problems involving volume.

The three parts: (a) find the volume of a box with whole-number edges by packing it with unit cubes, and show that it is the same as multiplying the edge lengths, or the height times the area of the base; (b) apply V = l × w × h and V = b × h to real-world and mathematical problems; (c) recognize volume as additive, and find the volume of a solid made of two non-overlapping boxes by adding their volumes.

**In the bank today:** `math-5-volume` gives three edges and asks for the volume (part b only). One hand-written question uses the area of the base.

**Skills:**

- `math-5-volume-cubes` (V39): parts a and c, on the cubes figure.
- `math-5-volume` keeps its stored questions and gets three families for parts b and c (v1.67.0).

**In scope:**

- Whole-number edges only, as the standard says.
- Contexts in their own units and sizes: a cereal box in inches, a crate in feet, a jewelry box in centimeters, a shipping container in meters (our choice). Volumes stay within 10,000.
- Two boxes side by side or stacked; a tower's top box fits on its bottom box, and a pool's deep part is deeper than its shallow part.

**Item families:**

- **Layers** (`math-5-volume-cubes`, multiple choice, DOK 2). "This box is built from unit cubes. Which expression gives its volume in cubic units?" The right choice is 4 × 3 × 5 or 12 × 5.
- **Two boxes** (`math-5-volume-cubes`, fill-in, DOK 2). Two boxes of cubes drawn side by side: "What is its volume, in cubic centimeters?"
- **Base times height** (`math-5-volume`, fill-in, DOK 1). "A cereal box has a base with an area of 24 square inches. It is 10 inches tall. What is its volume, in cubic inches?", and the height from the volume and the base.
- **Missing edge** (`math-5-volume`, fill-in, DOK 2). "A brick is 6 inches long and 5 inches wide. Its volume is 120 cubic inches. How tall is it, in inches?"
- **Two parts** (`math-5-volume`, fill-in, DOK 2). "A building has two parts, each shaped like a box…"

**Misconceptions → wrong options:**

- Adding the edges (4 + 3 + 5).
- One layer only (4 × 3).
- Adding the layers on instead of multiplying (12 + 5).
- Counting the front and the side, layer by layer ((4 + 3) × 5).
- Multiplying all six edges of two boxes together, or only one box.

**Visuals:** **essential** for parts a and c on cubes; none needed for the formula problems.

**Example (fill-in):**

- Prompt: This shape is made of two boxes packed with 1-centimeter cubes. What is its volume, in cubic centimeters?
- Figure: A shape made of two boxes of cubes, side by side, with their fronts lined up. The left box is 2 cubes long, 2 cubes wide and 2 cubes tall. The right box is 3 cubes long, 2 cubes wide and 5 cubes tall.
- Answer: 38
- Explanation: Find the volume of each box, then add them. The left box is 2 × 2 × 2 = 8. The right box is 3 × 2 × 5 = 30. Together: 8 + 30 = 38 cubic centimeters.
- Hint: Find the volume of each box first.

**Review:** not reviewed. Reviewer: — Date: —
