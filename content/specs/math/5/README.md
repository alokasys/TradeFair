# Grade 5 math: item specs

**Status: draft, not yet reviewed by a teacher.**

## The grade's priorities, from the standards

The CCSS Grade 5 introduction
(<https://www.thecorestandards.org/Math/Content/5/introduction/>) names
three critical areas. In summary:

1. adding and subtracting fractions fluently, and multiplying fractions
   and dividing them in limited cases (a unit fraction by a whole number,
   or a whole number by a unit fraction);
2. dividing by 2-digit divisors, bringing decimals into the place-value
   system, and operating with decimals to hundredths;
3. volume.

Grade 5 has no official number limits like grade 4's. Decimals go to
thousandths (5.NBT.A.3), and decimal operations to hundredths (5.NBT.B.7).

## Coverage today and the plan

Grade 5 has 26 standards. 10 had a skill on 2026-11-15, when these specs
were started. Measured from the seed bank that day:

| Skill | Questions | What doesn't fit its standard |
|---|---|---|
| `math-5-order-operations` (5.OA.A.1) | 503 | 377 have no parentheses, brackets or braces, which are what the standard is about. 7 have negative answers ("1 × 1 - 4 = ?" → -3), which are grade 7. **v1.64.0:** the 7 dropped; families with brackets and braces added. |
| `math-5-patterns` (5.OA.B.3) | 206 | 201 ask for the next number of one pattern, which is grade 4 (4.OA.C.5). The standard asks for two patterns and the relationship between their terms. **v1.64.0:** replaced by two-pattern families. **v1.71.0:** the pairs graphed. |
| `math-5-decimals-operations` (5.NBT.B.7) | 367 | No division, which the standard includes. A runtime family adds it (v1.62.0). |
| `math-5-fractions-multiply` (5.NF.B.4) | 354 | All multiply a fraction by a fraction. Nothing multiplies by a whole number, says what a/b × q means, or finds an area. **v1.67.0:** families added for both. |
| `math-5-fractions-divide` (5.NF.B.7) | 356 | 351 divide a fraction by a fraction ("1/2 ÷ 3/4"), which is grade 6 (6.NS.A.1). The standard limits grade 5 to a unit fraction divided by a whole number and a whole number divided by a unit fraction. **v1.64.0:** replaced by families in that scope. |
| `math-5-volume` (5.MD.C.3–5) | 337 | 91 prompts say "1 units". **v1.64.0:** fixed. All but two give three edges; nothing counts unit cubes, uses base × height, or adds two boxes. **v1.67.0:** `math-5-volume-cubes` (V39) on a new cubes figure, and formula families. |
| `math-5-coordinate-plane` (5.G.A.1–2) | 211 | All text only (first quadrant since v1.53.1; see [G.md](G.md)). **v1.71.0:** `math-5-coordinate-grid` (V43) on a new coordinate-grid figure. |

| Standard | Today | Plan | Needs visuals |
|---|---|---|---|
| 5.NBT.A.1 | none | `math-5-powers-of-ten` (v1.60.0) | helpful (place-value chart) |
| 5.NBT.A.2 | none | `math-5-powers-of-ten` (v1.60.0) | no |
| 5.NBT.A.3 | none | `math-5-decimal-place-value` (v1.60.0) | no |
| 5.NBT.A.4 | none | `math-5-decimal-place-value` (v1.60.0) | helpful (number line) |
| 5.NBT.B.5 | none | `math-5-multiply-multidigit` (v1.62.0) | no |
| 5.NBT.B.6 | none | `math-5-divide-two-digit` (v1.62.0) | helpful (area model) |
| 5.NF.A.1 | none | `math-5-fractions-unlike` (v1.62.0) | helpful (fraction bars) |
| 5.NF.A.2 | none | `math-5-fraction-word-problems` (v1.62.0) | helpful (fraction bars) |
| 5.NF.B.3 | none | `math-5-fraction-as-division` (v1.62.0) | helpful (pictures of shares) |
| 5.NF.B.5 | none | `math-5-multiply-scaling` (v1.62.0) | no |
| 5.NF.B.6 | none | `math-5-fraction-multiply-problems` (v1.62.0) | helpful (area model) |
| 5.OA.A.2 | none | `math-5-write-expressions` (v1.63.0) | no |
| 5.MD.A.1 | none | `math-5-convert-units` (v1.63.0) | no |
| 5.MD.B.2 | none | `math-5-line-plots` (v1.63.0), on the line plot figure | **essential** (line plot) |
| 5.G.B.3 | none | `math-5-classify-shapes` (v1.63.0) | helpful (shapes) |
| 5.G.B.4 | none | `math-5-classify-shapes` (v1.63.0) | helpful (hierarchy diagram) |

After the new skills, the existing ones above need the same treatment
grades 3 and 4 had: pruning what belongs to another grade and adding the
missing parts of their standards.

With v1.63.0 every grade-5 standard has a skill, and with v1.67.0 an item spec.

Specs: [NBT.md](NBT.md), [NF.md](NF.md), [OA.md](OA.md), [MD.md](MD.md), [G.md](G.md).
