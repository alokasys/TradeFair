# Grade 5 math — Number & Operations in Base Ten (NBT)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

There's no official number limit for this domain in grade 5. Decimals go to thousandths (5.NBT.A.3). Our choice: whole numbers stay within 1,000,000, as in grade 4.

## 5.NBT.A.1 — Ten times as much, and 1/10 as much

**Standard (CCSS, verbatim):**

> Recognize that in a multi-digit number, a digit in one place represents 10 times as much as it represents in the place to its right and 1/10 of what it represents in the place to its left.

**In the bank today:** no skill. Grade 4's `math-4-place-value-times-ten` (4.NBT.A.1) covers whole numbers and "ten times" only.

**Skills:**

- `math-5-powers-of-ten` (new, V33), family `ten-times-tenth` in `apps/api/src/families/math-5-decimals.ts`.

**In scope:**

- Numbers with 1 to 3 whole digits and 1 to 3 decimal places.
- The same digit in two places, at least one of them after the point. Next-door places most often, as the standard says; two or three places apart sometimes (100 and 1,000 times), our choice.
- Both directions: "how many times as much" and "what fraction of".

**Out of scope:** places beyond thousandths.

**Item families:**

- **Ten times, or a tenth** (multiple choice, DOK 2).
  - "In 4.44, the first 4 is worth how many times as much as the second 4?" Choices: 10, 100 and 1,000 times as much, and 1/10 as much.
  - "In 4.44, the second 4 is worth what fraction of the first 4?" Choices: 1/10, 1/100 and 1/1000 of it, and 10 times it.

**Misconceptions → wrong options:**

- Getting the direction backwards: "1/10 as much" for the bigger digit, or "10 times it" for the smaller one.
- Counting the places wrong: 100 times for next-door places, or 10 for places two apart.
- Counting the decimal point as a place.

**Visuals:** a place-value chart would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: In 88.644, the second 4 is worth what fraction of the first 4?
- Options: 1/10 of it (correct) · 1/100 of it · 1/1000 of it · 10 times it
- Explanation: The first 4 is in the hundredths place, so it is worth 0.04. The second 4 is in the thousandths place, so it is worth 0.004. 0.004 is 1/10 of 0.04, because 0.04 ÷ 10 = 0.004.
- Hint: Name the place of each 4. What is each one worth?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NBT.A.2 — Powers of 10

**Standard (CCSS, verbatim):**

> Explain patterns in the number of zeros of the product when multiplying a number by powers of 10, and explain patterns in the placement of the decimal point when a decimal is multiplied or divided by a power of 10. Use whole-number exponents to denote powers of 10.

**In the bank today:** no skill.

**Skills:**

- `math-5-powers-of-ten` (new, V33), families `move-the-point`, `zeros` and `exponents`.

**In scope:**

- Multiplying and dividing by 10, 100 and 1,000, written plainly or as 10¹ to 10³ with exponents.
- Products of a whole number up to 99 and 10¹ to 10⁴, and 10² to 10⁶ written out.
- Answers within thousandths; wrong options within ten-thousandths.

**Out of scope:** negative exponents and scientific notation (grade 8).

**Item families:**

- **Move the point** (multiple choice, DOK 1). "3.47 × 10² = ?" or "108.6 ÷ 100 = ?". Multiple choice, because a typed decimal can be written several ways (0.5, .5, 0.50) and fill-in grading matches exactly.
- **Zeros** (fill-in, DOK 1). "40 × 10³ = ?", and "How many zeros does the product 40 × 10³ end with?", where a factor that ends in 0 adds one more.
- **Exponents** (multiple choice, DOK 1). "Which is the same as 10 × 10 × 10 × 10?", "What is 10⁵ written as a whole number?", "Which is the same as 4,500?" (45 × 10²).

**Misconceptions → wrong options:**

- Moving the point one place too few or too many, or not at all.
- Moving it the wrong way: left when multiplying.
- Reading 10³ as 10 × 3 = 30.
- Counting only the exponent's zeros when the other factor ends in 0.

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: 108.6 ÷ 10² = ?
- Options: 1.086 (correct) · 10.86 · 0.1086 · 10,860
- Explanation: 10² is 100. Dividing by 100 moves each digit 2 places to the right, so 108.6 ÷ 100 = 1.086.
- Hint: Dividing by 100: does each digit move left or right, and how many places?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NBT.A.3 — Read, write and compare decimals to thousandths

**Standard (CCSS, verbatim):**

> Read, write, and compare decimals to thousandths.

The full standard has two parts: (a) read and write decimals with numerals, number names and expanded form, such as 347.392 = 3 × 100 + 4 × 10 + 7 × 1 + 3 × (1/10) + 9 × (1/100) + 2 × (1/1000); (b) compare two decimals using >, = and <.

**In the bank today:** no skill.

**Skills:**

- `math-5-decimal-place-value` (new, V33), families `read-write`, `expanded-form` and `compare`.

**In scope:**

- Whole parts 1 to 99 (0 to 20 when comparing) and decimals to thousandths.
- Number names without "and" inside the whole number, since "and" marks the point.
- Expanded form in the standard's own notation, with a 0 holding a place in every item.

**Out of scope:** ten-thousandths and beyond, except as a wrong option.

**Item families:**

- **Read and write** (multiple choice, DOK 1).
  - "A number is read out loud as six and forty-two thousandths. Which is the number?" These always need a 0 to hold a place (6.042, 6.07).
  - "How do you say 57.859 in words?"
  - The longer "Which number is …?" wording read above grade 8, so the prompt puts the number name in its own clause.
- **Expanded form** (multiple choice, DOK 2). Both directions: "Which shows 57.401 in expanded form?" and "What number is 5 × 10 + 7 × 1 + 4 × (1/10) + 1 × (1/1000)?".
- **Compare** (multiple choice, DOK 2).
  - "Which number is the greatest?" (or least), over a tenths, a hundredths and two thousandths numbers with the same whole part.
  - "Compare 0.4 and 0.385. Which is true?", where the two have different numbers of places, and sometimes the same value (0.4 and 0.400).

**Misconceptions → wrong options:**

- Leaving out the placeholder 0: 6.42 for six and forty-two thousandths.
- An extra 0: 6.0042.
- Reading the whole thing as a whole number: 6,042.
- Naming the decimal part by the wrong unit: "forty-two hundredths".
- Putting the 0 in the wrong place, or every digit one place off, in expanded form.
- The longer decimal is the greater one.
- Decimals with different numbers of digits can't be compared.

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: A number is read out loud as seventy-eight and seventeen thousandths. Which is the number?
- Options: 78.017 (correct) · 78.17 · 78.0017 · 78,017
- Explanation: "And" marks the decimal point, so the whole number is 78. Seventeen thousandths ends in the thousandths place, 3 places after the point, so it is 0.017. Together: 78.017.
- Hint: Which place does the last digit go in? Count the places after the point.

**Review:** not reviewed. Reviewer: — Date: —

## 5.NBT.A.4 — Round decimals

**Standard (CCSS, verbatim):**

> Use place value understanding to round decimals to any place.

**In the bank today:** no skill.

**Skills:**

- `math-5-decimal-place-value` (new, V33), family `round`.

**In scope:**

- Numbers below 100 with three decimal places, rounded to the nearest whole number, tenth or hundredth.
- An answer keeps the place it was rounded to: 3.0, not 3, for the nearest tenth.
- A third of the prompts give a context (a race time, a weight, a length).

**Item families:**

- **Round** (multiple choice, DOK 1). "Round 16.469 to the nearest tenth." Multiple choice, for the same reason as move the point.

**Misconceptions → wrong options:**

- Cutting off the digits instead of rounding (16.4).
- Rounding the wrong way at the next digit.
- Rounding to the wrong place (16.47 or 16).

**Visuals:** a number line between the two neighbors would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: Round 56.576 to the nearest hundredth.
- Options: 56.58 (correct) · 56.57 · 56.6 · 57
- Explanation: To round to the nearest hundredth, look at the thousandths digit. It is 6, which is 5 or more, so round up. 56.576 rounds to 56.58, because it is closer to 56.58 than to 56.57.
- Hint: Find the thousandths digit. Does it tell you to round up or down?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NBT.B.5 — Multiply multi-digit whole numbers

**Standard (CCSS, verbatim):**

> Fluently multiply multi-digit whole numbers using the standard algorithm.

**In the bank today:** no skill. Grade 4's `math-4-multiply-multidigit` (4.NBT.B.5) stops at 4 digits by 1 digit and 2 digits by 2.

**Skills:**

- `math-5-multiply-multidigit` (new), three families in `apps/api/src/families/math-5-multiply-divide.ts`.

**In scope:**

- 3 digits by 2, 4 digits by 2, and 3 digits by 3. The multiplier's digits are never 0, our choice, so every row of the algorithm has a partial product to write.
- Products below 1,000,000.

**Item families:**

- **Product** (fill-in, DOK 1). "856 × 31 = ?" The explanation shows each partial product in its place, then their sum.
- **Partial products** (multiple choice, DOK 2). "Which are the two partial products for 609 × 41?"
- **Word problem** (fill-in, DOK 2). Equal groups: stadium seats, factory output, boxes of paper. Each story keeps its larger number within what its context makes sense for.

**Misconceptions → wrong options:**

- Not shifting the tens row: 609 × 4 = 2,436 written for 609 × 40.
- Shifting it two places: 243,600.
- Multiplying by the digits in each other's places: 609 × 4 and 609 × 10.

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: Which are the two partial products for 612 × 68?
- Options: 4,896 and 36,720 (correct) · 4,896 and 3,672 · 4,896 and 367,200 · 3,672 and 48,960
- Explanation: The 8 in 68 is 8 ones, so the first partial product is 612 × 8 = 4,896. The 6 is 6 tens, or 60, so the second is 612 × 60 = 36,720. Together they make 612 × 68 = 41,616.
- Hint: What is the 6 in 68 really worth?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NBT.B.6 — Divide by 2-digit divisors

**Standard (CCSS, verbatim):**

> Find whole-number quotients of whole numbers with up to four-digit dividends and two-digit divisors, using strategies based on place value, the properties of operations, and/or the relationship between multiplication and division. Illustrate and explain the calculation by using equations, rectangular arrays, and/or area models.

**In the bank today:** no skill.

**Skills:**

- `math-5-divide-two-digit` (new), four families in `apps/api/src/families/math-5-multiply-divide.ts`.

**In scope:**

- Dividends up to 9,999 and divisors 11 to 99.
- Quotients with a 0 in the tens place now and then (3,780 ÷ 36 = 105).
- Remainders, written "43 R 5", only in multiple choice: fill-in grading can't match the many ways to type one.

**Item families:**

- **Quotient** (fill-in, DOK 1). "1,716 ÷ 44 = ?"
- **Partial quotients** (fill-in, DOK 2). "To find 5,185 ÷ 61, Ava first takes away 80 groups of 61, which is 4,880. That leaves 305. How many more groups of 61 are in 305?" The place-value strategy the standard names.
- **Remainder** (multiple choice, DOK 2). "What is 2,628 ÷ 61, with a remainder?"
- **Word problem** (fill-in, DOK 2). Equal groups or equal shares: rows of seats, boxes of pencils, crates of eggs.

**Misconceptions → wrong options:**

- A remainder as big as the divisor or bigger: 42 R 66 for 43 R 5.
- Going one group too far and subtracting backwards: 44 R 56.
- A quotient ten times too big, from a digit in the wrong place: 430 R 5.

**Visuals:** an area model would help with partial quotients. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: What is 3,754 ÷ 44, with a remainder?
- Options: 85 R 14 (correct) · 84 R 58 · 86 R 30 · 850 R 14
- Explanation: 44 × 85 = 3,740, and 3,754 − 3,740 = 14. 14 is less than 44, so no more groups of 44 fit: the quotient is 85 and the remainder is 14.
- Hint: Estimate the quotient first. Then check: is the remainder less than 44?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NBT.B.7 — Operations with decimals to hundredths

**Standard (CCSS, verbatim):**

> Add, subtract, multiply, and divide decimals to hundredths, using concrete models or drawings and strategies based on place value, properties of operations, and/or the relationship between addition and subtraction; relate the strategy to a written method and explain the reasoning used.

**In the bank today:** `math-5-decimals-operations`: 367 questions that add, subtract and multiply, in 3 generated prompt patterns. None divides.

**Skills:**

- Keep `math-5-decimals-operations`, and add the runtime family `math-5-decimals-operations.divide`.

**In scope (division):**

- A decimal by a whole number from 2 to 9 (4.8 ÷ 6); a whole number by tenths (6 ÷ 0.3); a decimal by tenths (0.66 ÷ 0.2).
- Quotients to hundredths. Multiple choice, because a typed decimal can be written several ways.

**Item families:**

- **Divide** (multiple choice, DOK 1). Dividing by tenths is explained by multiplying both numbers by 10: 0.66 ÷ 0.2 = 6.6 ÷ 2 = 3.3.

**Misconceptions → wrong options:**

- The decimal point one or two places off in the quotient: 33 or 0.33 for 3.3.

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: 0.66 ÷ 0.2 = ?
- Options: 3.3 (correct) · 33 · 0.33 · 330
- Explanation: Multiply both numbers by 10 so that you divide by a whole number: 0.66 ÷ 0.2 = 6.6 ÷ 2 = 3.3. Check: 0.2 × 3.3 = 0.66.
- Hint: Estimate first: is the answer more or less than 0.66?

**Review:** not reviewed. Reviewer: — Date: —
