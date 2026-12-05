# Item specs

An item spec says what good questions for one standard look like, before
anyone writes or generates them. It's the contract between whoever builds
the items (a generator template, or hand-written items in `content/items/`)
and the teacher who reviews them.

Specs come from Phase 0.5 of the question-bank plan
(`claude-agent/analysis/2026-10-28-mindmesh-question-bank-plan.md`).

## What every spec has

| Section | What it says |
|---|---|
| Standard | The official text, verbatim, from `content/standards/*.json`. Never paraphrased. NGSS is the exception: `ngss-pe.json` holds only performance-expectation codes, because the text is © Achieve. So a science spec gives the code and a summary in our own words, labelled as ours. |
| In the bank today | The skills tagged with it, their question counts, and how many distinct prompt patterns they really use. Measured, not estimated. |
| Skills | Existing skills to keep or extend, and new ones to create, with proposed ids. |
| In scope / out of scope | Number ranges, units and representations. Official limits are quoted (e.g. grade 3 fraction denominators); anything else is marked as our choice. |
| Item families | Each kind of item: its question type and Depth of Knowledge level. A skill should end up with at least 3 families (plan 3.2). |
| Misconceptions → wrong options | The mistakes students actually make. Each wrong option should come from one of them, never from random numbers. |
| Visuals | What the item needs to show, and whether a text-only version is acceptable until visual support exists. |
| Example | One complete item: prompt, options or accepted answer, explanation, hint. |
| Review | Reviewer and date. A spec is a draft until a teacher has signed it. |

## Rules

- **Wrong options** come from the misconception list.
- **Answer cues:** examples must pass `db:verify`'s answer-cue checks. No
  longest-option giveaways, and no absolute words in wrong options unless
  absolute language is the content.
- **Explanations** say why, not just what. "Roots is correct." isn't an
  explanation.
- **Hints** give the first step, not the answer.
- **Fill-in for computation:** prefer fill-in for computation. Four-option
  multiple choice can be guessed 25% of the time.
- **Spec changes:** when a reviewer changes a spec, update the review line
  and keep the history in git.
- **Examples are illustrations**, not bank items. A few match a generated
  prompt word for word (e.g. "7 × 8 = ?"). Adding one as a hand-written
  item would skip the generated copy, and `db:verify` would ask for
  `--accept-skipped`.
- **Limits:**
  - **Official ones** are quoted.
  - **Our own choices** say "(our choice)", so a reviewer can tell them
    apart.

## Status

| Grade | Subject | Standards | Status |
|---|---|---|---|
| K | Math | 13 of 22 (K.CC.A.3, K.CC.B.4–5, K.OA.A.3–5, K.NBT.A.1, K.MD.A.1–2, K.MD.B.3, K.G.A.3, K.G.B.5–6) | Draft, not reviewed (`math/K/`) |
| 1 | Math | 7 of 21 (1.OA.A.2, 1.OA.B.3–4, 1.OA.C.5, 1.OA.D.8, 1.NBT.C.6, 1.G.A.2) | Draft, not reviewed (`math/1/`) |
| 2 | Math | 5 of 26 (2.NBT.B.6, 2.NBT.B.9, 2.MD.A.2, 2.MD.B.6, 2.MD.D.9) | Draft, not reviewed (`math/2/`) |
| 3 | Math | 25 of 25 | Draft, not reviewed (`math/3/`) |
| 4 | Math | 6 of 28 (4.OA.A.3, 4.NBT.A.1, 4.NF.A.2, 4.NF.C.5, 4.MD.B.4, 4.MD.C.7) | Draft, not reviewed (`math/4/`) |
| 5 | Math | 26 of 26 | Draft, not reviewed (`math/5/`) |
| 6 | Math | 20 of 29 (6.NS.B.2–4, 6.NS.C.5–6, 6.NS.C.8, 6.EE.A.2–4, 6.EE.B.6, 6.EE.B.8, 6.EE.C.9, 6.G.A.2–4, 6.SP.A.1–3, 6.SP.B.4–5) | Draft, not reviewed (`math/6/`) |
| 7 | Math | 14 of 24 (7.RP.A.1, 7.NS.A.3, 7.EE.B.3, 7.G.A.1–3, 7.G.B.5–6, 7.SP.A.1–2, 7.SP.B.3–4, 7.SP.C.6, 7.SP.C.8) | Draft, not reviewed (`math/7/`) |
| 8 | Math | 18 of 28 (8.NS.A.2, 8.EE.A.2–4, 8.EE.B.6, 8.F.A.3, 8.F.B.4–5, 8.G.A.1–5, 8.G.B.6, 8.G.B.8, 8.G.C.9, 8.SP.A.3–4) | Draft, not reviewed (`math/8/`) |
| K | ELA | 6 of 41 (L.K.1–2, L.K.4–6, RF.K.4) | Draft, not reviewed (`ela/K/`) |
| 1 | ELA | 6 of 41 (L.1.4–6, RF.1.1–2, RF.1.4) | Draft, not reviewed (`ela/1/`) |
| 2 | ELA | 5 of 40 (L.2.3, L.2.5–6, RF.2.3–4) | Draft, not reviewed (`ela/2/`) |
| 3 | ELA | 22 of 42 (L.3.2–3, L.3.6, RF.3.3–4, RL.3.1–6, RL.3.9–10, RI.3.1–6, RI.3.8–10) | Draft, not reviewed (`ela/3/`) |
| 4 | ELA | 7 of 43 (L.4.1–3, L.4.5–6, RF.4.3–4) | Draft, not reviewed (`ela/4/`) |
| 5 | ELA | 7 of 43 (L.5.1–3, L.5.5–6, RF.5.3–4) | Draft, not reviewed (`ela/5/`) |
| 6 | ELA | 5 of 41 (L.6.1–4, L.6.6) | Draft, not reviewed (`ela/6/`) |
| 7 | ELA | 4 of 41 (L.7.1–3, L.7.6) | Draft, not reviewed (`ela/7/`) |
| 8 | ELA | 5 of 41 (L.8.1–4, L.8.6) | Draft, not reviewed (`ela/8/`) |
| K | Science | 6 of 10 (K-PS3-1–2, K-ESS2-2, K-ESS3-1–3) | Draft, not reviewed (`science/K/`) |
| 1 | Science | 4 of 9 (1-LS1-2, 1-LS3-1, 1-PS4-3–4) | Draft, not reviewed (`science/1/`) |
| 2 | Science | 6 of 11 (2-ESS1-1, 2-ESS2-1, 2-ESS2-3, 2-LS2-2, 2-PS1-2–3), plus K-2-ETS1-1–3 | Draft, not reviewed (`science/2/`) |
| 3 | Science | 6 of 15 (3-ESS2-2, 3-LS1-1, 3-LS4-1–2, 3-PS2-3–4) | Draft, not reviewed (`science/3/`) |
| 4 | Science | 7 of 14 (4-ESS2-1, 4-ESS3-1–2, 4-PS3-3, 4-PS4-1–3), plus 3-5-ETS1-1–3 | Draft, not reviewed (`science/4/`) |
| 5 | Science | 5 of 13 (5-ESS2-1–2, 5-ESS3-1, 5-PS2-1, 5-PS3-1) | Draft, not reviewed (`science/5/`) |
| 6 | Science | 9 of 59 middle-school (MS-ESS3-1–2, MS-ETS1-1–2, MS-ETS1-4, MS-PS3-2–3, MS-PS3-5, MS-PS4-3) | Draft, not reviewed (`science/6/`) |
| 7 | Science | 9 of 59 middle-school (MS-ESS2-2, MS-ESS2-4, MS-LS1-4–7, MS-LS2-2, MS-LS2-4–5) | Draft, not reviewed (`science/7/`) |
| 8 | Science | 8 of 59 middle-school (MS-ESS1-3, MS-LS4-1, MS-LS4-3, MS-LS4-5–6, MS-PS1-3, MS-PS1-6, MS-PS2-4) | Draft, not reviewed (`science/8/`) |
