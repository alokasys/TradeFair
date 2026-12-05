# Grade 6 math — Expressions and Equations (EE)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.** Covers 6.EE.A.2–A.4, 6.EE.B.6, 6.EE.B.8 and 6.EE.C.9 (since v1.72.0). 6.EE.A.1 (exponents) belongs to `math-6-exponents`, and 6.EE.B.5 and B.7 to `math-6-one-step-equations`.

Grade boundary: coefficients are whole numbers. Rational coefficients, and expanding or factoring with them, are grade 7 (7.EE.A.1). Inequalities with two steps (px + q > r) are grade 7 too (7.EE.B.4).

All the families are in `apps/api/src/families/math-6-expressions.ts`. Expressions are written the usual way: 3x for 3 × x, 4(x + 2), n ÷ 3, x², with a real minus sign (−).

## 6.EE.A.2 — Writing, reading and evaluating expressions

**Standard (CCSS, verbatim):**

> Write, read, and evaluate expressions in which letters stand for numbers.
>
> a. Write expressions that record operations with numbers and with letters standing for numbers. For example, express the calculation "Subtract y from 5" as 5 - y.
>
> b. Identify parts of an expression using mathematical terms (sum, term, product, factor, quotient, coefficient); view one or more parts of an expression as a single entity. For example, describe the expression 2 (8 + 7) as a product of two factors; view (8 + 7) as both a single entity and a sum of two terms.
>
> c. Evaluate expressions at specific values of their variables. Include expressions that arise from formulas used in real-world problems. Perform arithmetic operations, including those involving whole-number exponents, in the conventional order when there are no parentheses to specify a particular order (Order of Operations). For example, use the formulas V = s³ and A = 6 s² to find the volume and surface area of a cube with sides of length s = 1/2.

**In the bank today:** no skill.

**Skills:**

- `math-6-variable-expressions` (new, V44), with 6.EE.B.6.

**In scope:** whole numbers 2 to 20; values of a variable from 2 to 9 (our choice).

**Out of scope:** fraction values such as s = 1/2 (our choice for now: fill-in answers must be whole numbers).

**Item families:**

- **Words to expression** (multiple choice, DOK 1). "Which expression means "7 less than n"?", from seven phrasings: more than, less than, subtracted from, the product of, divided by, times the sum of, and the sum of a product and a number.
- **Parts** (multiple choice, DOK 1). The coefficient of a letter; how many terms; and whether an expression is a sum, a difference, a product of two factors or a quotient, from the operation done last.
- **Evaluate** (fill-in, DOK 1). 3x² + 2, a(x − b), (x + b) ÷ a, ax + by at given values, and the formulas V = s³, A = 6s² and P = 2l + 2w.

**Misconceptions → wrong options:**

- Order of the words: "7 less than n" written 7 − n; "y subtracted from 5" written y − 5.
- Parentheses dropped: 4x + 2 for "4 times the sum of x and 2".
- Parts: the other letter's coefficient, the constant, or the two coefficients added; counting each number and letter as a term.
- Evaluating: 3x² as (3x)², s³ as s × 3. Fill-in, so the hint names the trap.

**Visuals:** None.

**Example (multiple choice):**

- Prompt: Which expression means "p subtracted from 7"?
- Options: 7 − p (correct) · p − 7 · 7 + p · 7p
- Explanation: "p subtracted from 7" is written 7 − p. Start with 7 and take p away, so 7 comes first.
- Hint: Which operation do the words name? What does it act on first?

## 6.EE.A.3 — Generating equivalent expressions

**Standard (CCSS, verbatim):**

> Apply the properties of operations to generate equivalent expressions. For example, apply the distributive property to the expression 3 (2 + x) to produce the equivalent expression 6 + 3x; apply the distributive property to the expression 24x + 18y to produce the equivalent expression 6 (4x + 3y); apply properties of operations to y + y + y to produce the equivalent expression 3y.

**In the bank today:** no skill.

**Skills:**

- `math-6-equivalent-expressions` (new, V44), with 6.EE.A.4.

**Item families** (multiple choice):

- **Distribute** (DOK 1). "Which expression equals 6(4m + 6) and has no parentheses?"
- **Factor out the greatest common factor** (DOK 2). 24x + 18y → 6(4x + 3y), or 10y + 15 → 5(2y + 3).
- **Combine like terms** (DOK 1). y + y + y → 3y; 2y + 5 + 5y → 7y + 5; 3x + 2y + x + 4y → 4x + 6y.

**Misconceptions → wrong options:**

- Distributing to the first term only: 6(4m + 6) → 24m + 6.
- Adding instead of multiplying: 10m + 12.
- Joining unlike terms: 60m.
- Factoring by a common factor that isn't the greatest (worth the same, so the prompt asks for the greatest), or dividing only one term.
- Like terms: adding the constant into the letter terms, multiplying coefficients, y + y + y as y³, and pairing terms by position instead of by letter.

**Visuals:** None.

**Example (multiple choice):**

- Prompt: Factor out the greatest common factor of 40n + 35. Which expression do you get?
- Options: 5(8n + 7) (correct) · 5(8n + 35) · 5 + (8n + 7) · 5(40n + 7)
- Explanation: The greatest common factor of 40 and 35 is 5. 40n = 5 × 8n and 35 = 5 × 7, so 40n + 35 = 5(8n + 7).
- Hint: What is the greatest number that divides both 40 and 35?

## 6.EE.A.4 — Telling when expressions are equivalent

**Standard (CCSS, verbatim):**

> Identify when two expressions are equivalent (i.e., when the two expressions name the same number regardless of which value is substituted into them). For example, the expressions y + y + y and 3y are equivalent because they name the same number regardless of which number y stands for.

**Item families:**

- **Which are equivalent** (multi-select, DOK 2). "Which expressions are equivalent to 3(k + 1)? Select all that apply." Five choices, one to three of them right: the expanded form, terms in another order, repeated addition, or the parentheses turned around.

**Misconceptions → wrong options:** 3k + 1, 3k + 4, k + 3, 4k; for 7m + 4m, 28m, 11m² and 11 + m.

## 6.EE.B.6 — Variables in real-world problems

**Standard (CCSS, verbatim):**

> Use variables to represent numbers and write expressions when solving a real-world or mathematical problem; understand that a variable can represent an unknown number, or, depending on the purpose at hand, any number in a specified set.

**Skills:** `math-6-variable-expressions`.

**Item families:**

- **Story to expression** (multiple choice, DOK 2). Six stories: tickets and a fee, a gym, sharing what's left, savings, splitting a bill, and an age in some years.

**Misconceptions → wrong options:** a once-only amount multiplied in (4(t + 3) for 4 tickets and a fee); the numbers swapped (3t + 4); parentheses missing so that only part is divided (s − 5 ÷ 3).

## 6.EE.B.8 — Inequalities x > c and x < c

**Standard (CCSS, verbatim):**

> Write an inequality of the form x > c or x < c to represent a constraint or condition in a real-world or mathematical problem. Recognize that inequalities of the form x > c or x < c have infinitely many solutions; represent solutions of such inequalities on number line diagrams.

**In the bank today:** no skill.

**Skills:**

- `math-6-inequalities` (new, V44).

**In scope:** strict inequalities, as the standard says; c may be negative (a freezer colder than −18°C).

**Out of scope for now:** number line diagrams of the solutions. That needs a ray with an open circle on the number-line figure, planned with the coordinate-plane batch.

**Item families:**

- **Write** (multiple choice, DOK 1). "A ride is only for people taller than 48 inches. Which inequality shows the heights h, in inches, of people who can ride?"
- **Solutions** (multi-select, DOK 2). "Which numbers are solutions of x > 4?", with the boundary, halves and numbers on both sides.

**Misconceptions → wrong options:** the sign the wrong way round; the inequality read right to left (48 > h); the boundary as the answer (h = 48); the boundary counted as a solution.

## 6.EE.C.9 — Dependent and independent variables

**Standard (CCSS, verbatim):**

> Use variables to represent two quantities in a real-world problem that change in relationship to one another; write an equation to express one quantity, thought of as the dependent variable, in terms of the other quantity, thought of as the independent variable. Analyze the relationship between the dependent and independent variables using graphs and tables, and relate these to the equation. For example, in a problem involving motion at constant speed, list and graph ordered pairs of distances and times, and write the equation d = 65t to represent the relationship between distance and time.

**In the bank today:** no skill.

**Skills:**

- `math-6-dependent-variables` (new, V44).

**In scope:** rules of the form y = kx and y = x + k, with whole numbers.

**Item families:**

- **Which variable** (multiple choice, DOK 1). A rate story; "Which is the dependent variable?" or the independent one.
- **Story to equation** (multiple choice, DOK 2). "Which equation shows c in terms of h?"
- **Table to equation** (multiple choice, DOK 2). "When t is 1, 2, 3 and 4, d is 65, 130, 195 and 260. Which equation fits every pair?"
- **Missing value** (fill-in, DOK 2). The same table with the last value asked for.
- **Graph to equation** (multiple choice, DOK 2). Four points on the coordinate-grid figure.

**Misconceptions → wrong options:**

- The equation the wrong way round: t = 65d.
- The other kind of rule: d = t + 65 for d = 65t, or d = 11t for d = t + 11.
- A rule that fits only the first pair.
- The rate or "both" picked as the dependent variable.

**Visuals:** the coordinate-grid figure for the graph family; tables are given in words.

**Example (multiple choice):**

- Prompt: When n is 3, 6, 7 and 11, c is 21, 42, 49 and 77. Which equation fits every pair?
- Options: c = 7n (correct) · c = n + 18 · n = 7c · c = n + 7
- Explanation: Each c is 7 times its n: 7 × 3 = 21, 7 × 6 = 42, 7 × 7 = 49, 7 × 11 = 77. So c = 7n.
- Hint: Compare each c with its n. Is it a number more, or a number of times as much?

**Review:** none yet.
