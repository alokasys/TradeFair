# Kindergarten ELA — Language (L.K.1, L.K.2, L.K.4, L.K.5, L.K.6)

Item specs for the question-bank plan (Phase 3). **Status: draft, not yet reviewed by a teacher.**

All five skills are hand-written items in `content/items/ela/K/`, created by migration V56. Kindergartners are 5 and 6, and most can't read a sentence yet, so:

- **Words:** short sentences built from kindergarten sight words and words a child can sound out (our choice).
- **Pictures:** an emoji after a word shows what it names ("🦊 fox"). Trailing pictures in a prompt show in rows under the words, and picture choices show bigger (the kindergarten layout since v1.61.0).
- **Read aloud:** the Read aloud button reads the words, so an adult or the button can read a question. No item depends on hearing how a word is spelled: spelling items ask about letters the child can see.
- **Question types:** mostly multiple choice with four choices. Matching for opposites, ordering for putting words into a sentence and verbs from slowest to fastest, and multi-select for "tap all". Typing is kept to a single letter.

## L.K.1 — Grammar and usage

**Standard (CCSS, verbatim):**

> L.K.1: Demonstrate command of the conventions of standard English grammar and usage when writing or speaking.
>
> L.K.1.A: Print many upper- and lowercase letters.
> L.K.1.B: Use frequently occurring nouns and verbs.
> L.K.1.C: Form regular plural nouns orally by adding /s/ or /es/ (e.g., dog, dogs; wish, wishes).
> L.K.1.D: Understand and use question words (interrogatives) (e.g., who, what, where, when, why, how).
> L.K.1.E: Use the most frequently occurring prepositions (e.g., to, from, in, out, on, off, for, of, by, with).
> L.K.1.F: Produce and expand complete sentences in shared language activities.

**In the bank today:** no skill.

**Skill:** `ela-K-grammar-words`.

**In scope:** B–F. **Out of scope:** L.K.1.A, printing letters by hand, which needs handwriting.

**Item families:**

- **Naming or action word** (multiple choice, DOK 1). "Which word names a thing you can hold?", "Which word is something you can do?" (L.K.1.B).
- **More than one** (multiple choice and multi-select, DOK 1–2). "One 🦊 fox. Two 🦊🦊 ___." Words that take -s and words that take -es (box, bus, dish, fox, glass, lunch, wish), never irregular plurals (L.K.1.C).
- **Question words** (multiple choice, DOK 1–2). Which word asks about a person, a place, a time, a reason or a way; which word starts a question about a given thing (L.K.1.D).
- **Prepositions** (multiple choice, DOK 1). A short sentence where exactly one of the listed prepositions makes sense (L.K.1.E).
- **Whole sentences** (multiple choice and ordering, DOK 1–2). Which one is a whole sentence; which sentence tells more; put three or four words in order to make a sentence (L.K.1.F).

**Misconceptions → wrong options:**

- Plurals: leaving the word unchanged; adding -s where -es is needed ("foxs"), or -es where -s is enough ("doges"); a different word's plural.
- Question words: mixing up who (a person) with what, where (a place) with when (a time), why (a reason) with how (a way).
- Prepositions: the opposite preposition (on/off, in/out, to/from).
- Sentences: a naming part with no action ("The big dog."), an action with no naming part ("Runs fast."), a sentence that doesn't add detail.

**Example:**

- Prompt: One 🦊 fox. Two 🦊🦊 ___. Which word fits?
- Options: foxes (correct) · fox · foxs · fixes
- Explanation: Fox ends with an x sound, so more than one fox gets -es and an extra beat: fox-es. "Foxs" is missing the e, and "fox" is just one.
- Hint: Say "two fox___" out loud. Do you hear an extra beat at the end?

**Review:** not reviewed. Reviewer: — Date: —

## L.K.2 — Capitals, end marks and spelling

**Standard (CCSS, verbatim):**

> L.K.2: Demonstrate command of the conventions of standard English capitalization, punctuation, and spelling when writing.
>
> L.K.2.A: Capitalize the first word in a sentence and the pronoun I
> L.K.2.B: Recognize and name end punctuation.
> L.K.2.C: Write a letter or letters for most consonant and short-vowel sounds (phonemes).
> L.K.2.D: Spell simple words phonetically, drawing on knowledge of sound-letter relationships.

**In the bank today:** no skill. `ela-K-print-concepts` (RF.K.1) has about a dozen items on the capital at the start of a sentence; `ela-K-letter-recognition` asks which letter a word starts with.

**Skill:** `ela-K-capitals-punctuation`.

**In scope:**

- A: a capital for the first word and for I, never for a word in the middle of a sentence (our choice: no names, which are grade 1's L.1.2.A).
- B: the period, question mark and exclamation point, by name and by use. A telling sentence can end with a period or an exclamation point, so an item about one never offers the other as a wrong choice (our choice).
- C: the middle short vowel and the last consonant of a picture word. The first letter is already in `ela-K-letter-recognition`.
- D: spelling consonant–vowel–consonant words whose every sound has one usual letter. Words starting with a /k/ sound are left out, because "kat" is a reasonable phonetic spelling of cat at this age.

**Item families:**

- **Which sentence is written right** (multiple choice, DOK 1). Capitals at the start and for I (A).
- **Name the mark / which mark ends it** (multiple choice, DOK 1). Questions take a question mark; a telling sentence a period (B). A mark on a choice carries its name, ". (period)", since a lone dot or comma is too small to see on a tile.
- **Is it a question?** (multiple choice and multi-select, DOK 2). Pick the sentence that asks something (B).
- **Missing letter** (multiple choice and fill-in of one letter, DOK 1). "🐷 p_g. Which letter is missing?" (C).
- **Spell the picture** (multiple choice, DOK 2). "🐷 Which word names the picture?" with three spellings that each get one sound wrong (D). The prompt never shows the word, or the child could match letters without spelling.

**Misconceptions → wrong options:**

- Capitals: a lowercase first word; a lowercase i; a capital in the middle of the sentence.
- End marks: a comma or no mark at the end; a period after a question; confusing the names of the marks.
- Letters: a nearby short vowel (a/e, e/i, o/u); a letter that looks alike (b/d, p/q, m/n); the first sound instead of the last.
- Spelling: one wrong vowel, first letter or last letter.

**Example:**

- Prompt: 🐷 Which word names the picture?
- Options: pig (correct) · peg · big · pin
- Explanation: Pig has three sounds: /p/ /i/ /g/. Peg has a different middle sound, big starts with /b/, and pin ends with /n/.
- Hint: Say the animal's name slowly, one sound at a time.

**Review:** not reviewed. Reviewer: — Date: —

## L.K.4 — Word meanings

**Standard (CCSS, verbatim):**

> L.K.4: Determine or clarify the meaning of unknown and multiple-meaning words and phrases based on kindergarten reading and content.
>
> L.K.4.A: Identify new meanings for familiar words and apply them accurately (e.g., knowing duck is a bird and learning the verb to duck).
> L.K.4.B: Use the most frequently occurring inflections and affixes (e.g., -ed, -s, re-, un-, pre-, -ful, -less) as a clue to the meaning of an unknown word.

**In the bank today:** no skill.

**Skill:** `ela-K-word-meanings`.

**In scope:**

- A: words with two everyday meanings a five-year-old knows at least one of: bat, duck, bark, fly, ring, watch, park, rock, top, trunk, wave, nail, light, fall, star, seal, mouse, kid, saw, bill (our list).
- B: -s (more than one), -ed (already happened), re- (again), un- (not, or undo), pre- (before), -ful (full of), -less (without), on words whose base the child knows.

**Item families:**

- **What does it mean here?** (multiple choice, DOK 2). A sentence using one meaning; the choices are both meanings and two unrelated ones.
- **Which sentence uses this meaning?** (multiple choice, DOK 2). "Which sentence is about the 🦇 animal?"
- **Word part clue** (multiple choice and matching, DOK 1–2). "Unlock means ___." Match words with -ful and -less to what they mean.

**Misconceptions → wrong options:**

- Taking the first meaning a child learned in every sentence ("duck" is always the bird).
- Reading the prefix's opposite: un- as "very", re- as "not".
- Ignoring the ending: -ed as now, -less as more, -ful as without.

**Example:**

- Prompt: "Duck! The ball is coming." What does duck mean here?
- Options: bend down fast (correct) · a bird that swims · a ball game · run very far
- Explanation: Duck can name a bird, but here someone is telling you to get out of the ball's way. Duck means bend down fast.
- Hint: Is someone talking about an animal, or telling you to do something?

**Review:** not reviewed. Reviewer: — Date: —

## L.K.5 — Word relationships

**Standard (CCSS, verbatim):**

> L.K.5: With guidance and support from adults, explore word relationships and nuances in word meanings.
>
> L.K.5.A: Sort common objects into categories (e.g., shapes, foods) to gain a sense of the concepts the categories represent.
> L.K.5.B: Demonstrate understanding of frequently occurring verbs and adjectives by relating them to their opposites (antonyms).
> L.K.5.C: Identify real-life connections between words and their use (e.g., note places at school that are colorful).
> L.K.5.D: Distinguish shades of meaning among verbs describing the same general action (e.g., walk, march, strut, prance) by acting out the meanings.

**In the bank today:** no skill.

**Skill:** `ela-K-word-sorting`.

**In scope:**

- A: foods, fruits, animals, clothes, toys, shapes, vehicles, things in the sky. Things that belong to two categories a child might pick (a tomato as a fruit, a whale as a fish) are left out (our choice).
- B: opposites of verbs and adjectives with one clear opposite. A word with two common opposites (short: tall and long; light: dark and heavy) only appears where the other one isn't offered.
- C: which thing is soft, loud, sticky, cold, and where you find it.
- D: ways to move, talk, eat and look, from gentlest to strongest. The standard asks children to act these out; here they pick or order the word for an action described in a sentence (our choice).

**Item families:**

- **Which one belongs / doesn't belong** (multiple choice and multi-select, DOK 1–2).
- **Opposites** (multiple choice and matching, DOK 1).
- **Real-life connections** (multiple choice, DOK 1–2).
- **Shades of meaning** (multiple choice and ordering, DOK 2).

**Misconceptions → wrong options:**

- Sorting by color, size or place instead of kind (a red apple with a red car).
- A related word instead of an opposite (hot → warm); the same word.
- Shades: picking the general word ("walk") when the sentence describes a specific way (tiptoe, stomp).

**Example:**

- Prompt: Which word means the opposite of full?
- Options: empty (correct) · big · heavy · open
- Explanation: A full cup has as much as it can hold. An empty cup has nothing in it, so empty is the opposite of full.
- Hint: Think of a cup of milk. What is it called when you drink all of it?

**Review:** not reviewed. Reviewer: — Date: —

## L.K.6 — Using words

**Standard (CCSS, verbatim):**

> L.K.6: Use words and phrases acquired through conversations, reading and being read to, and responding to texts.

**In the bank today:** no skill.

**Skill:** `ela-K-everyday-words`.

**In scope:** words a kindergartner meets in conversation and read-alouds: home and family, the body, feelings, weather and seasons, times of day, school, community helpers, and story words ("once upon a time", "the end"). Each item puts one word to use in a sentence or a situation.

**Item families:**

- **Finish the sentence** (multiple choice, DOK 1). "I wash my hands with soap and ___."
- **Word for the situation** (multiple choice, DOK 2). "Your friend gives you a gift. What do you say?"
- **Who or what is it** (multiple choice, DOK 1). "Who puts out fires?"

**Misconceptions → wrong options:** a word from the same topic that doesn't fit the sentence (towel for water); a word that sounds alike; a helper with a different job.

**Example:**

- Prompt: It is cold and white flakes fall from the sky. What is falling?
- Options: snow (correct) · rain · leaves · sand
- Explanation: Snow is made of cold, white flakes. Rain is drops of water, and leaves fall from trees.
- Hint: What do you need mittens to play in?

**Review:** not reviewed. Reviewer: — Date: —
