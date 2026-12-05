# Grade 4 math — Operations & Algebraic Thinking (OA)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

## 4.OA.A.3 — Multistep word problems

**Standard (CCSS, verbatim):**

> Solve multistep word problems posed with whole numbers and having whole-number answers using the four operations, including problems in which remainders must be interpreted. Represent these problems using equations with a letter standing for the unknown quantity. Assess the reasonableness of answers using mental computation and estimation strategies including rounding.

**In the bank today:** no skill. `math-4-multiplicative-comparison` (30 questions, 4.OA.A.1 and A.2) has one-step comparison problems only.

**Skills:**

- `math-4-multistep-word-problems` (new, V31): three runtime families in `apps/api/src/families/math-4-multistep.ts`.

**In scope:**

- Two-step stories with whole numbers and all four operations:
  - equal groups, then take some away;
  - share into equal groups, then take some groups away;
  - a total cost, then the change;
  - two sets of equal groups, added;
  - so many a day, then what's left.

  Answers can be in the thousands (our limit: under 10,000).
- Remainders: dividends of 20 to 200 and one-digit divisors (3 to 9), never dividing exactly. Each story needs one of three readings:
  - one more group (vans needed);
  - only the full groups (cartons filled);
  - the remainder itself (marbles left over).
- An equation with a letter for the unknown.

**Out of scope:**

- Reasonableness by estimation and rounding (a later family).
- Three or more steps (our choice for now).

**Item families:**

- **What the remainder means** (multiple choice, DOK 2). The choices are always one more than the quotient, the quotient, the remainder, and "q R r". The remainder is never the same number as either answer, so the four choices differ.
- **Solve** (fill-in, DOK 2).
- **Which equation?** (multiple choice, DOK 2). "Which equation finds p, the number of pencils left?"

**Misconceptions → wrong options:**

- Ignoring the remainder when one more group is needed, or counting it when only full groups count.
- Giving "q R r" as the answer to a story.
- Adding where the story multiplies (a + b − c for a × b − c).
- Adding what should be taken away (a × b + c).
- Doing a step to the wrong numbers, or in the wrong order ((265 − 23) × 8 for 265 − 23 × 8).

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: 31 students are going on a trip. Each van holds 6 students. How many vans do they need?
- Options: 6 (correct) · 5 · 1 · 5 R1
- Explanation: 31 ÷ 6 = 5 R1. 5 full groups leave 1 more, which need one more group, so the answer is 6.
- Hint: Divide 31 by 6. Then think about what the remainder means here.

**Review:** not reviewed. Reviewer: — Date: —
