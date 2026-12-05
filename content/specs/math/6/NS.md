# Grade 6 math — The Number System (NS), clusters B and C

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.** Covers 6.NS.B.2–B.4 (computation, since v1.72.0), 6.NS.C.5–C.6 and 6.NS.C.8 (the four quadrants, with batch 2). 6.NS.C.7 (ordering and absolute value) belongs to `math-6-absolute-value`.

Grade boundary: adding and subtracting signed numbers is 7.NS.A.1 (`math-7-add-subtract-rational`). Grade 6 is about what the signs mean and where the numbers sit.

## 6.NS.B.2 — Dividing multi-digit numbers

**Standard (CCSS, verbatim):**

> Fluently divide multi-digit numbers using the standard algorithm.

**In the bank today:** no skill. Grade 5 (5.NBT.B.6, `math-5-divide-two-digit`) divides up to four digits by two with strategies.

**Skills:**

- `math-6-long-division` (new, V44, v1.72.0): three runtime families in `apps/api/src/families/math-6-number-system.ts`.

**In scope:**

- Dividends from 1,000 to 99,999; divisors of 2 or 3 digits (our choice).
- Remainders, in stories that say what they mean.

**Out of scope:**

- Decimal quotients of whole numbers (6.NS.B.3 covers decimal division).

**Item families:**

- **Quotient** (fill-in, DOK 1). "8,712 ÷ 24 = ?", with no 0 digit in the quotient. The explanation walks the algorithm: "24 goes into 87 3 times, leaving 15. Bring down the 1 to make 151. …"
- **Zero in the quotient** (multiple choice, DOK 1). "9,633 ÷ 19 = ?" → 507, with a quotient like 507 or 4,807.
- **Remainder in a story** (fill-in, DOK 2). Round up ("How many trips?"), drop it ("How many boxes can it fill completely?"), give it ("How many are left over?"), or none ("How many dollars does each class get?").

**Misconceptions → wrong options:** the quotient's 0 left out (57 for 507), written at the end (570), or one 0 too many (5,070). In stories: answering with the quotient when the remainder still needs a trip.

**Visuals:** None.

**Example (multiple choice):**

- Prompt: 26,790 ÷ 38 = ?
- Options: 705 (correct) · 75 · 750 · 7,050
- Explanation: 38 goes into 267 7 times, leaving 1. Bring down the 9 to make 19. 38 goes into 19 0 times, leaving 19. Bring down the 0 to make 190. 38 goes into 190 5 times, leaving 0. So 26,790 ÷ 38 = 705.
- Hint: Each time you bring down a digit, write a digit in the quotient, even when it is 0.

## 6.NS.B.3 — Operations with multi-digit decimals

**Standard (CCSS, verbatim):**

> Fluently add, subtract, multiply, and divide multi-digit decimals using the standard algorithm for each operation.

**In the bank today:** no skill. Grade 5 (5.NBT.B.7, `math-5-decimals-operations`) works to hundredths with models.

**Skills:**

- `math-6-decimal-operations` (new, V44): three families in `math-6-number-system.ts`.

**In scope:**

- Adding and subtracting numbers with different numbers of places, to thousandths.
- Multiplying a number with 1 or 2 places by one with 1 or 2 places.
- Dividing by a divisor with 1 or 2 places, with a whole or one-place quotient.

**Out of scope:** repeating decimals and rounded quotients (our choice).

**Item families:** add or subtract, multiply, and divide, all multiple choice (DOK 1). Answers are decimals, so they are multiple choice: fill-in grading is an exact match and can't accept 0.5, .5 and 0.50 alike.

**Misconceptions → wrong options:**

- Adding or subtracting: lining up the last digits instead of the decimal points (8.34 + 75.8 → 15.92).
- Multiplying and dividing: the point one or two places off, from counting the decimal places wrong, or moving the point in only one number.

**Visuals:** None.

**Example (multiple choice):**

- Prompt: 37.3 + 60.044 = ?
- Options: 97.344 (correct) · 60.417 · 9.7344 · 973.44
- Explanation: Line up the decimal points, writing zeros where a number has fewer places: 37.300 + 60.044. Then add place by place: 37.3 + 60.044 = 97.344.
- Hint: Line up the decimal points, not the last digits.

## 6.NS.B.4 — Greatest common factor and least common multiple

**Standard (CCSS, verbatim):**

> Find the greatest common factor of two whole numbers less than or equal to 100 and the least common multiple of two whole numbers less than or equal to 12. Use the distributive property to express a sum of two whole numbers 1-100 with a common factor as a multiple of a sum of two whole numbers with no common factor. For example, express 36 + 8 as 4 (9 + 2).

**In the bank today:** no skill. Grade 4 (`math-4-factors-multiples`) finds factor pairs.

**Skills:**

- `math-6-gcf-lcm` (new, V44): four families in `math-6-number-system.ts`.

**In scope:** the official limits: greatest common factors of numbers up to 100, least common multiples of numbers up to 12.

**Item families:**

- **Greatest common factor** (fill-in, DOK 1). One pair in eight has a greatest common factor of 1.
- **Least common multiple** (fill-in, DOK 1).
- **Distributive property** (multiple choice, DOK 2). "Use the greatest common factor of 36 and 8 to write 36 + 8 as a product." → 4(9 + 2).
- **Word problems** (fill-in, DOK 2). Identical gift bags or bunches (greatest common factor); hot dogs and buns, blinking lights and watering days (least common multiple).

**Misconceptions → wrong options:**

- A common factor that isn't the greatest: 2(18 + 4). It's worth the same, so the prompt asks for the greatest.
- Dividing only one number: 4(9 + 8).
- Multiplying inside the parentheses, or adding the factor on: 4(9 × 2), 4 + (9 + 2).
- In word problems, using the factor when a multiple is wanted, or the other way around. The hint asks which one it is.

**Visuals:** None.

**Example (multiple choice):**

- Prompt: Use the greatest common factor of 45 and 35 to write 45 + 35 as a product. Which is it?
- Options: 5(9 + 7) (correct) · 5 + (9 + 7) · 5(9 × 7) · 5(9 + 35)
- Explanation: The greatest common factor of 45 and 35 is 5. 45 = 5 × 9 and 35 = 5 × 7, so 45 + 35 = 5(9 + 7). 9 and 7 have no common factor but 1.
- Hint: What is the greatest number that divides both 45 and 35?

## 6.NS.C.5 — Signed numbers in context

**Standard (CCSS, verbatim):**

> Understand that positive and negative numbers are used together to describe quantities having opposite directions or values (e.g., temperature above/below zero, elevation above/below sea level, credits/debits, positive/negative electric charge); use positive and negative numbers to represent quantities in real-world contexts, explaining the meaning of 0 in each situation.

**In the bank today:** `math-6-negative-numbers`: 298 generated questions, plus 6 hand-written. 90 of the generated ones are situations in 5 contexts (diver and gull, temperature, deposits and withdrawals, yards gained and lost, elevation). Before v1.53.1, all 578 generated items were integer addition and subtraction, which is grade 7. 14 of them had also blocked identical grade-7 prompts.

**Skills:**

- Keep `math-6-negative-numbers` (tagged 6.NS.C.5 and 6.NS.C.6).

**In scope:**

- Integers in everyday contexts, with one quantity on each side of 0.

**Out of scope:**

- Computing a change between them (grade 7).

**Item families:**

- Situation → integer for one of two quantities (multiple choice, DOK 1).
- What 0 means in a situation (multiple choice, DOK 2). Not built yet.

**Misconceptions → wrong options:**

- Drops the sign: "12 meters below" → 12.
- Uses the other quantity in the situation.
- Gives a withdrawal or loss as positive because it's "an amount".

**Visuals:** None needed; a vertical number line would help.

**Example (multiple choice):**

- Prompt: A diver is 12 meters below the surface of a lake. A gull flies 5 meters above the surface. Which integer represents the diver's position?
- Options: -12 (correct) · 12 · 5 · -5
- Explanation: The surface is 0, and below it is the negative direction, so 12 meters below is -12.
- Hint: What does 0 stand for here?

## 6.NS.C.6 — Number line and coordinate plane with negatives

**Standard (CCSS, verbatim):**

> Understand a rational number as a point on the number line. Extend number line diagrams and coordinate axes familiar from previous grades to represent points on the line and in the plane with negative number coordinates.
>
> a. Recognize opposite signs of numbers as indicating locations on opposite sides of 0 on the number line; recognize that the opposite of the opposite of a number is the number itself, e.g., -(-3) = 3, and that 0 is its own opposite.
>
> b. Understand signs of numbers in ordered pairs as indicating locations in quadrants of the coordinate plane; recognize that when two ordered pairs differ only by signs, the locations of the points are related by reflections across one or both axes.
>
> c. Find and position integers and other rational numbers on a horizontal or vertical number line diagram; find and position pairs of integers and other rational numbers on a coordinate plane.

**In the bank today:** `math-6-negative-numbers`, generated:

- (a) 20 opposites and 12 opposites of opposites;
- (b) 68 quadrant items (moved from grade 5), 10 axis items and 44 reflections;
- (c) 54 "place the point" items.

**In scope:**

- Integers from -30 to 30 for opposites (our choice).
- Coordinates from -10 to 10 (our choice).

**Out of scope:**

- Distances between points (6.NS.C.8).
- Non-integer rationals, until a number-line figure family covers them.

**Item families:**

- Opposite of a number (multiple choice, DOK 1).
- Opposite of an opposite (multiple choice, DOK 1).
- Quadrant from the signs (multiple choice, DOK 1).
- Axis of a point with a 0 coordinate (multiple choice, DOK 2).
- Reflection across an axis → image (multiple choice, DOK 2).
- Directions from the origin → coordinates (multiple choice, DOK 1).

**Misconceptions → wrong options:**

- Confuses the opposite with the reciprocal: 1/5 or -1/5 for the opposite of -5.
- Reads -(-n) as "more negative" (-n or -2n), or as cancelling to 0.
- Reflects across the wrong axis, or flips both signs.
- Swaps the coordinates.
- Gets one sign wrong: left as positive, or below as positive.

**Visuals:** A number line and a four-quadrant grid. Text-only is acceptable until a grid figure exists.

**Example (multiple choice):**

- Prompt: The point (3, 5) is reflected across the x-axis. What are the coordinates of its reflection?
- Options: (3, -5) (correct) · (-3, 5) · (-3, -5) · (5, 3)
- Explanation: Reflecting across the x-axis keeps the x-coordinate and changes the sign of the y-coordinate, so (3, 5) becomes (3, -5).
- Hint: Which coordinate tells you the distance from the x-axis?

**Review:** none yet.

## 6.NS.C.8 — Points and distances in all four quadrants

**Standard (CCSS, verbatim):**

> Solve real-world and mathematical problems by graphing points in all four quadrants of the coordinate plane. Include use of coordinates and absolute value to find distances between points with the same first coordinate or the same second coordinate.

**In the bank today:** no skill. `math-6-negative-numbers` names quadrants and reflections in text (6.NS.C.6).

**Skills:**

- `math-6-coordinate-plane` (new, V47): four runtime families in `apps/api/src/families/math-6-geometry.ts`, each drawn on the coordinate-grid figure in four quadrants.

**In scope:**

- A plane from −8 to 8 on each axis, with every other gridline numbered (our choice).
- Points from −7 to 7, kept off the axis numbers and away from the edges, so every letter can be read.

**Item families:**

- **Read a point** (multiple choice, DOK 1). At least one coordinate is negative.
- **Find a point** (multiple choice, DOK 1). "Which point is at (−3, 5)?", next to its reflections across each axis and its coordinates swapped.
- **Distance** (fill-in, DOK 2). Two points that share a coordinate, on the same side of an axis or on opposite sides.
- **Distance in a story** (fill-in, DOK 2). A town or park map, a diver and a bird either side of a lake's surface, an elevator going below ground. Always on opposite sides, where adding the absolute values is what's needed.

**Misconceptions → wrong options:**

- A sign dropped or changed: (3, 7) for (3, −7).
- The coordinates swapped.
- For distances, subtracting the absolute values when the points are on opposite sides (fill-in, so the explanation shows both cases).

**Visuals:** the coordinate-grid figure with `from: −8` on both axes. Its description gives each point's coordinates with real minus signs.

**Example (fill-in):**

- Prompt: The x-axis is the surface of a lake, and each square is 1 meter. Point W is a diver and point Q is a bird. How many meters apart are they?
- Answer: 11
- Explanation: Point W is 7 units below the x-axis, and point Q is 4 units above the x-axis. They are on opposite sides, so add the distances: |−7| + |4| = 7 + 4 = 11. That is 11 meters.
- Hint: The points are on opposite sides of an axis. How far is each one from it?
