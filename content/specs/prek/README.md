# Pre-K (ages 3–5)

Item specs for Pre-K, added in v1.55.0. **Status: draft, not yet reviewed by a teacher.**

**Standards:** no Common Core standards cover Pre-K, so skills carry no `ccss_standards`. The reference for a later mapping is the Head Start Early Learning Outcomes Framework (ELOF), preschool domains. Codes aren't tagged yet because they haven't been checked against the published framework.

**How Pre-K questions work** (`apps/api/src/families/prek.ts`, session page):

- **Answering:** tap only, always multiple choice, with no typing.
- **Choices:** pictures (emoji), numerals, letters, or a picture with its word ("🐻 bear"). The tiles have no A–D letters, which would collide with "Find the letter B".
- **Prompts:** short, at or below reading grade 2 when 6 words or more. Pictures in a prompt sit on their own rows under the words: one row per group, or rows of five when counting.
- **Read aloud:** each question reads its prompt aloud when it appears, without the pictures or the choices. Speech would otherwise say "dog face, dog face" and count for the child, or name the answer.
- **Sessions:** the repeat check compares the words, any figure and the set of choices, so "Which one is the biggest?" with other animals is a new question.

## Skills and families

| Skill | Families | Notes |
| --- | --- | --- |
| `math-PK-count` | how many (1–10, mostly 1–5); which group has n | Groups in rows of five, like a five-frame. |
| `math-PK-numbers` | find the number 0–10 | Look-alike numerals offered together (6/9, 1/7, 2/5, 3/8). |
| `math-PK-more-fewer` | which has the most / fewest | Groups in the prompt, single-picture choices, so the answer is never the longest tile. |
| `math-PK-shapes` | find the shape; how many corners | Circle, square, triangle, star, heart, diamond; corners for triangle, square, circle. |
| `math-PK-patterns` | what comes next | AB, AAB, ABB, ABC units over fruit, animals, shapes, sky and vehicles. |
| `math-PK-sizes` | biggest / smallest | Four pictures from four size tiers; the answer is at least twice the next nearest (a car was dropped: about as long as an elephant). |
| `ela-PK-letters` | find the big / small letter | Look-alike letters offered together (b/d/p/q, M/N/W/V…). |
| `ela-PK-sounds` | starts with the same sound | Single consonant onsets only; a hard c counts as /k/. |
| `ela-PK-rhymes` | rhymes with | Twelve rhyme sets; wrong choices come from other sets. |
| `science-PK-animals` | what says "moo"; which can fly / lives in water | |
| `social_studies-PK-feelings` | which face looks…; how might you feel | Surprised and scared faces never appear together. A story's other plausible feelings are never offered as wrong choices. |

## Checks

- **Judges:** the family tests and `e2e/16-prek.spec.ts` judge every answer from tables written apart from the generator. They count pictures and use shape names, rough real sizes in centimetres, first sounds, rhyme endings, animal sounds and story feelings.
- **e2e:** it also checks that there are no A–D letters, that the prompt reads itself, and that a Pre-K question passes axe.

**Review:** not reviewed. Reviewer: — Date: —
