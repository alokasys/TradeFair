# Grade 4 math — Number & Operations—Fractions (NF)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

Official limit for this domain: "Grade 4 expectations in this domain are limited to fractions with denominators 2, 3, 4, 5, 6, 8, 10, 12, and 100."

## 4.NF.A.2 — Compare two fractions

**Standard (CCSS, verbatim):**

> Compare two fractions with different numerators and different denominators, e.g., by creating common denominators or numerators, or by comparing to a benchmark fraction such as 1/2. Recognize that comparisons are valid only when the two fractions refer to the same whole. Record the results of comparisons with symbols >, =, or <, and justify the conclusions, e.g., by using a visual fraction model.

**In the bank today:** no skill. `math-4-fractions-equivalent` (51 questions) writes equivalent fractions but never compares two.

**Skills:**

- `math-4-compare-fractions` (new, V30): four runtime families in `apps/api/src/families/math-4-fractions.ts`.

**In scope:**

- Proper fractions with denominators 2, 3, 4, 5, 6, 8, 10 and 12. Two fractions compared always differ in both numerator and denominator.
- A common denominator of at most 24 (our choice), so it can be found by skip counting.
- Equal pairs (2/3 and 8/12), because = is one of the symbols the standard asks for.
- 1/2 as the benchmark.
- The same whole: unit fractions of one shared object, or of a small and a large one.

**Out of scope:**

- Denominator 100, which 4.NF.C.5–7 cover.
- Fractions greater than 1, and mixed numbers (our choice for now).
- Common numerators as a strategy: the explanations use common denominators and 1/2.

**Item families:**

- **Which is true?** (multiple choice, DOK 1). "Compare 3/4 and 5/8. Which is true?" The choices are the three symbols in the prompt's order, plus "You can't tell, because the denominators are different."
- **Benchmark 1/2** (multiple choice, DOK 2). "Which fraction is greater than 1/2?" or "less than 1/2". Three choices are on the other side of 1/2, or exactly 1/2 (3/6). The biggest numerator (for "greater") or the smallest (for "less") is always a wrong choice.
- **Greatest or least of four** (multiple choice, DOK 2). Four fractions whose common denominator is 8, 10, 12 or 24, with at least three different denominators. The biggest numerator (for "greatest") or the smallest (for "least") is always a wrong choice.
- **Same whole?** (multiple choice, DOK 3). Two children eat unit fractions of food:
  - one shared object: the bigger unit fraction is more;
  - a small object and a large one: you can't tell. The bigger fraction is always of the smaller whole, so it really can't be told.

**Misconceptions → wrong options:**

- Bigger numerator, bigger fraction (5/8 > 3/4 because 5 > 3).
- Bigger denominator, bigger fraction (1/10 > 1/6 because 10 > 6).
- Fractions with different denominators can't be compared.
- Equal is not "greater than or equal": exactly 1/2 offered for "greater than 1/2".
- Comparing parts of different wholes as if they were the same.
- One piece each means the same amount.

**Visuals:** Fraction bars would help the "justify" part. Text-only is acceptable for now; the explanations justify with a common denominator.

**Example (multiple choice):**

- Prompt: Compare 3/4 and 5/8. Which is true?
- Options: 3/4 > 5/8 (correct) · 3/4 < 5/8 · 3/4 = 5/8 · You can't tell, because the denominators are different.
- Explanation: Write both with a denominator of 8: 3/4 = 6/8 and 5/8. 6/8 is more than 5/8, so 3/4 > 5/8.
- Hint: Write both fractions with the same denominator. Then compare the numerators.

**Review:** not reviewed. Reviewer: — Date: —

## 4.NF.C.5 — Tenths as hundredths

**Standard (CCSS, verbatim):**

> Express a fraction with denominator 10 as an equivalent fraction with denominator 100, and use this technique to add two fractions with respective denominators 10 and 100. For example, express 3/10 as 30/100, and add 3/10 + 4/100 = 34/100.

**In the bank today:** no skill. `math-4-decimals-intro` (52 questions, 4.NF.C.6 and C.7) writes tenths and hundredths as decimals, but never as each other.

**Skills:**

- `math-4-tenths-hundredths` (new, V30): three runtime families in `apps/api/src/families/math-4-fractions.ts`.

**In scope:**

- Tenths from 1/10 to 10/10, written as hundredths, and back.
- Sums of tenths and hundredths below one whole (our choice). The hundredths are never a whole number of tenths, so the sum needs the rewrite.
- Money (dimes and pennies as fractions of a dollar) and lengths in meters.

**Out of scope:**

- Decimal notation, which 4.NF.C.6 covers.
- Sums of 1 or more, and subtraction (our choice).

**Item families:**

- **Equivalent** (fill-in, DOK 1). "3/10 = ?/100", "How many hundredths are in 3/10?", "3 tenths = ? hundredths", and the same three back from hundredths to tenths.
- **Add** (fill-in, DOK 1). "3/10 + 4/100 = ?/100", either order. The sums' tens digits are spread evenly from 1 to 9.
- **In context** (multiple choice, DOK 2). Dimes and pennies as a fraction of a dollar, or two ribbons in meters.

**Misconceptions → wrong options:**

- Adding the numerators without rewriting (3/10 + 4/100 = 7/100).
- Adding numerators and denominators (7/110).
- Adding the numerators and keeping tenths (7/10).
- Swapping the digits' places (7 dimes and 5 pennies as 57/100).

**Visuals:** A 10-by-10 grid would help. Text-only is acceptable.

**Example (fill-in):**

- Prompt: 3/10 + 4/100 = ?/100
- Accepted answer: 34
- Explanation: 3/10 = 30/100, so 3/10 + 4/100 = 30/100 + 4/100 = 34/100.
- Hint: Write 3/10 as hundredths first.

**Review:** not reviewed. Reviewer: — Date: —
