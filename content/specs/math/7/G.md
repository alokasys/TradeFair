# Grade 7 math — triangles from three measures, cross-sections, angle relationships

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All three skills are runtime families in `apps/api/src/families/math-7-geometry.ts`. Every family is multiple choice.

## 7.G.A.2 — Triangles from three measures

> Draw (freehand, with ruler and protractor, and with technology) geometric shapes with given conditions. Focus on constructing triangles from three measures of angles or sides, noticing when the conditions determine a unique triangle, more than one triangle, or no triangle.

**Skill:** `math-7-construct-triangles`. **In scope:** whole-centimeter sides up to 20 cm, and angles in whole degrees. Drawing itself can't be checked on screen, so the items ask what a drawing would show (our choice).

- **Three sides** (DOK 2). "Can you draw a triangle with sides of 4 cm, 6 cm and 11 cm? If so, how many different triangles?" The same four choices every time: exactly one; more than one; none, because the two shorter sides together aren't longer than the longest; none, because a triangle can't have three different side lengths.
- **Three angles** (DOK 2). "Can you draw a triangle with angles of 50°, 60° and 70°? If so, how many different triangles?" Angles that add up to 180° give more than one triangle: the same shape in different sizes.
- **Third side** (DOK 2). "A triangle has sides of 5 cm and 9 cm. Which could be the length of the third side?" The wrong choices include the difference (4 cm) and the sum (14 cm), which give a flat "triangle".
- **Which lengths** (DOK 1). "Which three lengths can be the sides of a triangle?" One set works; the others don't, including one where the two shorter sides exactly equal the longest.

**Misconceptions → wrong options:** three sides give many triangles; three angles fix one triangle; any three lengths make a triangle; two sides that add up exactly to the third make a triangle.

## 7.G.A.3 — Slicing prisms and pyramids

> Describe the two-dimensional figures that result from slicing three-dimensional figures, as in plane sections of right rectangular prisms and right rectangular pyramids.

**Skill:** `math-7-cross-sections`. **In scope:** slices parallel to a face of a box, and slices of a rectangular pyramid parallel to its base or straight down through its top point. Lengths in whole centimeters (our choice).

- **Box** (DOK 2). "A box is 8 cm long, 5 cm wide and 3 cm tall. A slice is made parallel to its base. What shape is the cross-section?" The choices are the box's three face rectangles, and a triangle.
- **Pyramid** (DOK 2). "A pyramid has a rectangular base 8 cm by 6 cm and is 10 cm tall. A slice is made parallel to its base, halfway up. What shape is the cross-section?" Halfway up gives a rectangle half as long and half as wide. A slice straight down through the top point, parallel to one side of the base, gives a triangle as tall as the pyramid.

**Misconceptions → wrong options:** a slice parallel to the base of a pyramid is the full base; a slice through the top point is a rectangle; mixing up which face a slice is parallel to.

## 7.G.B.5 — Angle relationships

> Use facts about supplementary, complementary, vertical, and adjacent angles in a multi-step problem to write and solve simple equations for an unknown angle in a figure.

**Skill:** `math-7-angle-relationships`, on the `angle` figure. Two lines that cross are drawn with the figure's new `full` option: the vertex sits in the middle, and rays point anywhere around it.

- **Straight line** (DOK 1). Two or three adjacent angles on a straight line; one is marked x.
- **Right angle** (DOK 1). Two or three adjacent angles that make a right angle.
- **Lines that cross** (DOK 2). One angle is given; x is the angle opposite it (vertical angles, equal) or next to it (supplementary).
- **Which equation** (DOK 2). One angle is marked with an expression such as 3x + 10. "Which equation can you use to find x?" The choices set the angles' sum to 180, 90 or 360, or set the two angles equal. Only one fits the figure. An angle marked with an expression is never 45° or 90°: there, setting the two angles equal gives the same x as adding them up to 90 or 180, so two choices would be right. The family tests caught both cases.
- **Solve** (DOK 2). The same kinds of figures. "What is the value of x?"

**Description for screen readers:** every angle in order, known measures with their degrees, and the unknown as "an angle marked 3x + 10". For lines that cross: "Two straight lines cross, making four angles. Going around, they are 55°, an angle marked x, an unmarked angle and an unmarked angle."

**Misconceptions → wrong options:** using 90 for a straight line or 180 for a right angle; vertical angles adding up to 180; solving for the angle and giving that as x; forgetting to divide by x's coefficient.

**Review:** not reviewed. Reviewer: — Date: —
