# Grade 5 math — Number & Operations—Fractions (NF)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.** Covers 5.NF.A.1–A.2 and 5.NF.B.3, B.5, B.6 and B.7. 5.NF.B.4 has a skill already and isn't specified yet.

There's no official denominator limit in grade 5. Our choice: denominators 2, 3, 4, 5, 6, 8, 10 and 12, with a least common denominator of at most 24.

## 5.NF.A.1 — Add and subtract fractions with unlike denominators

**Standard (CCSS, verbatim):**

> Add and subtract fractions with unlike denominators (including mixed numbers) by replacing given fractions with equivalent fractions in such a way as to produce an equivalent sum or difference of fractions with like denominators. For example, 2/3 + 5/4 = 8/12 + 15/12 = 23/12. (In general, a/b + c/d = (ad + bc)/bd.)

**In the bank today:** no skill. Grade 4's `math-4-fractions-add-sub` (4.NF.B.3) uses like denominators only.

**Skills:**

- `math-5-fractions-unlike` (new, V35), three families in `apps/api/src/families/math-5-fractions.ts`.

**In scope:**

- Proper fractions in simplest form, and mixed numbers with wholes 1 to 5.
- Pairs where one denominator divides the other (1/2 + 3/4) as well as pairs that need a new one (2/3 + 1/4).
- A choice that is one fraction or mixed number is in simplest form, right and wrong alike, so simplest form never marks the answer. Results over 1 are mixed numbers.

**Item families:**

- **Add or subtract** (multiple choice, DOK 1). "1/6 + 1/4 = ?" Multiple choice, because fill-in grading matches exactly and 5/12, 10/24 and 0.41… are all ways to write one answer.
- **Common denominator** (multiple choice, DOK 2). "To add 1/6 + 1/4, which sum with a common denominator can you use instead?" The standard's own step. Only one choice is a correct renaming; a valid but different one (4/24 + 6/24) is never offered as wrong.
- **Mixed numbers** (multiple choice, DOK 2). "1 1/3 + 3 3/4 = ?" and "3 1/2 − 1 2/3 = ?", about half of them with a carry or a regrouping. Without one, the wrong choice is a carry or regrouping that isn't needed.

**Misconceptions → wrong options:**

- Adding (or subtracting) the numerators and the denominators: 1/6 + 1/4 = 2/10.
- A common denominator, but the numerators left as they were: 2/12.
- Renaming by adding the same number to the top and bottom: 1/2 → 3/4 instead of 2/4.
- Renaming right, then adding the denominators too: 5/24.
- Mixed numbers: forgetting the carried 1, or regrouping by subtracting the smaller fraction from the larger.
- Adding instead of subtracting.

**Visuals:** fraction bars would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: 1 1/3 + 3 3/4 = ?
- Options: 5 1/12 (correct) · 4 1/12 · 4 4/7 · 4 1/3
- Explanation: Use the common denominator 12: 1 1/3 = 1 4/12 and 3 3/4 = 3 9/12. 1 + 3 = 4, and 4/12 + 9/12 = 13/12. That is more than 1, so it adds 1 to the whole number. So 1 1/3 + 3 3/4 = 5 1/12.
- Hint: Add the fractions first. Do they make more than 1?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NF.A.2 — Fraction word problems and reasonableness

**Standard (CCSS, verbatim):**

> Solve word problems involving addition and subtraction of fractions referring to the same whole, including cases of unlike denominators, e.g., by using visual fraction models or equations to represent the problem. Use benchmark fractions and number sense of fractions to estimate mentally and assess the reasonableness of answers. For example, recognize an incorrect result 2/5 + 1/2 = 3/7, by observing that 3/7 < 1/2.

**In the bank today:** no skill.

**Skills:**

- `math-5-fraction-word-problems` (new, V35), two families in `apps/api/src/families/math-5-fractions.ts`.

**In scope:**

- Stories about one whole: miles run, cups in a recipe, hours, a ribbon, a pizza. Three join and three take away or compare.
- Units in every choice ("1 1/4 miles", "5/12 cup").
- The standard's own reasonableness check, with the "add across" result as the claim.

**Item families:**

- **Story** (multiple choice, DOK 2). "Maya ran 1/2 mile on Monday and 3/4 mile on Tuesday. How far did she run on the two days together?"
- **Reasonable?** (multiple choice, DOK 3). "Sam says 1/6 + 1/4 = 2/10. Without finding the exact sum, how can you tell this is wrong?" Adding across always gives a fraction between the two addends, so it is always less than the larger one, which the sum can't be.

**Misconceptions → wrong options:**

- Story: adding across, numerators over the common denominator, and the opposite operation.
- Reasonable?: a bigger denominator means a bigger fraction; the sum of two fractions under 1 must be under 1; unlike fractions can't be added.

**Visuals:** fraction bars or a number line would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: Lena says 1/4 + 1/2 = 2/6. Without finding the exact sum, how can you tell this is wrong?
- Options: 2/6 is less than 1/2, but 1/2 plus more must be greater than 1/2. (correct) · 2/6 has a greater denominator than both fractions, so it is too big. · 2/6 is greater than 1, but the sum of two fractions less than 1 must be less than 1. · 1/4 and 1/2 have different denominators, so they can't be added.
- Explanation: Adding 1/4 to 1/2 makes something bigger than 1/2. But 2/6 is less than 1/2, so it can't be the sum. Adding the numerators and the denominators is the mistake: the real sum is 3/4.
- Hint: Which of the two fractions is bigger? Compare 2/6 with it.

**Review:** not reviewed. Reviewer: — Date: —

## 5.NF.B.3 — A fraction is a division

**Standard (CCSS, verbatim):**

> Interpret a fraction as division of the numerator by the denominator (a/b = a ÷ b). Solve word problems involving division of whole numbers leading to answers in the form of fractions or mixed numbers, e.g., by using visual fraction models or equations to represent the problem. For example, interpret 3/4 as the result of dividing 3 by 4, noting that 3/4 multiplied by 4 equals 3, and that when 3 wholes are shared equally among 4 people each person has a share of size 3/4. If 9 people want to share a 50-pound sack of rice equally by weight, how many pounds of rice should each person get? Between what two whole numbers does your answer lie?

**In the bank today:** no skill.

**Skills:**

- `math-5-fraction-as-division` (new, V35), four families in `apps/api/src/families/math-5-fraction-multiply.ts`.

**In scope:**

- Whole numbers 2 to 12 with no common factor, so a/b is already in simplest form.
- Shares of less than one (3 pizzas among 4 friends) and of more than one (5 pounds of rice among 2 people).
- The standard's two examples, with other numbers: 3/4 × 4 = 3, and the sack of rice.

**Item families:**

- **Which fraction?** (multiple choice, DOK 1). "Which fraction is equal to 2 ÷ 3?"
- **Times back** (fill-in, DOK 2). "2/3 × 3 = ?" and "2 ÷ ? = 2/3".
- **Share** (multiple choice, DOK 2). "4 friends share 3 pizzas equally. How much does each friend get?"
- **Between** (multiple choice, DOK 2). "8 people share a 37-pound sack of rice equally. Each share is between which two whole numbers of pounds?", or "49/8 is between which two whole numbers?"

**Misconceptions → wrong options:**

- Dividing the bigger number by the smaller, whichever is written first: 3/2 for 2 ÷ 3.
- One piece instead of the share: 1/4 or 1/3.
- Dropping the remainder (2 pounds), or putting it over the dividend (2 1/5 pounds for 5 ÷ 2).
- A share between 0 and 1, from the flipped division.

**Visuals:** pizzas cut into equal pieces would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: An 11-meter rope is cut into 3 equal pieces. How long is each piece?
- Options: 3 2/3 meters (correct) · 3 meters · 3 2/11 meters · 3/11 meter
- Explanation: Each share is 11 ÷ 3 = 11/3. 11 ÷ 3 is 3 with 2 left over, and the 2 left over is shared too: 2/3 more each. So each gets 3 2/3 meters.
- Hint: Write the share as a division. Then share what is left over, too.

**Review:** not reviewed. Reviewer: — Date: —

## 5.NF.B.4 — Multiplying a fraction by a whole number or a fraction

**Standard (CCSS, verbatim):**

> Apply and extend previous understandings of multiplication to multiply a fraction or whole number by a fraction.

The two parts: (a) interpret the product (a/b) × q as a parts of a partition of q into b equal parts, or equivalently a × q ÷ b; (b) find the area of a rectangle with fraction side lengths by tiling it with unit squares of unit-fraction side lengths, and show that the area is the same as multiplying the side lengths.

**In the bank today:** `math-5-fractions-multiply`, 354 questions, all a fraction times a fraction ("2/3 × 3/5 = ?"). None multiplies a fraction by a whole number, says what a/b × q means, or finds an area.

**Skills:**

- `math-5-fractions-multiply` keeps its stored questions and gets four families in `apps/api/src/families/math-5-fraction-area.ts` (v1.67.0).

**In scope:**

- A proper fraction in simplest form with a denominator from 2 to 12, times a whole number from 2 to 12, in both orders (our choice).
- Answers as a whole number, a proper fraction or a mixed number in simplest form, the same as the wrong options.
- Tiling: a unit square split into 2 to 6 rows of as many small squares, so each small square has unit-fraction sides (our choice).
- Areas of rectangles with proper fraction sides, denominators 2 to 10 (our choice).

**Item families:**

- **Fraction times a whole number** (multiple choice, DOK 1). "12 × 3/5 = ?"
- **Split and take** (multiple choice, DOK 2). "Leo cuts a 10-foot board into 3 equal pieces and keeps 2 of them. Which expression gives the number of feet Leo keeps?" The right choice is 2/3 × 10.
- **Area from tiles** (multiple choice, DOK 2). A unit square split into small squares, with a rectangle of them shaded: "What is the area of the shaded rectangle?"
- **Area by multiplying** (multiple choice, DOK 1). "A rug is 3/8 yard long and 1/6 yard wide. What is its area?"

**Misconceptions → wrong options:**

- Multiplying the numerator and the denominator by the whole number (2/3 × 4 = 8/12), which leaves the fraction's value unchanged.
- Dividing by the whole number instead (2/3 × 4 = 2/12).
- Writing the whole number in front as a mixed number (4 × 2/3 = 4 2/3).
- Turning the fraction over (3/2 × 4).
- For a split: one part only (1/3 × 10), or the parts added to the whole (2/3 + 10).
- For an area: counting the shaded squares as square units, putting them over one row instead of the whole square, comparing shaded with unshaded, adding the sides, or the perimeter.
- Multiplying the numerators but adding the denominators.

**Visuals:** helpful. The tiling family draws the unit square on the existing partition figure, with its text alternative giving the rows, the parts and what is shaded.

**Example (multiple choice):**

- Prompt: 12 × 3/5 = ?
- Options: 7 1/5 (correct) · 3 · 12 3/5 · 20
- Explanation: 12 × 3/5 is the same as 3/5 × 12. 3/5 × 12 means: split 12 into 5 equal parts and take 3 of them. That is 3 × 12 ÷ 5, and 3 × 12 = 36. So 3/5 × 12 = 36/5 = 7 1/5.
- Hint: Multiply the whole number by the numerator. Then divide by the denominator.

**Review:** not reviewed. Reviewer: — Date: —

## 5.NF.B.5 — Multiplying as resizing

**Standard (CCSS, verbatim):**

> Interpret multiplication as scaling (resizing), by:

The two parts: (a) comparing the size of a product to the size of one factor on the basis of the size of the other factor, without multiplying; (b) explaining why multiplying by a fraction greater than 1 gives a product greater than the given number, why multiplying by a fraction less than 1 gives a smaller one, and relating a/b = (n × a)/(n × b) to multiplying a/b by 1.

**In the bank today:** no skill.

**Skills:**

- `math-5-multiply-scaling` (new, V35), three families in `apps/api/src/families/math-5-fraction-multiply.ts`.

**In scope:**

- Whole numbers 12 to 480 times fractions less than 1, equal to 1 (5/5) or greater than 1 (11/2, or 5 1/2 as a mixed number).
- Both orders: 3/5 × 277 and 277 × 3/5.

**Item families:**

- **Compare to the factor** (multiple choice, DOK 2). "Without multiplying, how does 277 × 3/5 compare with 277?" Two in five are less, two greater and one equal.
- **Which product?** (multiple choice, DOK 2). "Which product is greater than 60?", where one fraction is on that side of 1, two are on the other, and one equals 1.
- **Times one** (multiple choice, DOK 2). "3/5 × 6/6 = 18/30. How does 18/30 compare with 3/5?"

**Misconceptions → wrong options:**

- Multiplying always makes a number bigger.
- A fraction equal to 1 (6/6) still changes the number.
- Bigger numbers in a fraction mean a bigger fraction; smaller pieces mean a smaller one.
- You can't tell without multiplying.

**Visuals:** none needed.

**Example (multiple choice):**

- Prompt: Without multiplying, how does 11/2 × 278 compare with 278?
- Options: It is greater than 278. (correct) · It is less than 278. · It is equal to 278. · You can’t tell without multiplying.
- Explanation: 11/2 is greater than 1, so 11/2 × 278 is 278 plus another part of 278. It is greater than 278.
- Hint: Is 11/2 less than 1, equal to 1, or greater than 1?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NF.B.6 — Fraction multiplication problems

**Standard (CCSS, verbatim):**

> Solve real world problems involving multiplication of fractions and mixed numbers, e.g., by using visual fraction models or equations to represent the problem.

**In the bank today:** no skill. `math-5-fractions-multiply` (5.NF.B.4) has one hand-written story among 354 bare products.

**Skills:**

- `math-5-fraction-multiply-problems` (new, V35), three families in `apps/api/src/families/math-5-fraction-multiply.ts`.

**In scope:**

- A fraction of a group of up to 100, with a whole-number answer, as fill-in.
- A part of a part, with denominators up to 8.
- A mixed number times 2 to 6, in the fractions each context uses: cups in halves to eighths, a movie under 3 hours.

**Item families:**

- **Of a group** (fill-in, DOK 2). "A farm has 60 animals, and 3/5 of them are chickens. How many chickens are on the farm?"
- **Part of a part** (multiple choice, DOK 2). "7/8 of a garden is planted with vegetables. 1/2 of the vegetable part has tomatoes. What fraction of the whole garden has tomatoes?"
- **Mixed number times a whole** (multiple choice, DOK 2). "A recipe uses 2 2/3 cups of flour. How many cups of flour are needed for 3 batches?"

**Misconceptions → wrong options:**

- Part of a part: adding across, subtracting, or dividing instead of multiplying.
- Mixed number times a whole: multiplying only the whole number, adding instead of multiplying, or multiplying only the fraction.

**Visuals:** an area model would help with a part of a part. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: Sam has 3/4 of a pan of brownies left. Sam gives 2/5 of those brownies to friends. What fraction of the whole pan does Sam give away?
- Options: 3/10 (correct) · 7/20 · 5/9 · 1 7/8
- Explanation: 2/5 of 3/4 of the pan is 2/5 × 3/4 = 6/20 = 3/10 of the whole pan. "Of" a part means multiply.
- Hint: Is the second fraction a part of the whole pan, or a part of the first part?

**Review:** not reviewed. Reviewer: — Date: —

## 5.NF.B.7 — Unit fractions and whole numbers

**Standard (CCSS, verbatim):**

> Apply and extend previous understandings of division to divide unit fractions by whole numbers and whole numbers by unit fractions.

Its parts: (a) a unit fraction divided by a whole number, such as 1/3 ÷ 4; (b) a whole number divided by a unit fraction, such as 4 ÷ 1/5; (c) real-world problems with either.

**In the bank before v1.64.0:** `math-5-fractions-divide` had 356 questions. 351 were generated, and every one divided a fraction by a fraction ("1/2 ÷ 3/4"). That is grade 6 (6.NS.A.1), which `math-6-divide-fractions` covers. The 5 hand-written items fit the standard.

**Skills:**

- Keep `math-5-fractions-divide`. Its generator is removed, and three runtime families in `apps/api/src/families/math-5-stored-skills.ts` take its place. The 73 grade-6 questions that grade 5's identical prompts used to block now reach `math-6-divide-fractions`.

**In scope:**

- Unit fractions 1/2 to 1/10 (not 1/7 or 1/9), and whole numbers 2 to 9.

**Item families:**

- **Unit fraction by a whole number** (multiple choice, DOK 1). "1/5 ÷ 4 = ?"
- **Whole number by a unit fraction** (fill-in, DOK 1). "4 ÷ 1/5 = ?", whose answer is always a whole number.
- **Story** (multiple choice, DOK 2). Sharing ("4 friends share 1/5 pound of chocolate equally") or counting how many fit ("How many 1/4-cup servings are in 3 cups of raisins?").

**Misconceptions → wrong options:**

- Multiplying instead of dividing: 4/5 for 1/5 ÷ 4.
- Flipping the fraction: 5/4.
- Adding the whole number to the denominator: 1/9.

**Visuals:** a strip cut into parts would help. Text-only is acceptable.

**Example (multiple choice):**

- Prompt: 4 friends share 1/5 pound of chocolate equally. How much chocolate does each friend get?
- Options: 1/20 pound (correct) · 4/5 pound · 1 1/4 pounds · 1/9 pound
- Explanation: Divide: 1/5 ÷ 4 = 1/20, because 4 equal parts of 1/5 are each 1/20 of the whole. Each gets 1/20 pound.
- Hint: Is 1/5 being shared into 4 parts, or are you counting how many 1/5s fit?

**Review:** not reviewed. Reviewer: — Date: —
