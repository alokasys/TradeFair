# Grade 3 ELA — Reading literature and informational text (RL.3, RI.3)

Item specs for the question-bank plan (Phase 3, §3.5). **Status: draft, not yet reviewed by a teacher.**

This is the pilot of the passage model (owner's decisions, 2026-12-02):

- **Passages:**
  - public-domain literature for RL, published in the US 96 or more years ago;
  - original informational passages for RI, written and fact-checked by us.
- **Skills:** two per grade, one per strand. Each passage carries 4 to 6 questions across its strand's standards, each tagged with its own standard.

Passages and their questions live in `content/passages/ela/3/`, one file per passage. The skills are created by migration V74.

## Standards (CCSS, verbatim)

> RL.3.1: Ask and answer questions to demonstrate understanding of a text, referring explicitly to the text as the basis for the answers.
>
> RL.3.2: Recount stories, including fables, folktales, and myths from diverse cultures; determine the central message, lesson, or moral and explain how it is conveyed through key details in the text.
>
> RL.3.3: Describe characters in a story (e.g., their traits, motivations, or feelings) and explain how their actions contribute to the sequence of events
>
> RL.3.4: Determine the meaning of words and phrases as they are used in a text, distinguishing literal from nonliteral language.
>
> RL.3.5: Refer to parts of stories, dramas, and poems when writing or speaking about a text, using terms such as chapter, scene, and stanza; describe how each successive part builds on earlier sections.
>
> RL.3.6: Distinguish their own point of view from that of the narrator or those of the characters.
>
> RL.3.9: Compare and contrast the themes, settings, and plots of stories written by the same author about the same or similar characters (e.g., in books from a series)
>
> RL.3.10: By the end of the year, read and comprehend literature, including stories, dramas, and poetry, at the high end of the grades 2-3 text complexity band independently and proficiently.

> RI.3.1: Ask and answer questions to demonstrate understanding of a text, referring explicitly to the text as the basis for the answers.
>
> RI.3.2: Determine the main idea of a text; recount the key details and explain how they support the main idea.
>
> RI.3.3: Describe the relationship between a series of historical events, scientific ideas or concepts, or steps in technical procedures in a text, using language that pertains to time, sequence, and cause/effect.
>
> RI.3.4: Determine the meaning of general academic and domain-specific words and phrases in a text relevant to a grade 3 topic or subject area.
>
> RI.3.5: Use text features and search tools (e.g., key words, sidebars, hyperlinks) to locate information relevant to a given topic efficiently.
>
> RI.3.6: Distinguish their own point of view from that of the author of a text.
>
> RI.3.8: Describe the logical connection between particular sentences and paragraphs in a text (e.g., comparison, cause/effect, first/second/third in a sequence).
>
> RI.3.9: Compare and contrast the most important points and key details presented in two texts on the same topic.
>
> RI.3.10: By the end of the year, read and comprehend informational texts, including history/social studies, science, and technical texts, at the high end of the grades 2-3 text complexity band independently and proficiently.

**Not yet:**

- RL.3.7 and RI.3.7 ask about illustrations, maps and photographs. They wait until passages can carry pictures.
- RL.3.10 and RI.3.10 are met by the passages themselves: grade-band texts read independently. No question is tagged with them.

**In the bank today:**

- `ela-3-main-idea-details` (RI.3.2) and `ela-3-text-connections` (RI.3.9) describe a text in a single line ("The text says a character grabs an umbrella…"), rather than giving one.
- They stay until the passage skills have been reviewed; retiring them is the owner's call.

## Skills

- `ela-3-reading-literature`, 68 questions on 12 passages:
  - seven fables, with no moral printed at the end so the lesson is the student's to find, including a pair about a fox;
  - two Jataka tales from India, one paired with a second turtle tale;
  - a tale from India;
  - a Scottish legend;
  - two poems by Robert Louis Stevenson.
- `ela-3-reading-informational`, 72 questions on 12 original passages:
  - bees, frogs, sea turtles, bats, beavers, volcanoes, emperor penguins and fall leaves;
  - the first Moon landing, the invention of paper and recycling cans;
  - a pair of short texts about owls.

## The passage model

- **A passage** has:
  - a title, a kind (literary, informational, poem or drama), numbered paragraphs (a poem's stanzas, with its line breaks), optional headings and its source;
  - for public domain: the author, the work, the year published and the copy used (Project Gutenberg), with an attribution shown under the title.
- **Changes to a public-domain text:**
  - Gutenberg's italics marks are removed, "--" is set as a dash and illustration markers are dropped;
  - anything more is in the file's `source.note`: a moral left out, part headings dropped, an excerpt, or syllable hyphens joined up (Baldwin printed "el-e-phant").
- **Paired texts** are one passage with a heading before each part, so questions can say "the first fable" and compare. That covers RL.3.9 and RI.3.9.
- **Questions:**
  - cite "paragraph 3" or "stanza 2";
  - after an answer, the passage marks the paragraphs its explanation cites as evidence, and the dialog quotes them when there are one or two;
  - the loader checks that every cited paragraph exists, and that a poem's are called stanzas.
- **Serving:** a session serves a passage's questions in order. It starts a new passage only if all of its questions fit in the 20-question session.
- **Length and level:**
  - 120 to 700 words; a whole poem may be as short as 50;
  - Flesch-Kincaid within the CCSS 2–3 band, 1.98 to 5.34 (Supplemental Information for Appendix A, Figure 1). That's a warning only, because the measure varies with the program that computes it;
  - `db:verify` counts a sentence that ends inside quotation marks, which text-readability on its own does not.

## Item families

**Literature:**

- **Key details** (multiple choice, matching; DOK 1): who, what and why, answered from one paragraph.
- **Characters** (multiple choice, multi-select, ordering; DOK 2–3):
  - traits, motivations and feelings;
  - how an action leads to the next event (the Monkey's trick, the Turtle letting go).
- **Lesson** (multiple choice, ordering; DOK 2–3): the central message, and recounting the events in order.
- **Words and phrases** (multiple choice; DOK 2):
  - meaning in context ("toils", "notion", "flattering");
  - nonliteral language ("sick at heart", "shadows were creeping", "heat and bluster").
- **Parts** (multiple choice; DOK 3):
  - how one paragraph or stanza builds on an earlier one;
  - how the last stanza differs;
  - a promise made early and kept or broken later.
- **Point of view** (multiple choice; DOK 3):
  - the narrator's view of a character from word choice;
  - a reader's view that differs from a character's;
  - what the reader knows that the speaker leaves out.
- **Comparing paired tales** (multiple choice, multi-select; DOK 3): what's true of both, and how the same kind of character fares differently.

**Informational:**

- **Key details** (multiple choice; DOK 1).
- **Main idea** (multiple choice, multi-select; DOK 2–3):
  - of the whole text and of one paragraph;
  - which details support a stated idea.
- **Sequence and cause** (ordering, multiple choice; DOK 2): steps of a process, a life cycle or a history.
- **Domain words** (multiple choice; DOK 1–2): metamorphosis, echo, lodge, pulp, furnace, hatchling, defined or shown in the text.
- **Headings** (multiple choice; DOK 2): which heading to look under for a fact.
- **Connections** (multiple choice; DOK 2–3):
  - cause and effect;
  - comparison;
  - order words;
  - how a paragraph relates to an earlier one.
- **Author's view** (multiple choice; DOK 3): what the author thinks, and a reader's view that differs.
- **Comparing two texts** (multiple choice; DOK 3): what both cover, and a point only one makes.

## Misconceptions → wrong options

- a detail from another paragraph, or the other text of a pair;
- the literal reading of a nonliteral phrase ("making the air hot and windy");
- the other meaning of a word ("toils" as hard work, "cells" as parts of a plant);
- a single detail offered as the main idea;
- a character's or the author's view offered as the reader's, or the reverse;
- the effect given as the cause.

## Examples

**Literature** (`two-fables-about-a-fox`, RL.3.9):

- Prompt: How is the Fox different in the two fables?
- Options: He gets what he wants from the Crow, but not the grapes. (correct) · He is kind to the Crow, but rude about the grapes. · He is hungry for grapes, but not for cheese. · He gives up quickly in both fables.
- Explanation: In the first fable the Fox fails to reach the grapes and walks off. In the second, his clever praise gets him the Crow's cheese.
- Hint: Does the Fox get the food in each fable?

**Informational** (`a-long-trip-to-the-sea`, RI.3.8):

- Prompt: How does paragraph 6 connect to paragraph 5?
- Options: It shows a problem that comes from paragraph 5's fact. (correct) · It tells the next step after the eggs are laid. · It compares sea turtles with other animals. · It repeats the facts about crabs and birds.
- Explanation: Paragraph 5 says hatchlings crawl toward the brightest direction. Paragraph 6 explains the effect: bright lights on land lead them the wrong way.
- Hint: What do hatchlings crawl toward?

## Reading level

Three fables score above the band's top of 5.34: *The Ants and the Grasshopper* (6.2), *The North Wind and the Sun* (6.1) and *The Hare and the Tortoise* (6.4). They're within the grades 4–5 band, and they stay as written: they're public-domain texts, and stretch texts are part of the CCSS model. Every other passage is within the 2–3 band.

**Review:** not reviewed. Reviewer: — Date: —
