# Grade 3 math — Number & Operations—Fractions (NF)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.**

Official limit for this domain: "Grade 3 expectations in this domain are limited to fractions with denominators 2, 3, 4, 6, and 8."

## 3.NF.A.1 — Unit fractions and a/b

**Standard (CCSS, verbatim):**

> Understand a fraction 1/b as the quantity formed by 1 part when a whole is partitioned into b equal parts; understand a fraction a/b as the quantity formed by a parts of size 1/b.

**In the bank today:** `math-3-fractions-unit`: 35 questions in 7 prompt patterns, all text only; 15 of the 35 use denominators outside 2, 3, 4, 6 and 8. Since v1.59.2 it has 23, all within the list: the generator was pruned, and its wrong choice 1/(b+1) became the flipped b/1.

**Skills:**

- Keep, pruned to the grade-3 denominators; expand to a/b, and add fraction models once visuals exist.

**In scope:**

- Denominators 2, 3, 4, 6 and 8.
- Equal parts of a whole; a/b as a parts of size 1/b.

**Out of scope:**

- Other denominators.
- Arithmetic with mixed numbers (grade 4).

**Item families:**

- Situation → fraction (multiple choice, DOK 1).
- Model → fraction, once visuals exist (multiple choice, DOK 1).
- What does a/b mean? (multiple choice, DOK 2).

**Misconceptions → wrong options:**

- Writes the parts the other way round (8/3).
- Uses part over other part (3/5: eaten over not eaten).
- Names the unshaded part (5/8).
- Accepts unequal parts as fractions.

**Visuals:** Fraction models (circles, bars). Needs visual support.

**Example (multiple choice):**

- Prompt: A pizza is cut into 8 equal slices. Ana eats 3 slices. What fraction of the pizza did she eat?
- Options: 3/8 (correct) · 8/3 · 3/5 · 5/8
- Explanation: The whole pizza has 8 equal parts, and Ana ate 3 of them, so she ate 3/8.
- Hint: How many equal slices make the whole pizza?

**Review:** not reviewed. Reviewer: — Date: —

## 3.NF.A.2 — Fractions on a number line

**Standard (CCSS, verbatim):**

> Understand a fraction as a number on the number line; represent fractions on a number line diagram.
>
> - **A.** Represent a fraction 1/b on a number line diagram by defining the interval from 0 to 1 as the whole and partitioning it into b equal parts. Recognize that each part has size 1/b and that the endpoint of the part based at 0 locates the number 1/b on the number line.
> - **B.** Represent a fraction a/b on a number line diagram by marking off a lengths 1/b from 0. Recognize that the resulting interval has size a/b and that its endpoint locates the number a/b on the number line.

**In the bank today:** `math-3-fractions-number-line` (V25, v1.50.0): three runtime families in `apps/api/src/families/math-3-fractions-number-line.ts`. These are the first questions with a figure: the number line is sent as data (`prompt.figure`) and drawn by the browser.

**Skills:**

- `math-3-fractions-number-line` (new)

**In scope:**

- The interval from 0 to 1 split into b equal parts; locating 1/b and a/b; denominators 2, 3, 4, 6 and 8.
- Fractions greater than 1 too (5/4 is five jumps of 1/4): the grade-3 introduction says students "use fractions to represent numbers equal to, less than, and greater than one."

**Out of scope:**

- Denominators other than 2, 3, 4, 6 and 8.

**Item families:**

- Point → fraction (multiple choice, DOK 1). "What fraction is at point P?" One point on a line from 0 to 1 or 0 to 2, never on a whole number.
- Fraction → which point (multiple choice, DOK 1). Four points; the wrong ones sit where the misconceptions land first (one part short, one part too far, one part from 0). The lines have 6–12 parts, so four points fit without crowding.
- Jumps of 1/b from 0 (multiple choice, DOK 2). It's the text version, now with the plain line drawn as well.
- **Lines:** denominators 2, 3, 4, 6 and 8, to 1 or to 2 (fractions greater than 1), up to 16 parts. The points are P, Q, R and S, not A–D, because the answer tiles are lettered A–D.

**Misconceptions → wrong options:**

- Counts tick marks instead of intervals: 5 marks, so the parts are fifths.
- Starts counting at the first tick instead of at 0.
- Names the size of one part instead of the point reached (1/4).
- Writes the fraction upside down (4/3).

**Visuals:** A number line is essential. Needs visual support with a text description for read-aloud.

**Example (multiple choice (text version)):**

- Prompt: A number line from 0 to 1 is split into 4 equal parts. Starting at 0, you jump 3 parts. Where do you land?
- Options: 3/4 (correct) · 3/5 · 1/4 · 4/3
- Explanation: Each part is 1/4 of the distance from 0 to 1, so three jumps of 1/4 land on 3/4.
- Hint: How big is one part?

**Review:** not reviewed. Reviewer: — Date: —

## 3.NF.A.3 — Equivalent fractions and comparing

**Standard (CCSS, verbatim):**

> Explain equivalence of fractions in special cases, and compare fractions by reasoning about their size.
>
> - **A.** Understand two fractions as equivalent (equal) if they are the same size, or the same point on a number line.
> - **B.** Recognize and generate simple equivalent fractions, e.g., 1/2 = 2/4, 4/6 = 2/3. Explain why the fractions are equivalent, e.g., by using a visual fraction model.
> - **C.** Express whole numbers as fractions, and recognize fractions that are equivalent to whole numbers. Examples: Express 3 in the form 3 = 3/1; recognize that 6/1 = 6; locate 4/4 and 1 at the same point of a number line diagram.
> - **D.** Compare two fractions with the same numerator or the same denominator by reasoning about their size. Recognize that comparisons are valid only when the two fractions refer to the same whole. Record the results of comparisons with the symbols >, =, or <, and justify the conclusions, e.g., by using a visual fraction model.

**In the bank today:** `math-3-fractions-compare`: 152 questions; 150 are one template ("Which fraction is greater: N/N or N/N?"), 107 use denominators outside 2, 3, 4, 6 and 8, and 1 asks for an equivalent fraction (3.NF.A.3.B). Since v1.59.2 it has 59, all within the list: 35 with the same denominator and 21 with the same numerator, generated. They alternate which fraction comes first and whether the greater or the lesser is asked for, because before, the answer was always the second fraction or always the first.

**Skills:**

- `math-3-fractions-equivalent` (new): 3.NF.A.3.A–C
- Keep `math-3-fractions-compare` for 3.NF.A.3.D, pruned to the grade-3 denominators.

**In scope:**

- Simple equivalents (1/2 = 2/4, 4/6 = 2/3).
- Whole numbers as fractions (3 = 3/1, 4/4 = 1).
- Comparing fractions with the same numerator or the same denominator, of the same whole.

**Out of scope:**

- Comparing with different numerators and different denominators (grade 4).

**Item families:**

- Which fraction is equal to … (multiple choice, DOK 1).
- Whole number ↔ fraction (fill-in, DOK 1).
- Compare with >, < or = (multiple choice, DOK 1).
- Why is 1/3 > 1/6? (multiple choice, DOK 3).

**Misconceptions → wrong options:**

- Thinks a larger denominator means a larger fraction (1/6 > 1/3).
- Compares numerators only, ignoring the denominators.
- Compares fractions of different wholes.
- Thinks all unit fractions are equal because each is "one piece".
- Ignores that the wholes are the same size, so thinks the comparison can't be made.

**Visuals:** Fraction bars help but aren't required.

**Example (multiple choice):**

- Prompt: Two same-size pizzas: one is cut into 3 equal slices, the other into 6. Which is more pizza: 1/3 of the first or 1/6 of the second?
- Options: 1/3 (correct) · 1/6 · They are the same · You can't tell
- Explanation: The same pizza cut into fewer slices has bigger slices, so 1/3 is more than 1/6.
- Hint: Which pizza has bigger slices?

**Review:** not reviewed. Reviewer: — Date: —

---

Standard text: Common Core State Standards © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
