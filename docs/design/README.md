# Design reference

`ux-reference-student-home.html` is the owner's reference for the student
experience (shared 2026-11-02). Use it for any UX change: open it in a
browser at phone width.

## Take from it

- **Colour tokens:**
  - primary `#00288e`, primary container `#1e40af`;
  - secondary (success, go) `#006c49`, with container `#6cf8bb`;
  - tertiary (rewards) fixed `#ffddb8`, dim `#ffb95f`;
  - surface `#f9f9ff`, surface containers `#f0f3ff` to `#d8e3fb`;
  - on-surface `#111c2d`, on-surface-variant `#444653`;
  - error `#ba1a1a`.
- **Type:**
  - Rubik for headings, labels and pills;
  - Nunito Sans for body text;
  - sizes from the reference's `fontSize` scale, e.g. headline-sm
    18/26, body-md 16/24, label-pill 13/16.
- **Shape:** rounded-3xl cards with soft shadows, rounded-2xl buttons,
  full-round pill chips.
- **Tactile buttons:** a solid darker bottom shadow
  (`shadow-[0_4px_0_0_<darker>]`) that the button presses into
  (`active:translate-y-1 active:shadow-none`). At least 48px tall; main
  actions 52–56px.
- **Chunky progress bars:** rounded tracks with a padded fill.
- **Layout:**
  - a mascot greeting in a speech bubble;
  - one main action card;
  - subject pills that scroll sideways;
  - "quest" rows with an icon tile, progress bar and one action;
  - a badge shelf;
  - a 5-item bottom bar with labels.

## Don't copy

- **IXL's names:** "SmartScore", "IXL-style", "Standard IXL-3.NF". Our
  score is the Mesh score.
- **`maximum-scale=1.0, user-scalable=no`.** It blocks zoom, which fails
  WCAG 1.4.4.
- **Images hotlinked from googleusercontent.com.** They would send
  third-party requests from children's devices. Ship our own assets.
- **The Tailwind CDN script, and the "QuestKid" name.** The app builds
  Tailwind 4 and is CogniMesh.
- **Features the app doesn't have,** which need an owner decision first:
  - daily challenge, streak, stars and levels;
  - Arena;
  - the "Rank" tab. The leaderboard is class-scoped and off by default
    (CLAUDE.md, "Authenticated is not a privacy boundary");
  - the mystery gift box;
  - the "Logic & Coding" subject.
- **Animations:** keep `animate-ping` and `animate-bounce` decorative. The
  global `prefers-reduced-motion` rule must still stop them.
- **Small text:** check contrast on the 11px `label-micro` text before
  using it. The a11y spec (`09-accessibility`) fails on any violation.
