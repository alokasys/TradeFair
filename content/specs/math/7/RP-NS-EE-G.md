# Grade 7 math — rates with fractions, rational numbers, multi-step problems, scale drawings, area and volume

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All five skills are runtime families in `apps/api/src/families/math-7-number-measure.ts`, created by migration V45. Every family is multiple choice, so a fraction, a negative number or an amount of money is never typed. The grade-7 conventions in `README.md` apply: "−" for negatives, mixed numbers above 1, two decimal places for money.

## 7.RP.A.1 — Unit rates with fractions

> Compute unit rates associated with ratios of fractions, including ratios of lengths, areas and other quantities measured in like or different units. For example, if a person walks 1/2 mile in each 1/4 hour, compute the unit rate as the complex fraction (1/2)/(1/4) miles per hour, equivalently 2 miles per hour.

**Skill:** `math-7-unit-rates-fractions`. **In scope:** both quantities proper fractions with denominators up to 8, and a unit rate from 1 to 12 whose denominator is at most 4 (our choice).

- **Complex fraction** (DOK 1). "Ana walks 1/2 mile in each 1/4 hour. How many miles does Ana walk in 1 hour?" Contexts: walking miles in hours, painting walls in hours, mowing acres in hours, a recipe's cups of sugar per batch.
- **Compare two rates** (DOK 2). "Ana walks 2/3 mile in 1/4 hour. Ben walks 3/4 mile in 1/3 hour. Who walks faster, and what is that person's speed in miles per hour?" The choices pair each name with a speed, so a choice can name the right person with the wrong speed.
- **Price per pound** (DOK 1). "3/4 pound of cheese costs $6.00. What is the price per pound?" Like units in one quantity (pounds), dollars in the other.

**Explanation:** write the complex fraction and divide: (1/2)/(1/4) = 1/2 × 4 = 2.

**Misconceptions → wrong options:** multiplying the two fractions; dividing the time by the amount; adding them; for a price, dividing by the numerator only or multiplying by the denominator only.

## 7.NS.A.3 — Word problems with rational numbers

> Solve real-world and mathematical problems involving the four operations with rational numbers.

**Skill:** `math-7-rational-word-problems`. **In scope:** decimals in quarters (money in cents), from −60 to 60 (our choice).

- **Two changes** (DOK 1). "At 6 a.m. the temperature was −3.5°C. By noon it had risen 8.25°C. By 9 p.m. it had fallen 6.5°C from noon. What was the temperature at 9 p.m.?" Also a diver's elevation and an overdrawn bank balance.
- **Repeated change** (DOK 1). "A stock's price changed by −$1.25 each day for 6 days. What was the total change?" Also a submarine going down, a pool's water level dropping and a hiker going downhill.
- **Steady change** (DOK 2). "Over 4 hours, the temperature fell 9.2°C at a steady rate. What was the change in temperature each hour?" The answer is negative, because the temperature fell.

**Misconceptions → wrong options:** adding a fall or subtracting a rise; the right size with the wrong sign; multiplying where the problem divides; counting one step too few.

## 7.EE.B.3 — Multi-step problems in any form

> Solve multi-step real-life and mathematical problems posed with positive and negative rational numbers in any form (whole numbers, fractions, and decimals), using tools strategically. Apply properties of operations to calculate with numbers in any form; convert between forms as appropriate; and assess the reasonableness of answers using mental computation and estimation strategies. For example: If a woman making $25 an hour gets a 10% raise, she will make an additional 1/10 of her salary an hour, or $2.50, for a new salary of $27.50. If you want to place a towel bar 9 3/4 inches long in the center of a door that is 27 1/2 inches wide, you will need to place the bar about 9 inches from each edge; this estimate can be used as a check on the exact computation.

**Skill:** `math-7-multi-step-rational`.

- **A raise** (DOK 2), the standard's first example. "Lena earns $25.00 an hour and gets a 10% raise. What is her new hourly pay?" The explanation converts the percent to a fraction: 10% = 1/10.
- **Centering** (DOK 2), the standard's second example. "A towel bar 9 3/4 inches long goes in the center of a door 27 1/2 inches wide. How far is each end of the bar from the edge of the door?" The answer is in eighths of an inch. Also a picture on a wall and a shelf in a closet.
- **Best estimate** (DOK 2). "Which is the best estimate of 19.8 × 3 1/4?" A decimal near a whole number times a mixed number. The wrong choices are 10 times too big or too small, or the sum. Every one is at least 40% away from the exact product, and the answer is within 15% of it.
- **Mixed forms** (DOK 2). "Max has $40.00. He spends 1/4 of it on a book, then 30% of what is left on lunch. How much money does he have left?" A fraction, then a percent of the rest. Also a hiking trail in kilometers.

**Misconceptions → wrong options:** adding the percent as dollars; giving the raise instead of the new pay; not halving the leftover space; taking the percent of the original amount instead of the rest; stopping after the first step.

## 7.G.A.1 — Scale drawings

> Solve problems involving scale drawings of geometric figures, including computing actual lengths and areas from a scale drawing and reproducing a scale drawing at a different scale.

**Skill:** `math-7-scale-drawings`.

- **Actual length** (DOK 1). "On a map, 1 inch stands for 20 miles. Two towns are 3 1/2 inches apart on the map. How many miles apart are they?" Also a floor plan in centimeters and meters.
- **Drawing length** (DOK 1). "A floor plan uses 1 centimeter for every 4 meters. A wall is 18 meters long. How long is the wall on the floor plan, in centimeters?"
- **Actual area** (DOK 2). "On a floor plan, a room is 3 cm by 5 cm. The scale is 1 cm to 2 m. What is the room's actual area in square meters?" The answer scales by the square of the scale.
- **A new scale** (DOK 2). "A drawing of a pool uses 1 cm for every 6 m, and the pool is 5 cm long on it. Ivy redraws it so that 1 cm stands for 3 m. How long is the pool in the new drawing?"

**Misconceptions → wrong options:** multiplying an area by the scale only once; dividing where it should multiply and the reverse; keeping the old drawing's length; giving the actual length when the drawing's is asked for.

## 7.G.B.6 — Area, volume and surface area

> Solve real-world and mathematical problems involving area, volume and surface area of two- and three-dimensional objects composed of triangles, quadrilaterals, polygons, cubes, and right prisms.

**Skill:** `math-7-area-volume-surface`. **In scope:** whole-number lengths (our choice). The shapes are described in words; this batch draws no figures.

- **Composite area** (DOK 2). A rectangle with a triangle on one side ("A garden is a rectangle 10 m by 6 m, with a triangle on one 6 m side. The triangle's height is 4 m."), or a rectangle with a rectangular hole.
- **Prism volume** (DOK 2). Triangular prisms (a tent, a ramp) and a trapezoid prism (a water trough): the area of the end times the length.
- **Surface area** (DOK 2). "How much cardboard covers all six faces of a box 5 in long, 4 in wide and 3 in tall?" The box's three lengths are different. A box whose volume equals its surface area (4 × 6 × 12, both 288) is never used, so the volume is always a wrong choice.

**Misconceptions → wrong options:** leaving out the ½ in a triangle's area; counting only the rectangle; adding a hole instead of taking it away; giving the volume, or only three faces, for the surface area.

**Review:** not reviewed. Reviewer: — Date: —
