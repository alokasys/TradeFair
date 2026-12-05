# Kindergarten math — counting, operations and teen numbers (stage 1)

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All five skills are runtime families in `apps/api/src/families/math-K-number.ts`, created by migration V34. Every question is multiple choice, and every answer can be worked out from what's on screen: pictures to count, or numbers in the words. How the pictures are laid out is in the [README](README.md).

## K.CC.A.3 and K.CC.B.5 — How many?

**Standards (CCSS, verbatim):**

> K.CC.A.3: Write numbers from 0 to 20. Represent a number of objects with a written numeral 0-20 (with 0 representing a count of no objects).
>
> K.CC.B.5: Count to answer "how many?" questions about as many as 20 things arranged in a line, a rectangular array, or a circle, or as many as 10 things in a scattered configuration; given a number from 1-20, count out that many objects.

**In the bank today:** `math-K-count-to-10` and `math-K-count-to-20` count pictures, but they are tagged K.CC.A.1–2, and before v1.61.0 all the pictures sat in one unbroken line.

**Skill:** `math-K-how-many`.

**In scope:**

- 1 to 20 pictures in rows of five, or in a rectangle of 2 to 5 rows of 2 to 5.
- 0: an empty nest, jar or basket.
- Counting out: pick the group that has a given number, from 3 to 15.

**Out of scope:** a circle and a scattered configuration. Both need a drawn figure, because emoji can only sit in rows.

**Item families:**

- **Count** (multiple choice, DOK 1). "How many dogs are there?" over the pictures. About 1 in 12 is an empty container.
- **Count out** (multiple choice, DOK 1). "Which group has 7 ducks?" The four choices are groups of the same picture, sized n and three numbers near it.

**Misconceptions → wrong options:** counting one picture twice or skipping one (one off); losing your place between rows (two or three off); not knowing that 0 is a number for "none".

**Example:**

- Prompt: How many ducks are there? 🦆🦆🦆🦆🦆 🦆🦆🦆🦆🦆 🦆🦆🦆🦆🦆 🦆🦆🦆
- Options: 18 (correct) · 19 · 15 · 17
- Explanation: Count each duck one time. The last number you say tells how many: there are 18 ducks.

**Review:** not reviewed. Reviewer: — Date: —

## K.CC.B.4 — One more, and the same count

**Standard (CCSS, verbatim):**

> Understand the relationship between numbers and quantities; connect counting to cardinality.
> - A. When counting objects, say the number names in the standard order, pairing each object with one and only one number name and each number name with one and only one object.
> - B. Understand that the last number name said tells the number of objects counted. The number of objects is the same regardless of their arrangement or the order in which they were counted.
> - C. Understand that each successive number name refers to a quantity that is one larger.

**In the bank today:** no skill.

**Skill:** `math-K-one-more`.

**In scope:**

- One more joining a group of 1 to 19 (C). The picture shows the group, then the one that joins.
- The same count after moving, mixing, spreading out, or counting the other way (B), from 4 to 20. These have no pictures on purpose: the point is knowing the count can't change without recounting.

**Out of scope:** part A on its own, which is the act of counting rather than something to choose. Every counting question practises it.

**Item families:**

- **One more** (multiple choice, DOK 1). "There are 6 frogs. 1 more frog hops in. How many frogs are there now?"
- **Same count** (multiple choice, DOK 2). "Ana counts 12 stars in a row. Then Ana puts them in a circle. How many stars are there now?"

**Misconceptions → wrong options:** the number before one more joined; a new arrangement means a new number (one more or one less).

**Review:** not reviewed. Reviewer: — Date: —

## K.OA.A.3 — Numbers in two parts

**Standard (CCSS, verbatim):**

> Decompose numbers less than or equal to 10 into pairs in more than one way, e.g., by using objects or drawings, and record each decomposition by a drawing or equation (e.g., 5 = 2 + 3 and 5 = 4 + 1).

**In the bank today:** no skill.

**Skill:** `math-K-number-pairs`.

**In scope:** totals from 2 to 10, split into two parts of at least 1. Equations are written the standard's way, total first.

**Item families:**

- **Two kinds** (multiple choice, DOK 1). "There are 7 pets. 3 are cats. The rest are dogs. How many dogs are there?" The cats and dogs are shown.
- **Equation** (multiple choice, DOK 1). "7 = 3 + ?" over 7 dots, or "7 = ? + 3" with no dots. The session page shows pictures under the words only after a "?" or ".".
- **Another way** (multiple choice, DOK 2). "2 and 4 make 6. Which two numbers also make 6?" The wrong pairs make one more or one less than the total.

**Misconceptions → wrong options:** the part already given; the total; adding the total and the part (7 + 3); a pair that makes a neighbouring number.

**Review:** not reviewed. Reviewer: — Date: —

## K.OA.A.4 — Make 10

**Standard (CCSS, verbatim):**

> For any number from 1 to 9, find the number that makes 10 when added to the given number, e.g., by using objects or drawings, and record the answer with a drawing or equation.

**In the bank today:** no skill.

**Skill:** `math-K-make-ten`.

**Item families:**

- **Ten-frame** (multiple choice, DOK 1). A ten-frame with 1 to 9 dots in one of six colors: "How many more dots make 10?"
- **Equation** (multiple choice, DOK 1). "6 + ? = 10", "? + 6 = 10", "10 = 6 + ?", or a story with the pictures: "Ben has 6 crayons. How many more crayons does Ben need to have 10?"

**Misconceptions → wrong options:** the number of dots already there; adding to 10 instead (6 + 10); one off.

**Review:** not reviewed. Reviewer: — Date: —

## K.NBT.A.1 — Teen numbers

**Standard (CCSS, verbatim):**

> Compose and decompose numbers from 11 to 19 into ten ones and some further ones, e.g., by using objects or drawings, and record each composition or decomposition by a drawing or equation (such as 18 = 10 + 8); understand that these numbers are composed of ten ones and one, two, three, four, five, six, seven, eight, or nine ones.

**In the bank today:** no skill.

**Skill:** `math-K-teen-numbers`.

**Item families:**

- **Count** (multiple choice, DOK 1). A full ten-frame in one color and 1 to 9 more in another: "How many dots are there?"
- **Ten and ones** (multiple choice, DOK 1), in four forms:
  - "Which is the same as 16?", with 10 + 6 against 1 + 6, 10 + 5 and 10 + 7;
  - "16 = 10 + ?";
  - "10 + 6 = ?";
  - a story: "Ana has a box of 10 crayons and 6 more crayons. How many crayons does Ana have?"

**Misconceptions → wrong options:** the ones alone (forgetting the ten); the digits reversed (31 for 13); reading 16 as 1 and 6.

**Review:** not reviewed. Reviewer: — Date: —

## K.OA.A.5 — Fluency within 5

**Standard (CCSS, verbatim):**

> Fluently add and subtract within 5.

`math-K-add-within-5` and `math-K-subtract-within-5` are that practice: sums and differences within 5, and short stories. V34 adds K.OA.A.5 to their tags, which had only K.OA.A.1 and A.2.
