# Grade 7 math — samples, comparing groups, chance and compound events

Item specs for the question-bank plan (Phase 1). **Status: draft, not yet reviewed by a teacher.**

All six skills are runtime families in `apps/api/src/families/math-7-statistics.ts`. Every family is multiple choice, and the data are given in words, so no figure is needed (our choice; 7.SP.B.3's dot plots are described by their mean and mean absolute deviation, as the standard's own example does).

## 7.SP.A.1 — Representative samples

> Understand that statistics can be used to gain information about a population by examining a sample of the population; generalizations about a population from a sample are valid only if the sample is representative of that population. Understand that random sampling tends to produce representative samples and support valid inferences.

**Skill:** `math-7-sampling`.

- **Which sample** (DOK 2). "The principal wants to know which after-school club the 600 students would most like. Which sample is most likely to represent all the students?" The right choice is chosen at random from the whole population. The others are a group that shares the answer's cause (the chess club), whoever answers first, or the asker's friends.
- **Why not** (DOK 2). "Leo asks the 40 students in the soccer club whether the school should build a new field. Why might the results not represent the school?" The right choice names who was left out. The wrong ones blame the sample's size alone (40 is enough), the question, or the date.

**Misconceptions → wrong options:** any large sample is representative; a convenient group is as good as a random one; volunteers represent everyone.

## 7.SP.A.2 — Inferences from random samples

> Use data from a random sample to draw inferences about a population with an unknown characteristic of interest. Generate multiple samples (or simulated samples) of the same size to gauge the variation in estimates or predictions. For example, estimate the mean word length in a book by randomly sampling words from the book; predict the winner of a school election based on randomly sampled survey data. Gauge how far off the estimate or prediction might be.

**Skill:** `math-7-sample-inferences`. **In scope:** samples of 20 to 100, populations of 200 to 5,000, and proportions that scale to whole numbers (our choice).

- **Scale up** (DOK 1). "In a random sample of 50 students, 18 said pizza is their favorite lunch. There are 600 students. About how many students would say pizza?"
- **Several samples** (DOK 2). "Four random samples of 40 voters each found 22, 18, 25 and 19 voters for Ana. About how many of the town's 2,000 voters might vote for Ana?" The right choice is the range the samples give, from the smallest to the largest scaled up. The wrong choices take one sample's count as the answer, add the samples, or scale by the wrong total.

**Misconceptions → wrong options:** the sample's count is the population's count; scaling by the sample size instead of the population; one sample gives the exact answer.

## 7.SP.B.3 — How far apart two distributions are

> Informally assess the degree of visual overlap of two numerical data distributions with similar variabilities, measuring the difference between the centers by expressing it as a multiple of a measure of variability. For example, the mean height of players on the basketball team is 10 cm greater than the mean height of players on the soccer team, about twice the variability (mean absolute deviation) on either team; on a dot plot, the separation between the two distributions of heights is noticeable.

**Skill:** `math-7-distribution-overlap`.

- **How many MADs** (DOK 2). "The basketball players' mean height is 172 cm and the soccer players' is 162 cm. Each team's mean absolute deviation is 5 cm. The difference between the means is how many times the mean absolute deviation?"
- **Least overlap** (DOK 2). Three pairs of groups, each with its means and a shared mean absolute deviation. "Which pair's dot plots would overlap the least?" The right pair has the largest difference in MADs, which isn't always the largest difference in means.

**Misconceptions → wrong options:** comparing means without the variability; dividing the wrong way; the biggest raw difference always overlaps least.

## 7.SP.B.4 — Comparing two groups

> Use measures of center and measures of variability for numerical data from random samples to draw informal comparative inferences about two populations. For example, decide whether the words in a chapter of a seventh-grade science book are generally longer than the words in a chapter of a fourth-grade science book.

**Skill:** `math-7-compare-samples`. **In scope:** two random samples of five whole numbers each, given in words (our choice).

- **Centers** (DOK 2). "Word lengths in a random sample from a seventh-grade book: 6, 4, 8, 5, 7. From a fourth-grade book: 4, 3, 5, 4, 4. Which statement is best supported?" The right one compares the means (or medians) correctly, with the right difference.
- **Spread** (DOK 2). "Which sample's data vary more, as measured by the range?" The choices name a sample and a range.

**Misconceptions → wrong options:** the group with the largest single value is larger overall; comparing totals of different-sized lists; mixing up range and mean.

## 7.SP.C.6 — Long-run relative frequency

> Approximate the probability of a chance event by collecting data on the chance process that produces it and observing its long-run relative frequency, and predict the approximate relative frequency given the probability. For example, when rolling a number cube 600 times, predict that a 3 or 6 would be rolled roughly 200 times, but probably not exactly 200 times.

**Skill:** `math-7-relative-frequency`.

- **Predict from a probability** (DOK 1). "A number cube is rolled 600 times. About how many times would you expect a 3 or a 6?" Number cubes, fair coins and spinners with equal sections.
- **Predict from data** (DOK 2). "A spinner landed on red 45 times in 150 spins. About how many times would you expect red in 600 spins?"

**Misconceptions → wrong options:** the observed count stays the same; scaling by the wrong number of trials; using the number of outcomes instead of the favorable ones.

## 7.SP.C.8 — Compound events

> Find probabilities of compound events using organized lists, tables, tree diagrams, and simulation.

**Skill:** `math-7-compound-events`. **In scope:** two independent stages, each a coin, a number cube or a spinner with up to 5 equal sections (our choice; simulation, 7.SP.C.8.C, isn't asked).

- **Sample space** (DOK 1). "Mia flips a coin and spins a spinner with 4 equal sections: red, blue, green and yellow. How many outcomes are in the sample space?"
- **Probability** (DOK 2). "Mia flips a coin and rolls a number cube. What is the probability of heads and an even number?" The answer is a fraction in simplest form. Also two number cubes: the probability that the sum is a given number.

**Misconceptions → wrong options:** adding the outcome counts instead of multiplying; adding the probabilities; counting one stage only.

**Review:** not reviewed. Reviewer: — Date: —
