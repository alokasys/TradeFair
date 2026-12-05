# Grade 3 math — Operations & Algebraic Thinking (OA)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.**

## 3.OA.A.1 — Meaning of multiplication

**Standard (CCSS, verbatim):**

> Interpret products of whole numbers, e.g., interpret 5 × 7 as the total number of objects in 5 groups of 7 objects each. For example, describe a context in which a total number of objects can be expressed as 5 × 7.

**In the bank today:** `math-3-multiplication-meaning`, 3 runtime families in `apps/api/src/families/math-3-multiplication-meaning.ts` (v1.40.0), one for each item family below. Before that, no skill. They use factors 2–9; products with 0 and 1 aren't asked yet. The multi-select family shows 5 choices with 2 or 3 right, so counting how many to pick doesn't help.

**Skills:**

- `math-3-multiplication-meaning`

**In scope:**

- Factors 0–9, the one-digit facts of 3.OA.C.7 (our choice); equal groups, arrays and jumps on a number line.
- Read "5 × 7" as 5 groups of 7, the CCSS convention.

**Out of scope:**

- Computing products beyond the 10 × 10 facts.
- Naming properties (3.OA.B.5).

**Item families:**

- Picture or situation → expression (multiple choice, DOK 1).
- Expression → which situation it describes (multiple choice, DOK 2).
- Select every representation of a product: groups, array, repeated addition (multi-select, DOK 2).

**Misconceptions → wrong options:**

- Adds the two numbers (4 + 6 for 4 bags of 6).
- Miscounts the groups (6 + 6 + 6 for 4 bags of 6).
- Uses one number for both the groups and the group size (6 × 6).
- Reads the group size as the total ("4 bags with 6 apples in all" for 4 × 6).
- Swaps the factors. Don't offer the swapped product as a wrong option: it is equal in value and would be unfair.

**Visuals:** Equal groups and arrays. Emoji rows work for small arrays today; drawn arrays need visual support. Until then the families describe arrays in words ("4 rows of 6 dots"), which Read aloud can say.

**Example (multiple choice):**

- Prompt: Which expression shows 4 bags with 6 apples in each bag?
- Options: 4 × 6 (correct) · 4 + 6 · 6 × 6 · 6 + 6 + 6
- Explanation: There are 4 equal groups with 6 in each group, so the expression is 4 × 6: four sixes.
- Hint: How many bags are there? How many apples are in each bag?

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.A.2 — Meaning of division

**Standard (CCSS, verbatim):**

> Interpret whole-number quotients of whole numbers, e.g., interpret 56 ÷ 8 as the number of objects in each share when 56 objects are partitioned equally into 8 shares, or as a number of shares when 56 objects are partitioned into equal shares of 8 objects each. For example, describe a context in which a number of shares or a number of groups can be expressed as 56 ÷ 8.

**In the bank today:** `math-3-division-meaning`, 3 runtime families in `apps/api/src/families/math-3-division-meaning.ts` (v1.41.0), one for each item family below. Before that, no skill; `math-3-divide-facts` computes quotients but doesn't ask what they mean. Quotients and divisors are 2–9 and never equal: "36 ÷ 6 = 6. What does the 6 tell?" would have two answers.

**Skills:**

- `math-3-division-meaning`

**In scope:**

- Dividends within 100 with single-digit divisors.
- Both meanings: how many in each share, and how many shares.

**Out of scope:**

- Remainders.

**Item families:**

- Situation → division expression, for each meaning (multiple choice, DOK 1).
- Expression → which situation, with both meanings among the options (multiple choice, DOK 2). The right option takes one meaning; the reversed one (6 ÷ 24) takes the other.
- Situation and its quotient → what the quotient tells: how many in each share, or how many shares (multiple choice, DOK 2). Added in v1.41.0: the two families above can't show the mix-up of the two meanings, because both meanings are the same expression. Its other wrong options read the quotient the way the "subtracts or multiplies instead" misconception would: as what's left, or as the total.

**Misconceptions → wrong options:**

- Reverses dividend and divisor (6 ÷ 24).
- Subtracts or multiplies instead (24 − 6, 24 × 6).
- Mixes up the two meanings ("each friend gets" versus "how many friends").

**Visuals:** Optional: objects grouped into shares.

**Example (multiple choice):**

- Prompt: 24 stickers are shared equally among 6 friends. Which expression tells how many stickers each friend gets?
- Options: 24 ÷ 6 (correct) · 6 ÷ 24 · 24 − 6 · 24 × 6
- Explanation: Sharing 24 equally into 6 groups is 24 ÷ 6, so each friend gets 4.
- Hint: What is being shared, and into how many groups?

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.A.3 — Multiplication and division word problems

**Standard (CCSS, verbatim):**

> Use multiplication and division within 100 to solve word problems in situations involving equal groups, arrays, and measurement quantities, e.g., by using drawings and equations with a symbol for the unknown number to represent the problem.

**In the bank today:** `math-3-multiply-divide-word-problems` (V19, v1.44.0): four runtime families in `apps/api/src/families/math-3-word-problems.ts`.

**Skills:**

- `math-3-multiply-divide-word-problems`

**In scope:**

- Products and dividends within 100.
- Equal groups, arrays and measurement quantities, with the unknown in every position: product, group size, number of groups. CCSS Glossary Table 2 lists these.

**Out of scope:**

- Multiplicative comparison ("times as many"), which is grade 4.
- Two-step problems (3.OA.D.8).

**Item families:**

- Word problem → numeric answer (fill-in, DOK 2). Generated from lists of names, objects and containers; one family for each unknown position.
- Word problem → equation with a symbol for the unknown (multiple choice, DOK 2). Only the two division situations (group size or number of groups unknown), where choosing the equation is the real work. The right choice is the division form or the multiplication form with the unknown factor, never both. Equations for an unknown product are covered by 3.OA.A.1's `math-3-multiplication-meaning`.
- Every family mixes the three situations: equal groups (bags, boxes, jars…), arrays (desks, muffins, tiles… in rows), and measurement (ribbon, rope, wire… cut into pieces, in inches, feet, centimeters or meters). Groups and group size are 2–9. In the equation family they differ, because with 2 groups of 2, "4 − 2 = ?" and "2 + ? = 4" would also be right.

**Misconceptions → wrong options:**

- Picks the operation from a keyword ("each" means multiply) instead of from the situation.
- Adds instead of multiplying.
- Divides in the wrong order.

**Visuals:** None needed.

**Example (fill-in (number)):**

- Prompt: Mia puts 32 crayons into boxes, with 8 crayons in each box. How many boxes does she fill?
- Answer: Accepted: 4
- Explanation: 32 ÷ 8 = 4, because 4 boxes of 8 crayons make 32.
- Hint: How many groups of 8 make 32?

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.A.4 — Unknown number in × and ÷ equations

**Standard (CCSS, verbatim):**

> Determine the unknown whole number in a multiplication or division equation relating three whole numbers. For example, determine the unknown number that makes the equation true in each of the equations 8 × ? = 48, 5 = _ ÷ 3, 6 × 6 = ?

**In the bank today:** `math-3-unknown-factor`, 6 runtime families in `apps/api/src/families/math-3-unknown-factor.ts` (v1.38.0). Before that, no skill.

**Skills:**

- `math-3-unknown-factor` (new; covers 3.OA.A.4 and 3.OA.B.6)

**In scope:**

- The unknown in any position: 8 × ? = 48, 5 = _ ÷ 3, 6 × 6 = ?. Facts within 100.

**Out of scope:**

- Equations with more than one operation.

**Item families:**

- Equation with an unknown → number (fill-in, DOK 1), generated for every position and every fact.
- Situation → equation with a symbol for the unknown (multiple choice, DOK 2).
- Which reasoning finds the unknown, e.g. "48 ÷ 8 tells me the missing factor" (multiple choice, DOK 3).

**Misconceptions → wrong options:**

- Subtracts or adds the numbers shown (48 − 8 = 40).
- Multiplies the numbers shown even when the unknown is a factor (8 × 48).
- Swaps the total and the group size (6 ÷ 24 = n instead of 24 ÷ 6 = n).

**Visuals:** None needed.

**Example (fill-in (number)):**

- Prompt: 8 × ? = 48. What number makes the equation true?
- Answer: Accepted: 6
- Explanation: 8 × 6 = 48, so the missing number is 6.
- Hint: Count by 8s until you reach 48.

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.B.5 — Properties as strategies

**Standard (CCSS, verbatim):**

> Apply properties of operations as strategies to multiply and divide. Examples: If 6 × 4 = 24 is known, then 4 × 6 = 24 is also known. (Commutative property of multiplication.) 3 × 5 × 2 can be found by 3 × 5 = 15, then 15 × 2 = 30, or by 5 × 2 = 10, then 3 × 10 = 30. (Associative property of multiplication.) Knowing that 8 × 5 = 40 and 8 × 2 = 16, one can find 8 × 7 as 8 × (5 + 2) = (8 × 5) + (8 × 2) = 40 + 16 = 56. (Distributive property.)

**In the bank today:** `math-3-properties-multiplication` (V20, v1.45.0): four runtime families in `apps/api/src/families/math-3-properties.ts`.

**Skills:**

- `math-3-properties-multiplication` (new)

**In scope:**

- Commutative, associative and distributive properties, used as strategies to multiply and divide. The standard's footnote: "Students need not use formal terms for these properties."
- Breaking apart for division, e.g. 48 ÷ 4 = (40 ÷ 4) + (8 ÷ 4).

**Out of scope:**

- Naming the properties.
- Order and grouping for division or subtraction: commutativity and associativity don't hold there (the distributive property does, e.g. (40 + 8) ÷ 4 = 10 + 2).

**Item families:**

- Which expression has the same product: swapped order or regrouped (multiple choice, DOK 1). Built as three different factors from 2–9 with a product within 100 ("Which has the same product as 3 × 5 × 2?"). The right choice groups two of them first (3 × 10, 15 × 2 or 6 × 5). Factors differ because with two 2s an "adds" option would also be right: (2 + 2) × 3 = 2 × 2 × 3.
- Break apart a fact: 8 × 7 = (8 × 5) + (8 × 2) (multiple choice, DOK 2). The broken factor splits the way the standard's example does, into a known fact and the rest: 5 and the rest from 6 up, otherwise 2 and the rest. Either factor can be the one broken. The other factor is 3–9, because for 2 × 4 the "adds" option (2 + 2) + (2 + 2) would also make 8. A third of the items break a dividend instead: 48 ÷ 4 = (40 ÷ 4) + (8 ÷ 4), quotients 11–19, dividends within 99.
- Explain a strategy: which reasoning is correct (multiple choice, DOK 3). Built as "who is right": two students each say what a product, a three-factor product or a quotient is the same as. Each claim is a correct strategy or one of the misconceptions below, and the choices are "A is right, and B is not", the reverse, "both right" and "both wrong", each right a quarter of the time.
- Our addition: a missing number in a property equation (fill-in, DOK 1): 6 × 4 = 4 × ?, 3 × 5 × 2 = 3 × ?, 8 × 7 = (8 × 5) + (8 × ?), 48 ÷ 4 = (40 ÷ 4) + (? ÷ 4). A typed answer can't be found by testing the choices.

**Misconceptions → wrong options:**

- Distributes incompletely: 8 × 7 = (8 × 5) + 2, or 48 ÷ 4 = (40 ÷ 4) + 8.
- Multiplies the parts instead of adding them: (8 × 5) × (8 × 2).
- Adds where it should multiply: (8 + 5) + (8 + 2).
- Adds while regrouping three factors: 3 × 7 or 8 × 2 for 3 × 5 × 2, or multiplies two and adds the third (15 + 2).
- Thinks order matters in multiplication, or that it doesn't matter in division (24 ÷ 6 = 6 ÷ 24).

**Visuals:** Optional: area models for the distributive property (shared with 3.MD.C.7.C).

**Example (multiple choice):**

- Prompt: Which is equal to 8 × 7?
- Options: (8 × 5) + (8 × 2) (correct) · (8 × 5) + 2 · (8 × 5) × (8 × 2) · (8 + 5) + (8 + 2)
- Explanation: 7 is 5 + 2, so 8 × 7 is eight 5s plus eight 2s: 40 + 16 = 56.
- Hint: Break 7 into 5 and 2.

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.B.6 — Division as an unknown-factor problem

**Standard (CCSS, verbatim):**

> Understand division as an unknown-factor problem. For example, find 32 ÷ 8 by finding the number that makes 32 when multiplied by 8.

**In the bank today:** `math-3-unknown-factor` (shared with 3.OA.A.4; see there).

**Skills:**

- `math-3-unknown-factor` (new, shared with 3.OA.A.4)

**In scope:**

- Facts within 100.

**Out of scope:**

- Remainders.

**Item families:**

- Division → the multiplication fact that solves it (multiple choice, DOK 1).

**Misconceptions → wrong options:**

- Picks a neighbouring fact (8 × 3 = 24, or 8 × 5 = 40).
- Uses addition (8 + 24 = 32).

Not offered: a fact with the dividend as a factor (8 × 32 = 256). Its product
is far beyond 100, so it's wrong by its size alone.

**Visuals:** None needed.

**Example (multiple choice):**

- Prompt: Which multiplication fact helps you find 32 ÷ 8?
- Options: 8 × 4 = 32 (correct) · 8 × 5 = 40 · 8 × 3 = 24 · 8 + 24 = 32
- Explanation: 32 ÷ 8 asks "8 times what makes 32?" 8 × 4 = 32, so 32 ÷ 8 = 4.
- Hint: Think: 8 times what number makes 32?

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.C.7 — Fluency with × and ÷ within 100

**Standard (CCSS, verbatim):**

> Fluently multiply and divide within 100, using strategies such as the relationship between multiplication and division (e.g., knowing that 8 × 5 = 40, one knows 40 ÷ 5 = 8) or properties of operations. By the end of Grade 3, know from memory all products of two one-digit numbers.

**In the bank today:** `math-3-multiply-facts` (218 questions, 4 prompt patterns) and `math-3-divide-facts` (145, 2 patterns). Beyond the standard: 90 of the 218 use a factor of 10–12 and 14 have products over 100; 63 of the 145 have a divisor or quotient over 9 and 10 have dividends over 100.

**Skills:**

- Keep both, pruned to one-digit factors and products within 100, and move them to runtime item families (plan 2.1).

**In scope:**

- All products of two one-digit numbers, and the related quotients.

**Out of scope:**

- Two-digit by one-digit (grade 4).

**Item families:**

- a × b = ? and c ÷ b = ? (fill-in, DOK 1). Fill-in avoids the 25% guess rate of four options.
- Missing factor (shared with `math-3-unknown-factor`).

**Misconceptions → wrong options:**

- Gives a neighbouring fact (6 × 8 = 42).
- Adds instead of multiplying (6 + 8 = 14).
- For division, multiplies the two numbers.

**Visuals:** None needed.

**Example (fill-in (number)):**

- Prompt: 7 × 8 = ?
- Answer: Accepted: 56
- Explanation: 7 × 8 = 56. One way: 7 × 4 = 28, and doubling 28 gives 56.
- Hint: Double 7 × 4.

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.D.8 — Two-step word problems

**Standard (CCSS, verbatim):**

> Solve two-step word problems using the four operations. Represent these problems using equations with a letter standing for the unknown quantity. Assess the reasonableness of answers using mental computation and estimation strategies including rounding.

**In the bank today:** `math-3-two-step-word-problems` (V21, v1.46.0): three runtime families in `apps/api/src/families/math-3-two-step.ts`.

**Skills:**

- `math-3-two-step-word-problems` (new)

**In scope:**

- All four operations.
- Multiplication and division within the facts; addition and subtraction within 1000 (our choice, matching 3.NBT.A.2). The first families keep every number, including each step's result, within 100. Three-digit sums are left for a later version.
- An equation with a letter for the unknown.
- Checking an answer is reasonable by rounding.
- The standard's footnote: "This standard is limited to problems posed with whole numbers and having whole-number answers; students should know how to perform operations in conventional order when there are no parentheses to specify a particular order (Order of Operations)."

**Out of scope:**

- Three or more steps.
- Multiplying beyond the facts, except multiples of 10 (3.NBT.A.3).

**Item families:**

- Two-step problem → number (fill-in, DOK 2). Generated from a list of step pairs, such as × then −. There are seven: × then −, × then +, an amount of money minus a product, + then ÷, − then ÷, + then ×, and ÷ then +. Two need parentheses, and two rely on multiplying or dividing first (the footnote's conventional order).
- Problem → the matching equation with a letter (multiple choice, DOK 2). Same seven stories. The letter is the first letter of what's counted (`s` for stickers, `d` for dollars), so no story counts things starting with o, l or x, which look like 0, 1 or ×. A money story never starts with exactly twice the cost: then the change equals the cost, and the "first step only" equation would also be right.
- Is this answer reasonable? Estimate by rounding (multiple choice, DOK 3). Additive stories only (bus, library shelf, bakery, can drive), covering + +, + −, − + and − −. Rounding is the strategy there; multiplying within the facts is exact. The student is told someone's answer and picks "Yes/No. It should be about N." Half the claimed answers are right. The other half come from the misconceptions below: only the first step, or the second step the wrong way. The wrong estimate offered is the first step's alone.
  - "Close" means within 10 of the estimate, and a wrong answer is always at least 20 away. The exact answer is always within 10 of the estimate, because rounding three numbers can drift up to 15.
  - Estimates are at least 30, so "within 10" stays a fair meaning of close.

**Misconceptions → wrong options:**

- Does only the first step (30 instead of 21).
- Combines the numbers with the wrong operation (30 + 9).
- Uses every number in the problem regardless of meaning.
- Leaves out the parentheses, so the conventional order does the wrong step first: 23 + 13 ÷ 4.

**Visuals:** None needed.

**Example (fill-in (number)):**

- Prompt: Sam has 5 packs of 6 stickers. He gives 9 stickers to his sister. How many stickers does he have left?
- Answer: Accepted: 21
- Explanation: 5 × 6 = 30 stickers, then 30 − 9 = 21. As one equation: 5 × 6 − 9 = s, so s = 21.
- Hint: First find how many stickers he starts with.

**Review:** not reviewed. Reviewer: — Date: —

## 3.OA.D.9 — Arithmetic patterns

**Standard (CCSS, verbatim):**

> Identify arithmetic patterns (including patterns in the addition table or multiplication table), and explain them using properties of operations. For example, observe that 4 times a number is always even, and explain why 4 times a number can be decomposed into two equal addends.

**In the bank today:** `math-3-arithmetic-patterns` (V22, v1.47.0): three runtime families in `apps/api/src/families/math-3-patterns.ts`.

**Skills:**

- `math-3-arithmetic-patterns` (new)

**In scope:**

- Patterns in the addition and multiplication tables, explained with properties: even/odd, multiples, symmetry of the table.

**Out of scope:**

- Formal algebraic generalization.

**Item families:**

- Continue a pattern (fill-in, DOK 1). Five numbers, going up (three times in four) or down by 2–10, with one missing (never the first), all within 100. Half the rising patterns are a row of the multiplication table.
- Which statement about a pattern is true (multiple choice, DOK 2). A few numbers from one row of the multiplication table (2–9) are shown, and the student picks what's true of every number from n × 1 to n × 10:
  - the even rows are all even;
  - the odd rows go odd, even, odd, even;
  - the 5s end in 0 or 5;
  - the 9s' digits add to 9;
  - the 3s' digits add to 3, 6 or 9.

  Wrong options only hold for a few of the row's numbers ("Every one ends in 4"), so they catch generalizing from what's shown. Statement lengths are kept close, so the right one is never the longest by far.
- Which explanation is right (multiple choice, DOK 3). Built as "who is right": two students each make a claim about even and odd sums and products, about "k times any number", or about what the 5s and 10s end in. The student picks one right, both or neither. The explanation gives the reason with pairs ("each odd number is pairs with 1 left over") for a true claim, and a counterexample for a false one.

**Misconceptions → wrong options:**

- Generalizes from too few cases.
- Confuses even/odd rules for sums and products.

**Visuals:** Optional: a multiplication table excerpt.

**Note:** Absolute words ("always", "every") are the content here. List `absolute-distractor` in `allowedCues` for these items rather than avoiding the words. The runtime families instead keep "always" in the prompt (in the claims) and phrase choices as "Every one…". "every" isn't one of the cue checker's absolute words, so no cue arises and none needs allowing.

**Example (multiple choice):**

- Prompt: The 4s in the multiplication table are 4, 8, 12, 16, 20. Which is true about every number in this list?
- Options: It is even. (correct) · It is odd. · It ends in 4. · It is more than 10.
- Explanation: 4 times a number is 2 times (2 times the number), so it splits into two equal groups. That makes it even.
- Hint: Can each number be split into two equal groups?

**Review:** not reviewed. Reviewer: — Date: —

---

Standard text: Common Core State Standards © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
