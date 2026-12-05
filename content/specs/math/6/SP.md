# Grade 6 math — Statistics and Probability (SP)

Item specs for the question-bank plan (Phase 0.5). **Status: draft, not yet reviewed by a teacher.** Covers 6.SP.A.1–3 and 6.SP.B.4–5 (batch 3, V50).

All the families are in `apps/api/src/families/math-6-statistics.ts`.

**Conventions used throughout:**

- **Quartiles** are the medians of the lower and upper halves of the data. When the count is odd, the middle value is left out of both halves. Lists that a student works from have an even count (8 or 10), so this choice never changes an answer.
- **Outliers:** grade 6 says only "striking deviations". Every outlier the families make is also one by the usual rule, more than 1.5 interquartile ranges beyond the box, and nothing else in the data is.
- **Data** are whole numbers. Fill-in answers are whole numbers, so the data are chosen to make every mean, median, quartile and mean absolute deviation asked for come out whole.

## 6.SP.A.1 — Statistical questions

**Standard (CCSS, verbatim):**

> Recognize a statistical question as one that anticipates variability in the data related to the question and accounts for it in the answers. For example, "How old am I?" is not a statistical question, but "How old are the students in my school?" is a statistical question because one anticipates variability in students' ages.

**In the bank today:** no skill.

**Skills:**

- `math-6-statistical-questions` (new, V50), with 6.SP.A.3.

**Content:** 34 pairs of questions about the same thing, one statistical and one with a single answer: "How much do the apples in this basket weigh?" and "How much does this basket of apples weigh?"; "How many students are in each class at my school?" and "How many students are in my class?". The family tests and the e2e helper keep their own list of the statistical ones.

**Item families:**

- **Which is statistical** (multiple choice, DOK 1). The other three choices have one answer each. One of them is the statistical question's twin. The statistical question is never much the longest choice.
- **Select all** (multi-select, DOK 2). Five questions, one to three of them statistical.
- **Is it, and why** (multiple choice, DOK 2). "Is this a statistical question?" Two yes and two no answers, each with a reason.

**Misconceptions → wrong options:**

- A question about a group that still has one answer: "How many students are in my class?", "How tall is the tallest sunflower in our school garden?".
- A question that is statistical because its answer is a number.
- A question that isn't statistical because it asks about a group of people or things.

**Example (multiple choice):**

- Prompt: Is this a statistical question? "How many light bulbs are in our classroom?"
- Options: No. It has a single answer, so there is no variability. (correct) · No. A question about a group can't be statistical. · Yes. Any question with a number for an answer is statistical. · Yes. Its answers will vary, so it takes data to answer it.
- Explanation: No. It has a single answer, with no variability. A statistical question expects answers that vary, such as "How many days did each light bulb in the test last before it burned out?"
- Hint: Would you get one answer, or many answers that vary?

## 6.SP.A.2 — Center, spread and shape

**Standard (CCSS, verbatim):**

> Understand that a set of data collected to answer a statistical question has a distribution which can be described by its center, spread, and overall shape.

**Skills:** `math-6-data-displays` (new, V50), with 6.SP.B.4.

**Item families:**

- **Dot plots** (fill-in, DOK 1), shared with 6.SP.B.4. How many observations; how many at least some value; the range; the most common value; the median.
- **Outlier** (multiple choice, DOK 2). A dot plot with a cluster of four or five values and one value at least four away, with a gap in between. "Which value is an outlier, far from the rest of the data?"

**Misconceptions → wrong options:** the tallest stack (the most common value), a value in the gap with no dots, and the end of the cluster away from the outlier.

**Visuals:** the line-plot figure with `dots`, a dot plot. Data from 0 to 14, at most ten steps, up to six dots a stack. Nine contexts: pets, hours of sleep, goals, books, quiz scores, letters in a name, glasses of water, ages and hits.

## 6.SP.A.3 — Measures of center and of variation

**Standard (CCSS, verbatim):**

> Recognize that a measure of center for a numerical data set summarizes all of its values with a single number, while a measure of variation describes how its values vary with a single number.

**Skills:** `math-6-statistical-questions`.

**Item families:**

- **What a measure says** (multiple choice, DOK 2). "Each of the 24 students in a class recorded how many minutes they read each day. The median is 25 minutes, and the interquartile range is 15 minutes. What does the interquartile range, 15 minutes, tell you?"
  - Centers are the mean and median.
  - Measures of variation are the range, interquartile range and mean absolute deviation, sized to fit: the interquartile range is smaller than the range, and the mean absolute deviation smaller still.

**Misconceptions → wrong options:** the other kind of measure; the largest value (the range taken as the maximum); the number of observations.

## 6.SP.B.4 — Dot plots, histograms and box plots

**Standard (CCSS, verbatim):**

> Display numerical data in plots on a number line, including dot plots, histograms, and box plots.

**Skills:** `math-6-data-displays`.

**In scope:** reading each kind of plot.

**Out of scope for now:** drawing a plot. The app has no way to draw an answer. A later family could ask which five numbers a box plot of a list would show.

**Item families:**

- **Dot plots** (see 6.SP.A.2).
- **Histograms** (fill-in, DOK 1). How many in one interval, in all, at some value or more, and how many more in one interval than another. Six contexts: test scores, minutes of homework, ages at a concert, plant heights, push-ups and spring temperatures.
- **Box plots** (fill-in, DOK 1). The median, the range, the interquartile range and each quartile.
- **Box plot percents** (multiple choice, DOK 2). "About what percent of the dogs weigh 90 pounds or more?" Each condition runs between two of the five numbers, so the answer is 25%, 50%, 75% or 100%.

**Misconceptions → wrong options** (percents): counting each whisker or half of the box as 50%; taking the longer part to hold more data. The choices are always 25%, 50%, 75% and 100%.

**Visuals:**

- **`histogram`** (new): touching bars over four or five equal intervals, labelled "10–19" under the middle of each bar, on a count scale numbered by 1. It has a title for each axis.
- **`box-plot`** (new): a box and whiskers over a number line with up to 13 numbered marks. Each of the five values sits on a numbered mark, with a faint guide down to it. Numbers alternate between two rows when they would touch.

  The text alternative says where each part is drawn: "The left whisker starts at 50. The box runs from 60 to 85, with a line at 70. The right whisker ends at 100."

## 6.SP.B.5 — Summarizing data

**Standard (CCSS, verbatim):**

> Summarize numerical data sets in relation to their context, such as by:
>
> a. Reporting the number of observations.
>
> b. Describing the nature of the attribute under investigation, including how it was measured and its units of measurement.
>
> c. Giving quantitative measures of center (median and/or mean) and variability (interquartile range and/or mean absolute deviation), as well as describing any overall pattern and any striking deviations from the overall pattern with reference to the context in which the data were gathered.
>
> d. Relating the choice of measures of center and variability to the shape of the data distribution and the context in which the data were gathered.

**Skills:** `math-6-data-summaries` (new, V50). Part a is also asked from the plots in `math-6-data-displays`.

**Out of scope for now:** part b on its own. Each context names its attribute and unit, but no family asks about them.

**Item families** (lists given in words, with nine contexts: books, goals, coins, ages, plant heights, minutes read, rope jumps, temperatures and spelling scores):

- **Mean** (fill-in, DOK 1). Four to eight values.
- **Median** (fill-in, DOK 1). Five to ten values, out of order. When the count is odd, the middle of the list as written is never the median.
- **Mean absolute deviation** (fill-in, DOK 2). Four to six values up to 30.
- **Interquartile range** (fill-in, DOK 2). Eight or ten values, out of order.
- **Which center fits** (multiple choice, DOK 2). Six to eight values with one outlier, the mean and median given, at least 2 apart. "Which better describes a typical score?"

**Misconceptions → wrong options** (which center): the mean because it uses every value; the median or the mean because it is the smaller or larger number. Fill-in hints name the first step: put the values in order, or find the mean first.

**Example (multiple choice):**

- Prompt: Eight students got these scores on a spelling test: 100, 66, 65, 66, 66, 64, 67 and 74. The mean is 71, and the median is 66. Which better describes a typical score?
- Options: The median. The outlier, 100, pulls the mean away from most values. (correct) · The mean. It is found by using every value in the data set. · The median. It is smaller than the mean, so it is more typical. · The mean. It is larger than the median, so it is more typical.
- Explanation: 100 is far from the other values. It pulls the mean up to 71, while the median, 66, stays among most of the values. So the median better describes a typical score.

**Review:** none yet.
