# Grade 2 math — adding four numbers, strategies, two units and line plots

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All four skills are runtime families in `apps/api/src/families/math-2-batch.ts`, created by migration V41.

## 2.NBT.B.6 — Add up to four numbers

> Add up to four two-digit numbers using strategies based on place value and properties of operations.

**Skill:** `math-2-add-four`. **In scope:** three numbers from 10 to 65, or four from 10 to 49, so sums stay under 200 (our choice).

- **Add** (fill-in, DOK 1). "23 + 41 + 15 + 12 = ?"
- **Story** (multiple choice, DOK 1). "Noah has 11 shells, Eva has 28, Kai has 12 and Max has 40. How many shells do they have in all?"

**Explanation:** add the tens, then the ones, then both.

**Misconceptions → wrong options:** losing the ten made by the ones; leaving one number out; ten off.

## 2.NBT.B.9 — Why strategies work

> Explain why addition and subtraction strategies work, using place value and the properties of operations.

**Skill:** `math-2-explain-strategies`.

- **Tens and ones** (multiple choice, DOK 2). "Which shows how to add 47 + 36 with tens and ones?" Every choice starts with the same true steps, "40 + 30 = 70 and 7 + 6 = 13", then ends differently:
  - 70 + 13 = 83 (right);
  - 70 + 3 = 73 (the new ten lost);
  - 70 − 13 = 57 (subtracted);
  - 7 + 13 = 20 (tens read as ones).
- **Why it works** (multiple choice, DOK 3). "Kai adds 16 + 45. Kai thinks 16 + 4 = 20, then 20 + 41 = 61. Why does this work?" The right choice says 45 was split into 4 and 41.
- **Check subtraction** (multiple choice, DOK 2). "Kai says 32 − 15 = 17. Which addition checks the answer?"

## 2.MD.A.2 — Measure with two units

> Measure the length of an object twice, using length units of different lengths for the two measurements; describe how the two measurements relate to the size of the unit chosen.

**Skill:** `math-2-measure-two-units`. **In scope:** cubes, paper clips, crayons and pencils, paired so that one fits a whole number of times in the other.

- **More or fewer** (multiple choice, DOK 2). "Ana measures a shelf with crayons and counts 14. Then Ana measures it with pencils, which are longer. Will Ana count more or fewer pencils?"
- **Which unit** (multiple choice, DOK 2). "A table is 10 crayons long. It is also 5 pencils long. Which unit is longer?"

**Misconceptions → wrong options:** a longer unit means a bigger count; the count stays the same; the thing itself changed.

## 2.MD.D.9 — Line plots of lengths

> Generate measurement data by measuring lengths of several objects to the nearest whole unit, or by making repeated measurements of the same object. Show the measurements by making a line plot, where the horizontal scale is marked off in whole-number units.

**Skill:** `math-2-line-plots`, on the `line-plot` figure with `parts` 1.

**In scope:** four or five lengths of pencils, crayons, leaves, ribbons or shoes, with 1 to 5 Xs each. The counts are all different, so one length is the most common.

**Item families** (all multiple choice):
- "How many pencils are 6 inches long?"
- "How many were measured in all?"
- "Which length did the most have?"
- "How many more are 6 inches long than 10 inches long?"

**Misconceptions → wrong options:**
- reading the next stack;
- counting stacks instead of Xs;
- adding instead of subtracting.

**Out of scope:** making the line plot, which needs dragging Xs onto the line.

**Review:** not reviewed. Reviewer: — Date: —

## 2.MD.B.6 — Number lines

> Represent whole numbers as lengths from 0 on a number line diagram with equally spaced points corresponding to the numbers 0, 1, 2, ..., and represent whole-number sums and differences within 100 on a number line diagram.

**Skill:** `math-2-number-line` (V42, v1.70.0), runtime families in `apps/api/src/families/math-2-number-line.ts`.

**Figure:** the `number-line` figure with `unit` set. Without it the figure is a fraction line, as in grade 3, and those questions are unchanged. Two scales:
- 0 to 20, a mark for every 1, numbered every 5;
- 0 to 100, a mark for every 10, numbered every 20.

The numbers are spaced so they read at 320px.

**Item families** (all multiple choice):

- **Read a point** (DOK 1). "What number is at point C?" The point always sits on a mark with no number under it, so it has to be counted from one.
- **Jump** (DOK 1). "Start at point A. Jump forward 30. What number do you land on?" Or back.
- **Distance** (DOK 2). "How far is it from point B to point E?"

**Misconceptions → wrong options:**
- counting marks as ones on the line marked in tens (3 for 30);
- one mark off;
- jumping the wrong way;
- reading only the second point;
- adding the two points.

**Review:** not reviewed. Reviewer: — Date: —
