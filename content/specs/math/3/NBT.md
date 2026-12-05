# Grade 3 math — Number & Operations in Base Ten (NBT)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.**

## 3.NBT.A.1 — Rounding to the nearest 10 or 100

**Standard (CCSS, verbatim):**

> Use place value understanding to round whole numbers to the nearest 10 or 100.

**In the bank today:** `math-3-round-numbers`: 288 questions, all one template ("Round N to the nearest N.").

**Skills:**

- Keep; add families, and include numbers that cross a hundred (e.g. 95 or 995 to the nearest ten).

**In scope:**

- Whole numbers within 1000 (our choice, matching 3.NBT.A.2's range).

**Out of scope:**

- Rounding to the nearest thousand.

**Item families:**

- Round to 10 or 100 (multiple choice, DOK 1).
- Which numbers round to 350? (multi-select, DOK 2).

**Misconceptions → wrong options:**

- Rounds down at a 5 (345 → 340).
- Rounds to the wrong place (345 → 300 for "nearest ten").
- Truncates instead of rounding.
- Changes the tens digit but keeps the ones (345 → 355).

**Visuals:** Optional: a number line between the two candidates.

**Example (multiple choice):**

- Prompt: Round 345 to the nearest ten.
- Options: 350 (correct) · 340 · 300 · 355
- Explanation: 345 is exactly halfway between 340 and 350, and halfway rounds up, so 345 rounds to 350.
- Hint: Look at the ones digit.

**Review:** not reviewed. Reviewer: — Date: —

## 3.NBT.A.2 — Add and subtract within 1000

**Standard (CCSS, verbatim):**

> Fluently add and subtract within 1000 using strategies and algorithms based on place value, properties of operations, and/or the relationship between addition and subtraction.

**In the bank today:** `math-3-add-within-1000` and `math-3-subtract-within-1000` (V23, v1.48.0): three runtime families each, in `apps/api/src/families/math-3-add-subtract-1000.ts`.

**Skills:**

- `math-3-add-within-1000` (new)
- `math-3-subtract-within-1000` (new)

**In scope:**

- Within 1000, with and without regrouping, including across zeros (400 − 167).

**Out of scope:**

- Sums or differences above 1000.

**Item families:**

- Compute (fill-in, DOK 1). Generated, with sub-families for no regrouping, one regroup, two regroups, and across zero. Each kind is equally likely, with three-digit numbers and sums within 999. The explanation works the column method in words.
- Multiple-choice versions whose wrong options are computed from named mistakes (DOK 1).
  - **Subtraction:** problems that regroup at least once, and whose sum stays within 1000, so "adds instead" can be offered.
  - **Addition:** sums that regroup twice, with the tens making 10 or more on their own. Then forgetting the regrouped ten, the hundred, or both gives three different wrong answers (10, 100 and 110 too small).
- Check with the inverse operation: is 523 − 278 = 355 right? (multiple choice, DOK 2). The student is told someone's answer, which is right half the time and otherwise one of the named mistakes, and picks "Yes/No" with a calculation.
  - The right calculation undoes the operation on that answer.
  - The other calculation uses the two given numbers, the misconception of doing the wrong inverse.

**Misconceptions → wrong options:**

- Subtracts the smaller digit from the larger in each place (523 − 278 → 355).
- Forgets the regrouped ten or hundred.
- Adds when it should subtract.
- In addition, forgets a regrouped ten or hundred (278 + 145 → 413, 323 or 313).

**Visuals:** None needed.

**Example (fill-in (number)):**

- Prompt: 523 − 278 = ?
- Answer: Accepted: 245 (as multiple choice: 355 from smaller-from-larger, 801 from adding, 345 from not reducing the hundreds after regrouping)
- Explanation: Regroup: 523 is 4 hundreds, 11 tens and 13 ones. 13 − 8 = 5, 11 − 7 = 4 and 4 − 2 = 2, so 245.
- Hint: Can you take 8 ones from 3 ones? Regroup a ten.

**Review:** not reviewed. Reviewer: — Date: —

## 3.NBT.A.3 — One-digit × multiples of 10

**Standard (CCSS, verbatim):**

> Multiply one-digit whole numbers by multiples of 10 in the range 10-90 (e.g., 9 × 80, 5 × 60) using strategies based on place value and properties of operations.

**In the bank today:** `math-3-multiply-multiples-10`: 73 questions; 72 are one template ("N × N = ?"), and none uses × 10, though the standard's range is 10–90.

**Skills:**

- Keep; expand with a runtime family.

**In scope:**

- 1–9 × 10–90.

**Out of scope:**

- Multiples of 100.

**Item families:**

- a × b0 (fill-in, DOK 1).
- Explain with tens: 9 × 8 tens = 72 tens (multiple choice, DOK 2).

**Misconceptions → wrong options:**

- Drops the zero (9 × 80 = 72).
- Adds a zero to each factor (9 × 80 = 7200).
- Adds instead of multiplying (9 + 80 = 89).

**Visuals:** Optional: base-ten blocks.

**Example (multiple choice):**

- Prompt: 9 × 80 = ?
- Options: 720 (correct) · 72 · 7,200 · 89
- Explanation: 9 × 8 tens = 72 tens, and 72 tens is 720.
- Hint: Think of 80 as 8 tens.

**Review:** not reviewed. Reviewer: — Date: —

---

Standard text: Common Core State Standards © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
