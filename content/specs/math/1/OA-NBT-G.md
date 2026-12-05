# Grade 1 math — operations, tens and composing shapes

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All seven skills are runtime families, created by migration V40. The number skills are in `apps/api/src/families/math-1-operations.ts` and composing shapes in `math-1-compose.ts`. Subtraction uses "−". Every answer can be worked out from the words, the equation or the drawing.

## 1.OA.A.2 — Add three numbers

> Solve word problems that call for addition of three whole numbers whose sum is less than or equal to 20, e.g., by using objects, drawings, and equations with a symbol for the unknown number to represent the problem.

**Skill:** `math-1-add-three`. **In scope:** three addends from 1 to 9, with a sum up to 20.

- **Story** (multiple choice, DOK 1). "Max has 7 green stickers, 1 red sticker and 5 blue stickers. How many stickers does Max have in all?" The colors have one syllable each, to keep the reading easy.
- **Which equation** (multiple choice, DOK 2). "Ana finds 7 marbles, then 1 more, then 5 more. Which equation shows how many marbles Ana finds in all?" The answer is 7 + 1 + 5 = ?.

**Misconceptions → wrong options:** adding only two of the groups; subtracting the last group; adding one group twice.

## 1.OA.B.3 — Add in any order

> Apply properties of operations as strategies to add and subtract. Examples: If 8 + 3 = 11 is known, then 3 + 8 = 11 is also known. (Commutative property of addition.) To add 2 + 6 + 4, the second two numbers can be added to make a ten, so 2 + 6 + 4 = 2 + 10 = 12. (Associative property of addition.)

**Skill:** `math-1-add-properties`.

- **Turn-around** (multiple choice, DOK 1). "7 + 5 = 12. What is 5 + 7?"
- **Make a ten first** (multiple choice, DOK 2). "Which is the same as 2 + 6 + 4?" The answer is 2 + 10. Every wrong choice has a different value, so the one equal sum is the one that makes the ten.

**Misconceptions → wrong options:** thinking a turn-around changes the sum (one off); subtracting the two numbers; adding the wrong pair first.

## 1.OA.B.4 — Subtract by thinking addition

> Understand subtraction as an unknown-addend problem. For example, subtract 10 - 8 by finding the number that makes 10 when added to 8.

**Skill:** `math-1-subtract-think-add`.

- **Missing addend** (multiple choice, DOK 1). "Think addition to find 13 − 7. What number makes 7 + ? = 13 true?"
- **Which fact** (multiple choice, DOK 2). "Which addition fact helps you find 13 − 7?" The wrong choices are true facts that don't help, because none of them makes 13.

**Misconceptions → wrong options:** adding the two numbers (13 + 7); giving the total or the number subtracted.

## 1.OA.C.5 — Count on and count back

> Relate counting to addition and subtraction (e.g., by counting on 2 to add 2).

**Skill:** `math-1-count-on`. **In scope:** counting on or back by 1 to 4, within 20.

- **Count on** (multiple choice, DOK 1). "Count on to add 13 + 2. Start at 13. What number do you stop on?"
- **Count back** (multiple choice, DOK 1). The same, subtracting.
- **Which count** (multiple choice, DOK 2). "Zoe counts on to add 5 + 4. Which numbers does Zoe say after 5?"

**Misconceptions → wrong options:** counting the start number (one short); counting the wrong way; skip-counting by 2.

## 1.OA.D.8 — Find the missing number

> Determine the unknown whole number in an addition or subtraction equation relating three whole numbers. For example, determine the unknown number that makes the equation true in each of the equations 8 + ? = 11, 5 = _ - 3, 6 + 6 = _.

**Skill:** `math-1-find-unknown`. **In scope:** all three numbers from 0 to 20, with the unknown in any of the five places.

- **Addition** (fill-in, DOK 1): "8 + ? = 11", "? + 3 = 11", "11 = 8 + ?", "11 = ? + 3", "6 + 6 = ?".
- **Subtraction** (fill-in, DOK 1): "11 − 3 = ?", "11 − ? = 8", "? − 3 = 8", "8 = 11 − ?", "5 = ? − 3".

## 1.NBT.C.6 — Subtract tens

> Subtract multiples of 10 in the range 10-90 from multiples of 10 in the range 10-90 (positive or zero differences), using concrete models or drawings and strategies based on place value, properties of operations, and/or the relationship between addition and subtraction; relate the strategy to a written method and explain the reasoning used.

**Skill:** `math-1-subtract-tens`.

- **Equation** (multiple choice, DOK 1). "70 − 30 = ?" or "70 − ? = 40". Zero differences are included.
- **Tens** (multiple choice, DOK 1). "7 tens take away 3 tens is how many tens? 70 − 30 = ? tens".
- **Which fact** (multiple choice, DOK 2). "Which addition fact helps you find 70 − 30?"

**Misconceptions → wrong options:** answering in tens when ones are asked for (4 for 40), and the reverse; adding instead of subtracting; ten off.

## 1.G.A.2 — Make shapes from shapes

> Compose two-dimensional shapes (rectangles, squares, trapezoids, triangles, half-circles, and quarter-circles) or three-dimensional shapes (cubes, right rectangular prisms, right circular cones, and right circular cylinders) to create a composite shape, and compose new shapes from the composite shape.

**Skill:** `math-1-compose-shapes`, on the `polygons` figure drawn `together`.

**In scope:**

- Twelve composite shapes from squares, rectangles, triangles and trapezoids, with the parts often of different kinds, each turned four ways.
- The wholes are squares, rectangles, triangles, trapezoids and hexagons.

**Out of scope:**

- Half-circles and quarter-circles: the figure draws only straight sides.
- Three-dimensional shapes.

**Item families:**

- **What shape** (multiple choice, DOK 2). "Two triangles and a square touch side to side. What big shape do they make?"
- **Which parts** (multiple choice, DOK 2). "This shape is made of 3 parts. Which parts are they?" The wrong choices are other mixes of the same number of parts, about as long as the answer.
- **How many** (multiple choice, DOK 1). "Look at the shape. How many triangles are in it?" These shapes always mix kinds of parts.

**One true answer:** a square is a rectangle, and both are trapezoids by the inclusive definition. So:

- the families never offer two of those names against each other;
- "which parts" never offers a wrong mix that names the parts another true way;
- "how many" never asks for a kind another part could also be called.

**Description for screen readers:** each part by its sides, such as "a part with 3 sides" or "a part with 4 equal sides and square corners". This lets a child who can't see it work out the kinds, without the answer being read out.

**Judging:** the tests and the e2e helper name every part, and the outline, from their corners: square corners, equal sides and parallel sides.

**Review:** not reviewed. Reviewer: — Date: —
