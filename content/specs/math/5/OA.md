# Grade 5 math — Operations & Algebraic Thinking (OA)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.** Covers 5.OA.A.1, 5.OA.A.2 and 5.OA.B.3.

## 5.OA.A.2 — Write and read expressions

**Standard (CCSS, verbatim):**

> Write simple expressions that record calculations with numbers, and interpret numerical expressions without evaluating them. For example, express the calculation "add 8 and 7, then multiply by 2" as 2 × (8 + 7). Recognize that 3 × (18932 + 921) is three times as large as 18932 + 921, without having to calculate the indicated sum or product.

**In the bank today:** no skill. `math-5-order-operations` (5.OA.A.1) evaluates expressions; nothing asks to write one or to compare without evaluating.

**Skills:**

- `math-5-write-expressions` (new, V36), three families in `apps/api/src/families/math-5-expressions-units.ts`.

**In scope:**

- Two steps: add or subtract, then multiply or divide. The first number is always the larger, so no step goes below zero, even in a wrong choice. Divisions come out whole.
- Sums near 50,000 when comparing, too big to work out in your head, as the standard's own example is.

**Item families:**

- **Words to expression** (multiple choice, DOK 1). Which expression means "Add 8 and 7, then multiply by 2"?
- **Expression to words** (multiple choice, DOK 1). "Which words describe 6 × (28 − 19)?"
- **Compare without computing** (multiple choice, DOK 2). "Without calculating, how does 4 × (19,456 + 850) compare with 19,456 + 850?", and the same with ÷.

**Misconceptions → wrong options:**

- Leaving out the parentheses (2 × 8 + 7), or writing the steps in the order they're said (8 + 7 × 2).
- Mixing up which number divides (2 ÷ (8 + 7)), or the operation (8 − 7).
- Reading an expression left to right and ignoring the parentheses.
- "3 times as large" read as "3 more", or the factor taken from the wrong number.

Every choice describes a different value, so the right one can be told apart by working it out. The family tests check that.

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: Which expression means "Subtract 24 from 40, then divide by 8"?
- Options: (40 − 24) ÷ 8 (correct) · 40 − 24 ÷ 8 · 8 ÷ (40 − 24) · (40 + 24) ÷ 8
- Explanation: The first step is subtract 24 from 40, so it goes in parentheses: (40 − 24). Then divide by 8: (40 − 24) ÷ 8. Without the parentheses, the division would come first.
- Hint: Which step happens first? Put that step in parentheses.

**Review:** not reviewed. Reviewer: — Date: —

## 5.OA.A.1 — Parentheses, brackets and braces

**Standard (CCSS, verbatim):**

> Use parentheses, brackets, or braces in numerical expressions, and evaluate expressions with these symbols.

**In the bank today:** `math-5-order-operations`, 493 generated questions after v1.64.0 in 4 patterns, plus 3 hand-written. Only one generated pattern uses parentheses, and none uses brackets or braces. v1.64.0 dropped the 7 with negative answers ("1 × 1 - 4 = ?" → -3), which are grade 7, and kept every other question as it was.

**Skills:**

- Keep `math-5-order-operations`, and add two runtime families in `apps/api/src/families/math-5-stored-skills.ts`.

**Item families:**

- **Brackets** (fill-in, DOK 1). "6 × [12 − (2 + 2)] = ?" and "{b + [a × (c − d)]} ÷ a", with answers from 1 to 400.
- **Which value?** (multiple choice, DOK 2). "Which expression has a value of 26?", over the same three numbers grouped and ordered four ways, all with different values.

**Misconceptions → wrong options:** working left to right, and grouping the wrong pair.

**Review:** not reviewed. Reviewer: — Date: —

## 5.OA.B.3 — Two patterns from two rules

**Standard (CCSS, verbatim):**

> Generate two numerical patterns using two given rules. Identify apparent relationships between corresponding terms. Form ordered pairs consisting of corresponding terms from the two patterns, and graph the ordered pairs on a coordinate plane. For example, given the rule "Add 3" and the starting number 0, and given the rule "Add 6" and the starting number 0, generate terms in the resulting sequences, and observe that the terms in one sequence are twice the corresponding terms in the other sequence. Explain informally why this is so.

**In the bank before v1.64.0:** `math-5-patterns` had 206 questions. 201 were generated, and each asked for the next number of one pattern, which is grade 4 (4.OA.C.5). The hand-written item "Start at 0 and apply the rule "add 3" five times. What is the 5th term?" keyed 15, the 6th term, and now asks what number you reach.

**Skills:**

- Keep `math-5-patterns`. Its generator is removed, and three runtime families in `apps/api/src/families/math-5-stored-skills.ts` take its place.

**Item families:**

- **Compare terms** (multiple choice, DOK 2). The standard's own example with other rules: "How does each term of Pattern B compare with the matching term of Pattern A?" ("It is 3 times as large."), and the reverse ("1/3 as large").
- **Ordered pair** (multiple choice, DOK 2). "Which ordered pair shows the 4th term of Pattern A and the 4th term of Pattern B?"
- **Matching term** (fill-in, DOK 2). "When a term of Pattern A is 30, what is the matching term of Pattern B?"
- **Graph: compare** (multiple choice, DOK 2, since v1.71.0). The pairs of matching terms, from (0, 0), drawn on the coordinate-grid figure with Pattern A on the x-axis and Pattern B on the y-axis. "How does each term of Pattern B compare with the matching term of Pattern A?", with the same choices as Compare terms. An axis counts by 1, 2, 3, 4, 5 or 10, so every point sits on a gridline crossing.
- **Graph: wrong point** (multiple choice, DOK 2, since v1.71.0). Given both rules, four named points should each pair matching terms, and one doesn't: it pairs a term of A with the next or the previous term of B, or it has the numbers swapped. "Which point does not?"

**Misconceptions → wrong options:** the difference of the rules ("12 more") instead of the ratio, the pair swapped, the next pair, and terms from different positions.

**Review:** not reviewed. Reviewer: — Date: —
