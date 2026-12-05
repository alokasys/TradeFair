# Grade 3 math: item specs

**Status: draft, not yet reviewed by a teacher.** Plan Phase 0.6 pilots
that review.

## The grade's priorities, from the standards

> In Grade 3, instructional time should focus on four critical areas: (1) developing understanding of multiplication and division and strategies for multiplication and division within 100; (2) developing understanding of fractions, especially unit fractions (fractions with numerator 1); (3) developing understanding of the structure of rectangular arrays and of area; and (4) describing and analyzing two-dimensional shapes.

— CCSS Mathematics, Grade 3 introduction

## Coverage today and the plan

Grade 3 has 25 standards. 10 had a skill when these specs were written (14 since v1.41.0), but those skills are
shallower than their question counts suggest, and several go beyond grade
3. Measured from the seed bank on 2026-10-29:

| Skill | Questions | What they really are |
|---|---|---|
| `math-3-round-numbers` | 288 | 1 prompt template ("Round N to the nearest N.") |
| `math-3-area` | 403 | 400 share one template ("A rectangle is N units long and N units wide. What is its area?") |
| `math-3-perimeter` | 403 | 400 share the matching perimeter template; 1 finds a side from the perimeter |
| `math-3-tell-time-minute` | 722 | 720 share one clock description; only 1 is about a time interval, half of 3.MD.A.1 |
| `math-3-fractions-compare` | 152 | 150 share one template; 107 use denominators outside 2, 3, 4, 6, 8 |
| `math-3-fractions-unit` | 35 | 7 templates; 15 use denominators outside 2, 3, 4, 6, 8 |
| `math-3-multiply-facts` | 218 | 4 templates; 90 use a factor of 10–12, and 14 have products over 100 |
| `math-3-divide-facts` | 145 | 2 templates; 63 have a divisor or quotient over 9, and 10 have dividends over 100 |
| `math-3-multiply-multiples-10` | 73 | 72 share one template; none uses × 10 |

**What counts is distinct item families per skill, not the number of
questions.** Grade 3's limits ("denominators 2, 3, 4, 6, and 8"; products
of one-digit numbers) also mean pruning, not only adding.

A wording bug: 78 area and perimeter prompts say "1 units". Fix it when
Phase 1 rebuilds those families.

| Standard | Today | Plan | Needs visuals |
|---|---|---|---|
| 3.OA.A.1 | `math-3-multiplication-meaning` (3 runtime families, v1.40.0) | built | helpful (arrays) |
| 3.OA.A.2 | `math-3-division-meaning` (3 runtime families, v1.41.0) | built | no |
| 3.OA.A.3 | none | `math-3-multiply-divide-word-problems` | no |
| 3.OA.A.4 | `math-3-unknown-factor` (6 runtime families, v1.38.0) | built | no |
| 3.OA.B.5 | none | `math-3-properties-multiplication` | no |
| 3.OA.B.6 | `math-3-unknown-factor` (shared) | built | no |
| 3.OA.C.7 | multiply-facts, divide-facts | keep; prune products and dividends over 100; runtime families | no |
| 3.OA.D.8 | none | `math-3-two-step-word-problems` | no |
| 3.OA.D.9 | none | `math-3-arithmetic-patterns` | no |
| 3.NBT.A.1 | round-numbers (1 template) | keep; add families | no |
| 3.NBT.A.2 | none | `math-3-add-within-1000`, `math-3-subtract-within-1000` | no |
| 3.NBT.A.3 | multiply-multiples-10 (73) | keep; expand | no |
| 3.NF.A.1 | fractions-unit (23 since v1.59.2, pruned) | keep; expand | helpful (fraction models) |
| 3.NF.A.2 | none | `math-3-fractions-number-line` | **essential** (number line) |
| 3.NF.A.3 | fractions-compare (only part D; 59 since v1.59.2, pruned) | + `math-3-fractions-equivalent` | helpful |
| 3.MD.A.1 | tell-time-minute | + `math-3-elapsed-time` | helpful (clock) |
| 3.MD.A.2 | none | `math-3-mass-liquid-volume` | helpful (scales) |
| 3.MD.B.3 | none | `math-3-scaled-graphs` | **essential** (graphs) |
| 3.MD.B.4 | none | `math-3-measure-line-plots` | **essential** (ruler, line plot) |
| 3.MD.C.5 | area | new families in `math-3-area` | helpful (tilings) |
| 3.MD.C.6 | area (tagged, no items count squares) | new family in `math-3-area` | **essential** (grid) |
| 3.MD.C.7 | area (only part B) | + `math-3-area-decompose` | helpful |
| 3.MD.D.8 | perimeter | new families | optional |
| 3.G.A.1 | none | `math-3-quadrilaterals` | helpful |
| 3.G.A.2 | none | `math-3-partition-shapes` | **essential** (partitioned shapes) |

## What this means for Phase 1

- **Build text-ready skills first.** These need no visuals and include the
  highest-priority area, multiplication and division:
  - 3.OA (all nine);
  - 3.NBT.A.2;
  - 3.NF.A.3;
  - 3.MD.A.1 intervals, 3.MD.A.2 and 3.MD.D.8.

  They're well suited to runtime generators.
- **Visual support is a prerequisite for 5 standards:**
  - number lines (3.NF.A.2);
  - graphs (3.MD.B.3);
  - rulers and line plots (3.MD.B.4);
  - grids (3.MD.C.6);
  - partitioned shapes (3.G.A.2).

  The bank has 0 images today. Generated SVG with a text description for
  read-aloud would serve all five, and also clocks, arrays and fraction
  models. Add it to the plan as an early Phase 1 item.
- **Count:** 18 new skills take grade 3 from 9 skills to 27, at least one
  per standard. Splitting further into sub-skills (plan 3.1) comes after
  review.
