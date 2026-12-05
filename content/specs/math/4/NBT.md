# Grade 4 math — Number & Operations in Base Ten (NBT)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

Official limit for this domain: "Grade 4 expectations in this domain are limited to whole numbers less than or equal to 1,000,000."

## 4.NBT.A.1 — A digit is worth ten times as much one place to the left

**Standard (CCSS, verbatim):**

> Recognize that in a multi-digit whole number, a digit in one place represents ten times what it represents in the place to its right. For example, recognize that 700 ÷ 70 = 10 by applying concepts of place value and division.

**In the bank today:** no skill. `math-4-round-compare` (606 questions, 4.NBT.A.2 and A.3) reads, rounds and compares numbers, but never relates one place to the next.

**Skills:**

- `math-4-place-value-times-ten` (new, V31): four runtime families in `apps/api/src/families/math-4-place-value.ts`.

**In scope:**

- Whole numbers up to 6 digits (below 1,000,000).
- Multiplying and dividing by 10.
- The same digit in two places. Next-door places most often (6 in 10), as the standard says; two or three places apart sometimes (100 and 1,000 times), our choice.
- Numbers of 1,000 or more are written with commas. Fill-in grading accepts an answer with or without them (since v1.58.0).

**Out of scope:**

- A digit worth 1/10 of what it is worth to its left (grade 5, 5.NBT.A.1).
- Decimals.

**Item families:**

- **Times ten** (fill-in, DOK 1). "10 × 340 = ?" or "3,400 ÷ 10 = ?".
- **How many times as much?** (multiple choice, DOK 2). "In 6,620, the first 6 is worth how many times as much as the second 6?" The choices are always 10, 100 and 1,000 times, and "The same amount".
- **Which number?** (multiple choice, DOK 2). "In which number is the 4 worth 10 times as much as the 4 in 3,045?" Each number has the digit once.
- **Divide by places** (fill-in, DOK 1). The standard's own example, "700 ÷ 70 = ?", with other digits and places.

**Misconceptions → wrong options:**

- The same digit is worth the same in any place.
- Counting the places wrong: 100 times for next-door places, or 10 times for places two apart.
- Moving the digit the wrong way: the place to the right instead of the left.

**Visuals:** A place-value chart would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: In 6,620, the first 6 is worth how many times as much as the second 6?
- Options: 10 times (correct) · 100 times · 1,000 times · The same amount
- Explanation: The first 6 is in the thousands place, so it is worth 6,000. The second 6 is in the hundreds place, so it is worth 600. 6,000 ÷ 600 = 10.
- Hint: What is each 6 worth? Name its place first.

**Review:** not reviewed. Reviewer: — Date: —
