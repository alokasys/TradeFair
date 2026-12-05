# Grade 8 math — linear functions, volume of round solids, and bivariate data

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All five skills are runtime families in `apps/api/src/families/math-8-functions-data.ts`, created by migration V51. Every family is multiple choice. Negative numbers use a real minus sign: −3.

## 8.F.A.3 — Linear and nonlinear functions

> Interpret the equation y = mx + b as defining a linear function, whose graph is a straight line; give examples of functions that are not linear. For example, the function A = s² giving the area of a square as a function of its side length is not linear because its graph contains the points (1,1), (2,4) and (3,9), which are not on a straight line.

**Skill:** `math-8-linear-functions`.

- **Which equation is linear** (DOK 1). "Which equation defines a linear function?", or "…does not define…". Linear: y = 3x − 2, y = 7 − 2x, y = 3(x + 2). Not linear: y = x² + 4, y = 2x³, y = 12/x, y = x(x + 3).
- **Which list of points** (DOK 2). "Which list of (x, y) pairs could come from a linear function?", or "…could not…". A linear list may have x-values that aren't evenly spaced, as long as y changes in proportion.
- **Slope and y-intercept** (DOK 1). "The graph of y = 7 − 2x is a straight line. What are its slope and y-intercept?" Equations come as y = mx + b, y = b − mx and y = m(x + c).

**Misconceptions → wrong options:** x(x + 3) looks linear because x isn't squared on the page; y going up by the same amount while x jumps unevenly (1, 2, 4, 8); slope and intercept swapped; the sign lost in y = 7 − 2x; c taken as the intercept in y = m(x + c).

## 8.F.B.4 — Modeling with linear functions

> Construct a function to model a linear relationship between two quantities. Determine the rate of change and initial value of the function from a description of a relationship or from two (x, y) values, including reading these from a table or from a graph. Interpret the rate of change and initial value of a linear function in terms of the situation it models, and in terms of its graph or a table of values.

**Skill:** `math-8-linear-models`. **In scope:** whole-number rates and initial values; the graph is left to a later figure.

- **From two points** (DOK 2). "A linear function has y = 11 when x = 2, and y = 23 when x = 5. Which equation gives the function?"
- **From a story** (DOK 2). "A gym charges a $45 sign-up fee and $30 a month. Which equation gives C, the cost in dollars after m months?" Some stories go down: a pool draining, a candle burning.
- **Rate of change and initial value from a table** (DOK 2). Four (x, y) pairs with x going up by 2 or 3, none at x = 0.
- **What a number means** (DOK 2). "A bike rental costs C = 4h + 6 dollars for h hours. What does the 4 tell you?"

**Misconceptions → wrong options:** the rate and the starting amount swapped; the change in y taken as the rate when x goes up by more than 1; the first y-value taken as the initial value; the sign of a falling rate dropped; adding the rate and the start.

## 8.G.C.9 — Volume of cylinders, cones and spheres

> Know the formulas for the volumes of cones, cylinders, and spheres and use them to solve real-world and mathematical problems.

**Skill:** `math-8-cylinders-cones-spheres`. Answers are in terms of π (90π cm³), or decimals when the prompt says to use 3.14 for π.

- **Cylinder** (DOK 1). Radius or diameter and height. V = πr²h.
- **Cone** (DOK 1). V = ⅓πr²h, always a whole multiple of π.
- **Sphere** (DOK 1). Radius or diameter a multiple of 3, so ⁴⁄₃πr³ is a whole multiple of π; also half a sphere.
- **A missing measure** (DOK 2). The height of a cylinder or cone from its volume and radius.
- **Comparing solids** (DOK 2). A cone and a cylinder with the same radius and height (the cone holds a third); a sphere that just fits in a cylinder (it holds two-thirds).

**Misconceptions → wrong options:** r not squared (or cubed); the diameter used as the radius; the cone's ⅓ forgotten; ⁴⁄₃ forgotten; 2πrh, the cylinder's curved surface; a third and three times mixed up.

## 8.SP.A.3 — Using a linear model

> Use the equation of a linear model to solve problems in the context of bivariate measurement data, interpreting the slope and intercept. For example, in a linear model for a biology experiment, interpret a slope of 1.5 cm/hr as meaning that an additional hour of sunlight each day is associated with an additional 1.5 cm in mature plant height.

**Skill:** `math-8-line-of-fit`. Five situations: hours studied and test scores, hours of sunlight and plant height, days since planting and a sunflower's height, ticket price and tickets sold, temperature and hot chocolates sold. The last two go down.

- **Predict** (DOK 1). "A line of fit is y = 1.5x + 12… What height does the model predict for a plant that gets 8 hours of sunlight?"
- **Slope and intercept** (DOK 2). "What does the 1.5 tell you?" The right reading says "about", because the model only predicts.
- **Difference in predictions** (DOK 2). "How much taller does the model predict for 10 hours than for 6?" It's the slope times the difference.

**Misconceptions → wrong options:** the intercept forgotten; slope and intercept read the other way round; x and y swapped in the sentence; the whole prediction given for a difference.

## 8.SP.A.4 — Two-way tables

> Understand that patterns of association can also be seen in bivariate categorical data by displaying frequencies and relative frequencies in a two-way table. Construct and interpret a two-way table summarizing data on two categorical variables collected from the same subjects. Use relative frequencies calculated for rows or columns to describe possible association between the two variables.

**Skill:** `math-8-two-way-tables`. The table is given in words, row by row: "With a curfew: 30 do chores, 20 don't. Without a curfew: 12 do chores, 18 don't." (A table figure is left for later.)

- **Complete the table** (DOK 1). From a total, a row total, a column total and one cell, find another cell.
- **Relative frequency** (DOK 2). "What percent of students with a curfew do chores?" Every percent is whole.
- **Association** (DOK 2). Compare the two rows' percents. A gap of 20 points or more counts as an association; equal percents mean none; nothing in between is used.

**Misconceptions → wrong options:** dividing by the whole survey instead of the row; the complement (the percent who don't); comparing counts instead of percents when the rows are different sizes.

**Review:** not reviewed. Reviewer: — Date: —
