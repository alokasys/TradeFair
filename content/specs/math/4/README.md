# Grade 4 math: item specs

**Status: draft, not yet reviewed by a teacher.**

## The grade's priorities, from the standards

The CCSS Grade 4 introduction
(<https://www.thecorestandards.org/Math/Content/4/introduction/>) names
three critical areas. In summary:

1. multi-digit multiplication, and division with multi-digit dividends;
2. fraction equivalence, adding and subtracting fractions with like
   denominators, and multiplying a fraction by a whole number;
3. analyzing and classifying shapes by their properties: parallel and
   perpendicular sides, angle measures and symmetry.

Official limits, verbatim:

- NF: "Grade 4 expectations in this domain are limited to fractions with denominators 2, 3, 4, 5, 6, 8, 10, 12, and 100."
- NBT: "Grade 4 expectations in this domain are limited to whole numbers less than or equal to 1,000,000."

## Coverage today and the plan

Grade 4 has 28 standards. 22 had a skill on 2026-11-14, when these specs
were started. Measured from the seed bank that day:

| Skill | Questions | Prompt patterns* | Prompt or answer uses a denominator outside the NF list |
|---|---|---|---|
| `math-4-fractions-add-sub` | 606 | 5 | 499 (7, 9, 11, 13–18, 20) |
| `math-4-fractions-equivalent` | 51 | 6 | 29 (9, 16, 18 and more) |
| `math-4-fractions-multiply-whole` | 48 | 5 | 19 |
| `math-4-round-compare` | 606 | 7 | — |
| `math-4-add-subtract-multidigit` | 306 | 6 | — |
| `math-4-multiply-multidigit` | 306 | 4 | — |
| `math-4-divide-multidigit` | 306 | 4 | — |
| `math-4-area-perimeter` | 306 | 7 | — |

\* Prompts that are the same once every number is replaced.

As in grade 3, the fraction skills needed pruning as well as new families. Since v1.59.2 every prompt and answer in them is within the list: `fractions-add-sub` has 213 questions, `fractions-equivalent` 56 and `fractions-multiply-whole` 46. Wrong choices may still show another denominator when that is the misconception they stand for (2/10 + 3/10 = 5/20).

| Standard | Today | Plan | Needs visuals |
|---|---|---|---|
| 4.OA.A.3 | none | `math-4-multistep-word-problems` (3 runtime families, v1.58.0), including remainders | no |
| 4.NBT.A.1 | none | `math-4-place-value-times-ten` (4 runtime families, v1.58.0) | no |
| 4.NF.A.2 | none | `math-4-compare-fractions` (4 runtime families, v1.57.0) | helpful (fraction bars) |
| 4.NF.C.5 | none | `math-4-tenths-hundredths` (3 runtime families, v1.57.0) | helpful (10-by-10 grid) |
| 4.MD.B.4 | none | `math-4-line-plots-fractions` (3 runtime families, v1.59.0), on the line plot in eighths | **essential** (line plot) |
| 4.MD.C.7 | none | `math-4-angles-add` (4 runtime families, v1.59.0), on a new angle figure | **essential** (angle diagram) |

Specs: [NF.md](NF.md), [NBT.md](NBT.md), [OA.md](OA.md), [MD.md](MD.md).

With v1.59.0 every grade-4 standard has a skill, and v1.59.2 pruned the fraction skills' off-limit denominators.
