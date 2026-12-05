# Kindergarten math: item specs

**Status: draft, not yet reviewed by a teacher.**

## The grade's priorities, from the standards

The CCSS Kindergarten introduction
(<https://www.thecorestandards.org/Math/Content/K/introduction/>) names two
critical areas. In summary:

1. representing, relating and operating on whole numbers, first with sets
   of objects;
2. describing shapes and space.

It also says more kindergarten time should go to number than to anything
else, so stage 1 below is all number.

Limits written into the standards themselves:

- counting "as many as 20 things arranged in a line, a rectangular array,
  or a circle, or as many as 10 things in a scattered configuration"
  (K.CC.B.5);
- numerals 0–20, "with 0 representing a count of no objects" (K.CC.A.3);
- decomposing numbers up to 10, making 10 from 1–9, and teen numbers as
  ten ones and some more (K.OA.A.3, K.OA.A.4, K.NBT.A.1);
- fluency within 5 (K.OA.A.5).

## How kindergarten questions work

Kindergartners are 5 and 6. Most can't read a sentence yet, so the
questions lean on pictures, as Pre-K's do (`content/specs/prek/README.md`).

- **Pictures:** emoji in the prompt, in rows of five like a five-frame. A
  ten-frame is two rows of five, with ⚪ for an empty box.
- **Layout:** since v1.61.0 the session page shows a prompt's trailing
  pictures in rows under the words for every grade, not only Pre-K. Before,
  only one stored question outside Pre-K ended in pictures.
- **Choices:** numerals, short words, or groups of pictures. A choice that
  holds pictures shows them bigger, at any grade, and keeps each row of five
  whole. Unlike Pre-K's, the tiles
  keep their A–D letters, and stay one to a row on a phone, so a row of five
  fits.
- **Read aloud:** the Read aloud button reads the prompt without its
  pictures, then the choices. Choices that are only pictures aren't read
  out, so speech can't count for the child.
- **Not decided:** whether kindergarten questions should read themselves
  aloud when they appear, as Pre-K's do. That affects every kindergarten
  subject and plays sound unasked, so it's the owner's call.

## Coverage today and the plan

Kindergarten has 22 standards; 9 had a skill on 2026-11-15. Measured from
the seed bank that day:

| Skill | Questions | Notes |
|---|---|---|
| `math-K-count-to-10` | 69 | 40 count pictures in one unbroken line |
| `math-K-count-to-20` | 68 | 40 count 11–20 pictures in one line; "Count the fishs", "leafs" |
| `math-K-compare-numbers` | 151 | |
| `math-K-add-within-5` | 39 | fluency within 5, tagged only K.OA.A.1–2 |
| `math-K-subtract-within-5` | 44 | the same |
| `math-K-shapes-2d` | 33 | |
| `math-K-positional-words` | 21 | |

| Standard | Today | Plan | Needs visuals |
|---|---|---|---|
| K.CC.A.3 | none | `math-K-how-many` (stage 1): zero, and a numeral for a count | **essential** (pictures) |
| K.CC.B.4 | none | `math-K-one-more` (stage 1) | **essential** |
| K.CC.B.5 | none | `math-K-how-many` (stage 1): count, and count out | **essential** |
| K.OA.A.3 | none | `math-K-number-pairs` (stage 1) | **essential** |
| K.OA.A.4 | none | `math-K-make-ten` (stage 1), on a ten-frame | **essential** |
| K.OA.A.5 | add/subtract-within-5, untagged | tag both skills (stage 1) | no |
| K.NBT.A.1 | none | `math-K-teen-numbers` (stage 1), a full ten-frame and more | **essential** |
| K.MD.A.1 | none | `math-K-measure` (stage 2, v1.65.0): what can be measured | helpful |
| K.MD.A.2 | none | `math-K-measure` (stage 2): which is heavier, longer, taller, holds more | helpful |
| K.MD.B.3 | none | `math-K-sort-count` (stage 2): count one kind; the kind with the most or fewest | **essential** |
| K.G.A.3 | none | `math-K-flat-solid` (stage 2): flat or solid; sphere, cube, cylinder, cone | **essential** |
| K.G.B.5 | none | `math-K-build-shapes` (stage 2): sticks and clay balls | helpful |
| K.G.B.6 | none | `math-K-compose-shapes` (v1.66.0): what big shape parts make; how many parts, on a `polygons` figure drawn `together` | **essential** |

The stored counting items also get their pictures in rows of five, and the
plurals fixed (stage 1).

Specs: [CC-OA-NBT.md](CC-OA-NBT.md) (stage 1), [MD-G.md](MD-G.md) (stage 2).
