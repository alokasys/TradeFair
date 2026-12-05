# Grade 8 math — angle facts, the Pythagorean Theorem's proof and converse, and slope triangles

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All four skills are runtime families in `apps/api/src/families/math-8-angles-proof-slope.ts`, created by migration V53. Every family is multiple choice.

## 8.G.A.5 — Angle sums, exterior angles, parallel lines and the angle-angle criterion

> Use informal arguments to establish facts about the angle sum and exterior angle of triangles, about the angles created when parallel lines are cut by a transversal, and the angle-angle criterion for similarity of triangles. For example, arrange three copies of the same triangle so that the sum of the three angles appears to form a line, and give an argument in terms of transversals why this is so.

Two skills, so that every question in one of them has a figure.

**Skill:** `math-8-parallel-lines`. Each question draws two parallel lines crossed by a transversal (the new `transversal` figure), with one angle given and one unknown.

- **Find x** (DOK 2). The two marked angles are vertical, a linear pair, corresponding, alternate interior, alternate exterior or same-side interior. The transversal is never within 15° of perpendicular, so equal and supplementary angles look different.
- **Solve for x** (DOK 2). The unknown angle is marked with an expression such as 3x + 5; x is a whole number.

**Misconceptions → wrong options:** equal and supplementary angles mixed up; 90° assumed; the given angle taken away from 360°.

**Skill:** `math-8-triangle-angles`.

- **Angle sum** (DOK 1). Two angles of a triangle, or the top angle of an isosceles triangle, give the rest.
- **Exterior angle** (DOK 2). An exterior angle equals the sum of the two opposite interior angles, either way round.
- **Angle-angle** (DOK 2). Two angles of each of two triangles: are they similar? The right choice gives all three angles of both, or the two different third angles.

**Misconceptions → wrong options:** using 360°; taking the interior angle next to an exterior angle; thinking one equal angle is enough, or that similar triangles must be the same size.

## 8.G.B.6 — The Pythagorean Theorem's proof and converse

> Explain a proof of the Pythagorean Theorem and its converse.

**Skill:** `math-8-pythagorean-proof`.

- **The area proof** (DOK 2). A square with sides a + b split into four copies of a right triangle with legs a and b and a tilted square, drawn on the polygons figure. Asks for the tilted square's area (which is c²), or for the four triangles' area. Legs add up to 8 at most, so the picture fits its grid.
- **Is it a right triangle?** (DOK 2). Three sides; the right choice checks a² + b² against c² with the longest side as c. Right triangles are multiples of 3-4-5, 5-12-13, 8-15-17 and 7-24-25; the others change one side of one by 1.
- **Which set** (DOK 1). Which three lengths make a right triangle?

**Misconceptions → wrong options:** the big square's area, or the triangles', taken for the tilted square's; forgetting the ½ in each triangle; using a side other than the longest as the hypotenuse; adding the sides instead of their squares; "close" taken as equal.

## 8.EE.B.6 — Slope triangles

> Use similar triangles to explain why the slope m is the same between any two distinct points on a non-vertical line in the coordinate plane; derive the equation y = mx for a line through the origin and the equation y = mx + b for a line intercepting the vertical axis at b.

**Skill:** `math-8-slope-triangles`.

- **A bigger slope triangle** (DOK 2). One slope triangle has rise 6 and run 4; a similar one on the same line has run 10. What is its rise?
- **Through the origin** (DOK 1). A line through (0, 0) and (4, 6). Which equation, y = mx?
- **With an intercept** (DOK 2). A line crosses the y-axis at (0, 3) and has a slope triangle with rise 4 and run 2. Which equation, y = mx + b?

Slopes that aren't whole are written as fractions in brackets: y = (3/2)x.

**Misconceptions → wrong options:** adding the change in run to the rise instead of scaling it; run over rise; the rise taken as the slope; leaving out b, or swapping m and b.

**Review:** not reviewed. Reviewer: — Date: —
