# Changes

## 2026-10-16

- **Backup restore tested for the first time.** I booted a throwaway VM
  from that morning's scheduled snapshot, with no external IP, no service
  account and no startup script. Postgres, MongoDB and Redis came up
  healthy on their own. MongoDB matched production exactly (23,930
  questions, 43 session responses), and Postgres held the real data (28
  users, 25 students, 15 classrooms, 264 skills). The VM and disk were
  then deleted; the test cost a cent or two. The restore steps are in
  CLAUDE.md, "Backups".
- **Secrets rotation runbook** added to GCP_DEPLOYMENT.md, covering the JWT
  secret and the database credentials. It includes the cold-start check
  learned from the 2026-10-15 incident. The rotation itself hasn't been
  run yet.
- **A real migration runner (v1.35.7).** `npm run db:migrate` had
  called a `runMigrations()` that didn't exist, so every production
  migration had been applied by hand.
  - `apps/api/src/lib/migrate.ts` applies `V<n>__*.sql` in numeric
    order, one transaction each, recorded in `schema_migrations`.
  - It refuses a database that has tables but no history, rather than
    replaying V1 on top of it; `--baseline-through=<n>` records what's
    already there.
  - **Also fixed a local-setup bug:** `start-local.sh` applied migrations
    in glob (lexical) order, so on a fresh volume V10 ran before V1,
    failed with `relation "skills" does not exist`, and the grade 6/8
    ELA, science and social-studies skills were silently missing.
    `start-local.sh` now uses the runner.
  - Verified: 7 unit tests. On a fresh database the runner applies
    V1–V10 and a second run is a no-op. Its schema is identical to the
    dev database's, apart from the three extensions Docker's init script
    adds, which nothing uses. On the existing dev database the runner
    refuses without a baseline, then baselines cleanly. Full e2e run.
  - **Production still needs the one-time baseline**; the command is in
    CLAUDE.md. I didn't run it, because Claude Code's safety checks block
    production database access.
- **Google sign-in button hidden when it isn't configured (v1.35.8).**
  Production has no Google client ID, so `/login` and `/register`
  showed a permanently disabled "Google SSO not configured" button under
  an "or" divider. Both are now left out of a build without a client ID.
  The student tab's divider is kept, because the demo button follows it.
  Checked by screenshot in both a configured dev build and an unconfigured
  static export. Full e2e: 145/146; the one failure is the known mobile
  session-start race.

## 2026-10-20

- **Accessibility: WCAG 2.2 AA and Section 508 clean, enforced by a test
  (v1.35.9).** An axe-core scan (WCAG 2.0/2.1/2.2 A+AA plus the
  `section508` rules) of 16 pages found 105 failing elements:
  - **Color contrast, 99 elements on 14 pages.** The shared `muted` text
    color #6B7280 measured 3.95–4.39:1 on tinted cards (now #4B5563, at
    least 5.8:1 everywhere). Faint `text-white/20`–`/40` on the dark
    login, register and legal pages measured as low as 1.76:1 (now
    `/50`, or `/60` over the gradient). Locked skill cards were faded
    with `opacity-50`, about 2:1; they're now readable, with a dashed
    border, lock icon and `aria-disabled`. Also the 404 button and a
    hardcoded gray "Start" pill.
  - **Unnamed buttons, 6.** The profile preference toggles had no
    accessible name, a Section 508 failure. They're now labelled
    `role="switch"` with `aria-checked`.
  - **Links distinguished only by color, 4** (privacy and terms): now
    underlined.
  - **Touch target under 24px, 1** (show-password): enlarged.
  - **Found only once every theme was scanned:** the side-nav "View
    Profile" chip failed in Sunset Blaze, and its hover tint failed in
    three themes. Its text is now mixed toward black, at least 5.37:1 in
    all 6 themes. The register footer also failed over the gradient on
    mobile.

  The new `e2e/09-accessibility.spec.ts` fails on any violation. It scans
  public, student and teacher pages, plus every student color theme, on
  both desktop and mobile. 0 violations now. Full e2e: 151/154; the 3
  failures were a locked-card test that Playwright correctly refused to
  click now that the card is `aria-disabled` (fixed by asserting the
  attribute, then force-clicking) and an intermittent login-redirect race
  that passed 10/10 on re-run. axe can't evaluate text over gradients
  or images, so those spots still deserve a manual look.
- **Accessibility, part 2: the gaps a page-load scan can't see
  (v1.35.10).** I ran axe again across every interactive state:
  - all four question types, the hint, both feedback states and the
    completion screen;
  - a teacher's classroom with students in it;
  - mobile.

  I also tabbed through every page to measure visible focus and read the
  page titles. Fixed:
  - **Page titles (2.4.2):** every app page was titled just "CogniMesh —
    Adaptive K-8 Learning Platform". Each route now has its own title, for
    example "Subjects — CogniMesh".
  - **Skip link (2.4.1):** keyboard users had to tab through the whole side
    menu on every page. "Skip to main content" is now the first tab stop.
  - **Answer state (4.1.2):** answer tiles never reported whether they were
    selected. They now use `aria-pressed`, every option set is a labelled
    group, ordering picks announce their position, and the text answer box
    has a real label rather than only a placeholder.
  - **Result announcements (4.1.3):** "Correct!" and "Not quite" were never
    read out, and the toast disappears on its own. A permanent hidden
    status region now announces each result and its explanation.
  - **Wrong-answer popup:** now a real modal dialog. Focus moves to its
    button and stays there; before, it stayed behind the popup.
  - **Classroom contrast:** the selected classroom's subtitle measured
    4.2:1; it's now `white/90`.
  - **Headings:** the register pages and the practice session had no
    `<h1>`.
  - **Reduced motion:** the OS "reduce motion" setting is now honored.

  Already fine: every tab stop on desktop showed a visible focus
  indicator, and all four question types work from the keyboard with
  click-to-pick, no drag and drop.

  New permanent checks in `09-accessibility.spec.ts`: the skip link really
  moves focus into the page, and every page has a unique "<page> —
  CogniMesh" title. Six session-test locators now match "Correct!" exactly,
  because the new announcement also contains that word. Full e2e: 154
  passed; the only real failure was the known mobile session-start race.

## 2026-10-21

- **Accessibility, part 3: what axe can't measure (v1.35.11).** I wrote
  checks for three things axe skips and ran them on 12 page states,
  desktop and mobile:
  - **Text over gradients:** axe skips these. Failing: the purple
    page-header subtitles on Home, Subjects and Progress
    (`text-white/70`–`/75`, 3.33–3.61:1), the login panel's tagline
    (3.80:1), and its "COPPA-compliant…" line (2.14:1). The subtitles are
    now solid white, because WebKit measured `white/90` at 4.49:1. The
    login text is now `indigo-100/90` and `indigo-200/80`.
  - **Reflow at 320px (1.4.10):** only `/profile` scrolled sideways, by
    6–8px. Bisecting found the cause: an unbreakable student email
    address. It now wraps.
  - **Text spacing (1.4.12):** no text is clipped under WCAG's spacing
    overrides on any page.

  Also fixed while there:
  - The 12 Material Symbols icons weren't `aria-hidden`, so screen readers
    read their ligature names ("logout Sign out", "progress_activity").
  - The profile loading spinner had no text equivalent; it now has a
    status role and "Loading your profile…".
  - The display-name edit input had no label. axe never saw it, because
    it only appears in edit mode.
  - Icon fallback words can no longer widen the layout before the font
    loads.

  These checks now run permanently in `09-accessibility.spec.ts`; the
  logic lives in `e2e/a11y-layout.ts`.
- **Deployed to production.** Everything from 2026-10-14 onward is now
  live, including the sign-out fix, rate limiting, logging and
  accessibility. The deploy service account's three IAM grants were
  applied on request, and then `deploy-prod.yml` ran end to end for the
  first time (run 39629476521, 4m42s, every step green).
  - Live revisions are `api-00009-b5j` and `adaptive-engine-00003-ff7`, at
    commit `a4a2df2`. Hosting serves the new build: per-page titles are
    there and the dead Google button is gone.
  - `/health` reports Postgres, MongoDB and Redis as ok. Responses carry
    rate-limit headers, and log lines arrive with real severities.
  - The new revision cold-started with no startup errors.
  - Rollback if ever needed:
    `gcloud run services update-traffic api --to-revisions=api-00008-rw6=100`.

## 2026-10-23

- **Deployed again (commit `2d31198`, revision `api-00011-qx7`).**
  - This deploy includes the parallel session's question-display fix
    (`a3d80db`) and the `local-admin/` ignore.
  - The first attempt failed only at the Hosting step: `firebase-tools`
    15.34.1, released after the previous deploy, checks service
    enablement with a permission the deploy account lacks. The deploy
    workflow now pins 15.34.0, and the rerun passed.
- **Found: MongoDB keeps being OOM-killed in production. Fix prepared,
  not yet applied.**
  - Since 2026-10-22, about 3% of uptime checks got a 503. The VM's
    kernel log shows the cause: the MongoDB container's 300 MB limit was
    being exceeded by `mongod` (~130 MB) plus a `mongosh` healthcheck
    process (~150 MB) spawned every 10s. The kernel killed `mongosh` six
    times and `mongod` twice in the visible window. The 503 clusters
    (2026-10-22 01:00–03:45 and 2026-10-23 15:00–15:45 UTC) line up with
    those kills.
  - **The ~2,500 Redis timeouts in Error Reporting are a separate,
    earlier outage with the same root cause.** They ran 05:39–16:03 UTC on
    2026-10-20. The previous boot's journal survived, and it shows the
    sequence:
    - 04:18: system jobs start missing deadlines and the MongoDB
      container's healthcheck stalls. It's the same container the OOM
      killer hit on 2026-10-22/23.
    - 04:46: the VM is too starved to renew its DHCP lease ("Could not set
      DHCPv4 address: Connection timed out"), and `ens4` fails.
    - From 05:39: every connection from Cloud Run times out.
    - 05:00–11:44: nothing at all is logged, and then journald itself is
      killed by its watchdog.
    - 15:56: the owner account resets the VM.

    Nothing alerted at the time, because production then ran the old
    `/health`, which always said "ok". (Earlier today I wrote that the
    journal wasn't persistent and that these timeouts were caused by the
    10-22/23 kills. Both were wrong; this is the verified account.)
  - Marked the 8 Error Reporting groups the deploy fixed in code as
    resolved (Kafka, the express-rate-limit warnings, and the 2026-10-09
    deploy and permission errors). The database-connection groups stay
    open until the VM is hardened.
  - The fix is a 100 MB WiredTiger cache, since the default of at least
    256 MB can't fit under 300 MB anyway, plus a zero-memory TCP
    healthcheck every 30s. Tested locally under the same 300 MB limit: it
    reports healthy, auth works, and it uses 112 MiB.
  - The VM's compose file is now tracked as a sanitized reference in
    `infra/production/`.
  - Applying it means one SSH edit and a MongoDB restart. Claude Code's
    safety checks block remote writes, so the owner runs it; the steps
    are in CLAUDE.md.
- **[Bug] Answer options vanished after every answer (v1.35.12).**
  Reported as "many questions don't show the options to choose answers".
  - After Submit, the session page dropped the question entirely in its
    feedback phase. The wrong-answer modal sat over an empty page, and a
    correct answer showed a bare screen for 1.8s. The answered question
    and its options now stay on screen, read-only, with the student's
    choice visible.
  - First questions were always fine: a crawl of 75 skills found
    controls on every one. The bug was only ever after an answer.
- **[Bug] Ordering and matching questions showed their own answer
  (v1.35.12).** The display "shuffle" sorted by a polynomial hash of
  question id + item id. Bank item ids are sequential (`a,b,c` and
  `r0,r1,r2`), so the hashes differed by 1 and the sort returned the
  original order, which is the answer.
  - That affected all 47 ordering and all 46 matching questions.
  - It now uses an avalanching hash, and never shows the answer order.
  - Still open: the API payload itself carries the answer (ordering items
    arrive in order, matching `pairs` are sent already matched), so
    anyone reading network traffic can see it. Fixing that needs a
    server-side shuffle and a new matching DTO.
- **A test per question type.** `e2e/10-question-types.spec.ts` has one
  test each for multiple_choice, true_false, multi_select, fill_blank,
  ordering and matching. Each one:
  - pins a real bank question by stubbing the two session endpoints;
  - checks the right controls appear and Submit stays disabled until the
    answer is complete;
  - checks the exact `answer` shape sent;
  - checks the question stays visible beside the feedback.

  The answer shapes match the API's own `evaluateAnswer` unit tests. All
  6 tests failed on the old page and pass on the new one, on chromium
  and mobile. `fill_blank` previously had no UI test at all.

## 2026-10-23

- **Teachers get a real Home page (v1.36.0).** First item from the
  2026-10-21 UX review. Until now a teacher's Home was the student
  dashboard: zeros, "Sign in as a student to track your learning", and
  student-only nav.
  - **API:** `GET /classrooms/:id/progress` returns each student's
    accuracy, skills practiced and mastered, last activity, and a
    "needs attention" flag. The flags are:
    - `not_started`: no answers yet;
    - `struggling`: under 60% after 10+ answers;
    - `inactive`: no practice in 7 days.

    It also returns a class summary. Only the owning teacher or an admin
    can read it. The shared classroom access check also lets enrolled
    students in, and they must not see classmates' accuracy, so this
    endpoint has its own check.
  - **Home for teachers:** class summary tiles, a Needs attention list,
    and a student table. It has empty states for "no classroom yet" and
    "no students yet", and a class picker when a teacher has several
    classes. Teachers no longer briefly see the student dashboard while
    their role loads.
  - **Nav:** teachers get Home, Classroom, Subjects and Profile, on both
    the sidebar and the mobile bar. The mobile bar had no Classroom link
    for teachers at all. Both bars now read one shared list
    (`components/layout/nav-links.ts`), and the mobile "Learn" tab is
    now "Subjects" to match the sidebar.
  - **Tests:** 6 unit tests cover access (owner, admin, other teacher,
    enrolled student, parent, missing class), the flag thresholds and the
    summary math. `e2e/11-teacher-home.spec.ts` (6 tests × chromium and
    mobile) covers the empty states, nav, flags, class picker, and a
    student being refused the progress endpoint.
- **One meaning of "mastered", "locked" and "average" (v1.36.1).** Second
  item from the UX review. The same student saw 7/22 mastered on Home but
  0/22 on Subjects and Progress.
  - Home counted any attempted skill as mastered. Subjects and Progress
    checked the *current* score, while the server's `masteredAt` (used by
    badges, stats and the teacher view) is set once at 100 and kept. All
    three pages now use `lib/mastery.ts`, which reads `masteredAt`.
  - Skills a student had practiced could show as Locked ("Understand
    hundreds" at 7% on Progress, Locked on Subjects). A practiced skill
    now always shows its progress.
  - "Avg Score 8" on Home (no unit) and "Avg 8%" on Progress averaged over
    every skill, including never-started ones. Both now show "Avg mastery
    N%" over practiced skills, with a one-line explanation that mastery
    weighs question difficulty and isn't percent correct.
  - Progress always loaded Grade 2 Math, whatever the student's grade.
    It now uses the student's grade, like Home.
- **Removed unverified claims from the login page (v1.36.2).** Third item
  from the UX review. The brand panel claimed things nothing supports:
  - "2,400+ active students", "98.2% session completion" and "3.4×
    learning velocity boost", when production has 28 test users;
  - "COPPA-compliant · FERPA-ready · SOC 2 in progress";
  - "Live dashboards for … parents", when the web app has no parent pages.

  Compliance claims on a children's app are a legal statement, not copy.
  The panel now states only checkable facts:
  - K–8;
  - 4 subjects;
  - 23,000+ practice questions (production has 23,930);
  - "Student accounts are created by teachers only", which the API
    enforces with a 403 on student sign-up.

  Real usage or compliance claims can come back once there's a source.
- **Practice sessions get a focus mode (v1.36.3).** Fourth item from the
  UX review.
  - **No app nav while answering.** `AppLayout` takes a `focus` prop.
    An Exit link replaces the nav; it's disabled while an answer is
    submitting, so leaving can't drop it.
  - **Header.** "Question N · Up to 20 questions" replaces "5% complete",
    which hid that sessions can end early. The unlabeled "🎯 76" chip now
    reads "Mastery 76".
  - **Read aloud (🔊)** speaks the question and every choice, for K–2
    pre-readers, using the browser's speech engine. Choices are read in
    their shuffled on-screen order: reading ordering or matching items in
    the order the API sends them would give the answer away.
  - **Wrong answers.**
    - 💪 and "Mistakes help you learn" replace 😔.
    - No score drop is shown: not "−9 → 31" in the dialog, not on the
      mastery chip behind it (which now updates with the next question),
      and not as a negative "Score change" on the end screen.
    - The backdrop is no longer blurred, so the question stays readable.
  - The mascot no longer calls everyone "Explorer".
  - **Gates:**
    - code review: 10 findings, all fixed, including two answer leaks in
      Read aloud;
    - accessibility audit: 0 axe violations in the answering and
      dialog states at 1280px and 320px, every new control at least
      44×44px, no horizontal scroll, logical tab order, focus kept inside
      the dialog;
    - `e2e/12-session-focus.spec.ts`: 5 tests × chromium and mobile. It
      shares a new `e2e/session-stub.ts` with the question-type spec.
  - Not changed: questions still have no hints (0 of 23,930), so Hint
    shows generic guidance. That's a content gap, planned with generated
    questions.
  - **Also fixed:** every page load fired `/auth/me` 4 times (SideNav,
    the mobile bar and the page each asked). `getMe()` now shares one
    in-flight request, so it fires once.
  - **Test-environment note:** one full run took 20 min and timed out in
    `registerAndLoginTeacher`. Re-runs passed in seconds, and the API
    answered in under 0.25s throughout. Every page loads Material Symbols
    from `fonts.googleapis.com`, and `networkidle` waits on that request,
    so a slow internet connection stalls the whole suite. If a run is
    mysteriously slow, check the connection before the code.
- **Home has one primary action (v1.36.4).** Fifth and last item from the
  UX review.
  - The hero has one button: "Start", "Continue" or "Review", then the
    skill. It replaces a hero with no action plus a Quick Actions grid
    that repeated the nav.
  - The button uses the server's existing recommendations
    (`/curriculum/recommendations`). Those already skip skills with no
    questions, so the main button can't send a student into an empty
    session. It's the same "what next" policy as the end-of-session
    screen, rather than a second one on the client.
  - Continue Learning cards are sorted by most recent practice and show
    "N% mastery · Practice →", replacing a bare number in a circle.
  - The empty state is now a pointer to the hero button rather than a
    second primary button.
  - While loading, a placeholder the same size as the button holds its
    place, so nothing jumps when it appears.
  - **Gates:**
    - code review: 9 findings, fixed, including the dead-end fallback;
    - `09-accessibility` passes across every theme;
    - 5 new tests in `03-dashboard.spec.ts` cover each recommendation
      reason, the no-recommendation fallback, and a single primary
      action, on chromium and mobile.

## 2026-10-24 — Migrations in the deploy pipeline

- **Production database migrations now run in `deploy-prod.yml` (v1.36.5).**
  Production had never had a migration applied through the runner. V1–V10
  were applied by hand, and new ones needed the owner to open a tunnel,
  because Claude Code's safety checks block production database access.
  That blocked every planned schema change: kid login, placement, and
  generated questions.
  - **The `db-migrate` Cloud Run job** runs after the image push and before
    the API deploys. It uses the API image (which now carries
    `infra/postgres/migrations`), the `mindmesh-database-url` secret, and
    the network and service account it reads from the live `api` service.
    Postgres stays inside the VPC, with no tunnel. A failed migration
    rolls back, prints its error in the workflow log, and stops the deploy
    before anything changes.
  - **Safer runner.** `--baseline-through` now works only once: on a
    database that has tables but no history, with N between 1 and the
    newest migration. Before, re-running the one-time baseline input with
    11 later would have marked V11 applied without ever running it. Using
    0 would have turned off the "existing tables, no history" refusal.
  - **New rule in CLAUDE.md:** migrations must be backward compatible with
    the running API (add first, remove later), because a migration
    commits while the old API is still serving.
  - **Gates:**
    - security review: no findings;
    - code review: 10 findings, all addressed (the two above, settings
      hardcoded instead of read from the service, failure output hidden in
      Cloud Logging, and doc gaps);
    - migration unit tests: 12, up from 7;
    - the image was built and ran its migrate command against local
      Postgres ("No pending migrations").
  - **Needs the owner:** the first deploy must baseline production once:
    `gh workflow run deploy-prod.yml --ref main -f baseline_through=10`.
    Until then the migration step stops every deploy safely, before any
    change goes live.
  - **Done 2026-10-25, with the owner's approval.** Run 40205763972's
    `db-migrate` job baselined production. That deploy then failed at
    "Deploy API": the new revision timed out connecting to Postgres at
    startup and exited. Production stayed on the previous revision. The
    retry failed the same way. The cause is the database VM's
    intermittent stalls (the MongoDB OOM above, fix not yet applied):
    `/health` itself flipped between 503 and 200 within a minute
    afterwards.

## 2026-10-25 — Kid-friendly login, part 1: the API

- **Students can sign in with a class code and two pictures (v1.37.0).**
  First item of the "math for teachers" plan. Provisioned logins look like
  `roster-<16 hex>@cognimesh.local` plus a 10-character password, which a
  K–2 student can't type. This is the API; the kid screens and printable
  cards come next.
  - **V11 (additive):**
    - `classrooms.login_code`, unique when set;
    - on `students`: `picture_password_hash`, `picture_login_failures`
      and `picture_login_locked_until`.
  - **Teacher endpoints** (owning teacher only):
    - `PUT /classrooms/:id/login-code` turns picture login on, or replaces
      the code;
    - `DELETE /classrooms/:id/login-code` turns it off;
    - `POST /classrooms/:id/students/:studentId/picture-password` gives
      an enrolled student a random pair of 2 of 16 animals, returned once
      for printing.

    Codes are 6 characters from the existing no-look-alike alphabet.
  - **Kid endpoints** (no login needed, rate-limited per IP):
    - `POST /auth/class-login/roster` returns the class's picture-enabled
      students (id, name, avatar) and the picture catalog;
    - `POST /auth/class-login` checks code, student and pictures in order,
      then issues the same tokens and cookies as `/auth/login`.
  - **The lockout is claimed atomically before the password check.** Every
    5th attempt without a success locks the student: 15 minutes, then 30,
    60, and so on, capped at 24 hours. A teacher reset clears it.
  - **Security review (gate):** the first version counted failures only
    *after* the bcrypt check. Firing all 240 picture pairs at once would
    have let every request pass the lock check and logged one in, which
    is account takeover with the class code. Fixed with a single
    `UPDATE … WHERE not locked` that counts the attempt and sets the lock
    before comparing. Verified against the local API: the full 240-pair
    burst got 5 attempts past the lock and logged in 0.
  - **Also from the review:** the class login code was being returned to
    students through `POST /classrooms/join` and `GET /classrooms/:id`. A
    throwaway demo account with a join code could read it. It's now only
    in teacher-scoped queries.
  - **Known limit (judged below the bar, not fixed):** a picture password
    belongs to the student, not to one class. A teacher can set pictures
    for any student enrolled in their class, including one who joined by
    code from elsewhere.
  - **Tests:**
    - 19 unit tests (picture helpers, `classLogin`/roster branches, teacher
      ownership, code collisions);
    - a 20-check script against the real local API;
    - the 240-request burst;
    - the escalation and cap, checked in Postgres;
    - full e2e: 203 passed.
- **The API no longer dies on a slow database at startup (v1.37.1).** Both
  production deploys on 2026-10-25 failed because a new revision's
  single 5-second Postgres connect hit a VM stall, and the process exited.
  `connectAll` now retries Postgres with backoff (1s, 2s, 4s, capped at
  10s) for up to 60s, logging each retry. Cloud Run's startup probe
  allows longer than that.
  - New `lib/retry.ts` has 4 unit tests.
  - Checked by starting a second API with local Postgres paused: it
    logged "PostgreSQL not reachable yet; retrying", then came up healthy
    when Postgres was unpaused.
  - This makes deploys survive short stalls. It doesn't fix the stalls
    themselves: the VM's MongoDB memory fix still has to be applied by
    the owner.

## 2026-10-26 — Second database VM stall

- **Production was down for about 18 hours**, from about 20:00 UTC on
  2026-10-25 to 13:49 UTC on 2026-10-26. `/health` returned 503 or 504 the
  whole time, and at the end it reported all three databases unreachable.
  The VM showed `RUNNING` but didn't answer SSH.
  - **Known:** the serial console shows 17 `mongosh` OOM kills from 16:18
    to 17:16 UTC, then metadata-server timeouts and MongoDB healthcheck
    timeouts from 19:06, then nothing after 20:47.
  - **Unknown:** what happened after 20:47. The previous boot's journal
    (`sudo journalctl -b -1`) hasn't been read; Claude Code's safety
    checks block SSH to the VM, even read-only.
  - **Recovery:** the owner approved a VM reset at 13:45:21 UTC. Redis came
    back at 13:47:40, Postgres at 13:48:05 and MongoDB at 13:49:27. After
    that, `/health` returned 200 with all three databases `ok`.
- **A second, shorter outage followed, from 13:51:22 to 13:52:44 UTC.**
  The VM's `startup-script` metadata reruns the original provisioning
  script on every boot.
  - This time it upgraded containerd and docker-ce. That restarted Docker
    from 13:51:19 to 13:51:54, which restarted all three databases.
  - The serial console timestamps line up with the `/health` failures.
  - The script finished at 13:52:55. Production has been healthy since
    13:52:44.
  - Any future reboot does the same whenever Docker has a new release.
    CLAUDE.md ("Production access") has the command to remove the key.
  - A copy of the script is now in `infra/production/startup-script.sh`.
- **Production state after recovery**, from the deploy history and the
  `db-migrate` job logs:
  - The one-time migration baseline is done ("Baselined through V10",
    10-25 15:17 UTC). `V11__kid_friendly_login` was applied at 16:10.
  - Production still serves `api-00015-95s`, from the 10-24 deploy.
  - All three 10-25 deploys failed after their migrations succeeded. The
    last one (`api-00018-bxw`, image `c80de0a`) exited at startup with
    MongoDB "Server selection timed out after 5000 ms". The v1.37.1 retry
    covers only Postgres.
  - So the 10-24 code is running against the V11 schema. `/health` is 200
    on it, but that only checks connectivity, not every query.

## 2026-10-28 — Database VM hardening applied

The owner approved each change. Before them, the VM had been stable since
the 10-26 reset: no OOM kills or healthcheck errors in the serial log.

- **Startup script removed** from the VM's metadata, so a reboot no longer
  upgrades Docker and restarts the databases. A copy is in
  `infra/production/startup-script.sh`.
- **1 GB swap file added** (`/swapfile`, in `/etc/fstab`), so memory
  pressure slows the VM down instead of stalling it. Before this, 190 MB of
  969 MB was available and there was no swap.
- **MongoDB memory fix applied**, matching
  `infra/production/docker-compose.prod.yml`:
  - a 100 MB WiredTiger cache;
  - a TCP healthcheck every 30s instead of `mongosh` every 10s.
  - The edit was made by exact-match replacement. It changed only those
    three lines, checked against a backup
    (`docker-compose.prod.yml.bak-20261028`), and passed
    `docker compose config` before only the MongoDB container was
    recreated.
  - The container was recreated at 01:28:24 UTC and was healthy by
    01:29:27. `/health` returned 200 straight after.
  - Measured afterwards: 434 MB available and 160 MB swapped.
  - MongoDB sits at about 211 MiB of its 300 MiB limit, not the ~110 MiB
    predicted, so there's less headroom than planned.
- **Still pending, for the owner:** the MongoDB memory fix and a swap file
  (CLAUDE.md, "Production access"). This is the second stall in six days
  on the same 1 GB VM.

## 2026-10-28 — Kid-friendly login, part 2: the screens

- **Young students can sign in with a class code and two pictures
  (v1.37.2).** These are the screens for the v1.37.0 API.
  - **`/class-login`:** the student types the class code once (the device
    remembers it), taps their name, then taps their two pictures in order.
    Every step has Read aloud. A wrong order resets the picks and says
    "Those aren't your pictures. Try again!"
  - The Student tab on `/login` links to it.
  - **Teachers get a "Picture sign-in" panel on `/classroom`:**
    - turn it on, make a new code, or turn it off;
    - make pictures for every student who has none, or new pictures for
      one student;
    - print login cards.

    Pictures are shown only once, so the cards stay on the page until
    printed, even if the teacher looks at another class first.
- **API changes that came out of building the screens:**
  - The wrong try that sets the lock now says "Too many tries…". Before,
    it said "Try again!" and the kid was locked out on the next tap.
  - **A class code changed or turned off mid-session.** If the teacher
    does this while a device is open, sign-in now returns 404
    `CLASS_CODE_NOT_FOUND`, and the device asks for the new code. Before,
    every kid's pictures were rejected. Whether a code works was already
    public through the roster endpoint.
  - A refused attempt reports the real lock time, even when a parallel
    request set a longer lock.
- **The API now retries MongoDB and Redis at startup too.**
  - **Why:** `api-00018-bxw` (image `c80de0a`) exited when MongoDB's
    5-second server selection timed out; v1.37.1 retried only Postgres.
  - **MongoDB** now retries the same way as Postgres.
  - **Redis** waits up to 60s for ioredis's own reconnects. Calling
    `connect()` again would open a second connection.
  - Startup retries log at warn level, not error.
  - **Checked** by starting a second local API with MongoDB and Redis
    down for 8 seconds. MongoDB retried at 5s and connected at 8s, Redis
    connected at 12s, and the API started listening.
- **Code review (gate): 15 findings, 14 fixed.** Among the fixed ones:
  - a failed roster load (rate limit or server error) erased the device's
    saved class code;
  - a slow roster response could show one class's students under another
    class;
  - `/class-login` was missing from `firebase.json`'s no-cache page list;
  - tapping "Go back" during a sign-in could still sign in as the previous
    student;
  - unprinted cards were lost when the teacher switched classes.

  Not fixed: making the picture resets run in parallel. bcryptjs runs on
  the API's single thread, so parallel requests wouldn't finish sooner.
- **Accessibility review (gate):**
  - Focus now moves to each step's heading. Before, it fell back to
    `<body>`.
  - Buttons that are busy or locked use `aria-disabled`, so keyboard focus
    stays put.
  - The browser's default focus ring measured 2.61:1 against the picture
    tiles. The page now uses a 4px white ring, measured at 19.68:1
    against the page.
  - Errors go through an always-mounted alert region, as CLAUDE.md
    requires.
  - A grey "ABC123" placeholder was removed: a pre-reader could take it
    for a code that was already filled in.
  - axe scans of every step and of the teacher panel pass.
  - **Not done:** a pass with a real screen reader.
- **Security review (gate): no findings.**
- **Printing:** the first version printed a blank page, because the app
  shell's scroll container clipped the cards. The cards are now a
  print-only copy placed directly under `<body>`. This was checked by
  printing to PDF and is covered in e2e.
- **Tests:**
  - 291 API unit tests;
  - `13-class-login.spec.ts`: 10 tests on each of the two projects;
  - `09-accessibility` now covers the kid steps and the teacher panel;
  - full e2e: 224 passed and 1 skipped. The one failure is the known
    mobile session-start race (CLAUDE.md, "Known issues"). No sleep
    happened during this run.
- **First full e2e run:** it took 52 minutes, and 4 mobile tests timed
  out. The Mac was on battery and kept going into idle sleep: the pmset
  log shows a 952-second sleep, matching a 950-second freeze in a probe
  script. Tests only ran during brief wakes. The run was repeated under
  `caffeinate -i`.

## 2026-10-28 — Two student-data leaks closed

The first two items from the production-readiness plan. Production still
runs the 10-24 revision, so these go live with the next deploy.

- **The leaderboard no longer shows every student in every school
  (v1.37.3).**
  - **Before:** `GET /gamification/leaderboard` ranked the top 20–50
    students system-wide, with display names. It only needed a signed-in
    user, and `POST /auth/demo` signs in anyone on the internet as a
    student. Teachers often enter real names, so this exposed children's
    names and progress across schools.
  - **Now:** it ranks only students in active classrooms that have the
    leaderboard turned on, and that the requester teaches or is enrolled
    in.
    - The setting is `classrooms.settings.leaderboardEnabled`, which
      already existed and defaults to off. There's no teacher setting for
      it yet, so for now the list is empty for everyone.
    - Demo accounts and parents get an empty list.
    - No web page used the endpoint, so nothing visible changes.
  - `?limit=abc` or `?limit=-1` used to cause a 500. It now falls back to
    20, clamped to 1–50.
  - **Tests:** a new integration test runs the real SQL against Postgres,
    inside a rolled-back transaction, through 5 scenarios. It fails all 5
    when the query is made global again.
- **Answers can no longer be read out of the question payload (v1.37.3).**
  - **Before:**
    - Ordering items reached the client as `a, b, c…` in the correct order;
      only `correctPosition` was stripped.
    - Matching was sent as joined pairs (`l0`↔`r0`).
    - Multiple-choice options went out in bank order, and some skills put
      most answers first (e.g. 26 of 39 in `math-1-partition-shapes`).
    - Every question also carried its explanation, which often states the
      answer ("5 + 2 = 7. Count on from 5…").

    Anyone with devtools could answer correctly, which makes mastery data
    untrustworthy.
  - **Now:**
    - Every choice gets a per-session HMAC id, keyed off `JWT_SECRET`
      under its own label, so no new secret is needed.
    - Choices are sent in that id's order, which shuffles them. True/false
      keeps True first.
    - Matching goes out as separate `leftItems` and `rightItems`.
    - The explanation arrives only with the graded answer, as the page
      already expected.
    - `unmaskAnswer` maps answers back for grading, keyed on the stored
      session id. Raw bank ids and ids from another session are graded
      wrong.
    - Stored responses still hold bank ids.
    - The session page letters options by position, not by id, on the
      tiles and in Read aloud.
  - **Deploy notes:**
    - A student who is mid-question when this deploys gets that one
      question graded wrong.
    - A page still running the old bundle shows matching questions empty,
      and odd tile letters, until reloaded.
    - Rotating `JWT_SECRET` affects only questions on screen at that
      moment, which grade as wrong.
  - **Tests:**
    - 15 masking and unmasking unit tests replace 6. They include that raw
      bank ids are refused and that no type sends its explanation.
    - A session test checks that grading and storage use the unmasked
      answer.
    - The e2e matching fixture moved to the new shape.
  - **Live check against a local API, as a demo student would try it:**
    - the leaderboard was empty;
    - no payload carried a bank id;
    - the correct raw bank id was graded wrong;
    - correct answers via the new ids were graded right for multiple
      choice, ordering and matching;
    - stored responses held bank ids.
- **Still open, found by the security review:** `submitAnswer` doesn't
  check that the question was served in this session, or that it hasn't
  already been answered. So a student can answer wrong, read the
  explanation that comes back, and resubmit for credit. This predates the
  change, and is next on the list.
- **Reviewed with `/code-review`.** It found the explanation leak, the
  session-id keying and the `limit` 500, all fixed here. A security review
  found no vulnerabilities in the change.
- **Verified on the code as committed:**
  - build, typecheck and lint;
  - 301 API unit tests;
  - the leaderboard integration test;
  - `db:verify`;
  - the full e2e suite against the worktree's own API and web servers:
    - 221 passed, 1 skipped, 4 failed (40.5 minutes, machine under load).
    - Three of the failures were timeouts. They passed on a rerun.
    - The fourth is the known mobile session-start race (CLAUDE.md, "Known
      issues"). It failed the same way, 3 runs out of 3, on the unchanged
      9fa65b4. Desktop Chromium passed it 3 out of 3 on both.
  - pytest wasn't run locally because there are no Python changes; CI runs
    it.

## 2026-10-28 — One graded answer per served question

- **A student can no longer answer, read the explanation, and resubmit
  (v1.37.4).** The security review of v1.37.3 found this.
  - **Before:** `submitAnswer` graded any `questionId` it was sent. That
    meant:
    - answering the same question again after the wrong-answer explanation
      had shown the answer;
    - answering a question the session never asked. Fill-in answers aren't
      masked, so one learned in another session could be replayed.
  - **Now:** the session records the question it's waiting on, in
    `sessions.current_question_id` (migration V12, additive and nullable).
    - `submitAnswer` claims it in one atomic `UPDATE … WHERE
      current_question_id = $2` before grading.
    - Anything else gets a 409, worded for the student: "That question was
      already answered. Refresh the page to keep going."
    - Simultaneous submits of the same answer settle to exactly one graded
      answer.
  - **Resume re-serves the question the session is waiting on** instead of
    picking a new one. So two quick reloads can't leave the page showing a
    question the session no longer accepts. If that question no longer
    exists, for example after a reseed, it picks a new one.
  - **Deploy notes:**
    - `deploy-prod.yml` applies V12 before the new API starts, through the
      `db-migrate` job.
    - Sessions that are active at deploy time have no waiting question
      recorded. Their next submit gets the 409, and a refresh resumes with
      a new question.
  - **Tests:**
    - 6 new unit tests:
      - claims before grading;
      - a 409 records nothing;
      - the next question and the first question become the waiting one;
      - resume re-serves the waiting question, or picks anew if it's gone.
    - 4 integration tests run the claim against real Postgres: once only,
      the wrong question, no question yet, and a completed session.
  - **Live check against a local API:**
    - resume returned the same question;
    - the first answer was graded;
    - resubmitting it got a 409;
    - a question from another skill got a 409;
    - three simultaneous submits gave 200, 409 and 409.
- **Verified:**
  - build, typecheck and lint;
  - 307 API unit tests;
  - both integration suites;
  - `db:verify`;
  - the full e2e suite on the worktree's own servers, run under
    `caffeinate -i`: 225 passed, 1 skipped, 0 failed, in 12 minutes.
  - The known mobile session-start race passed in that run but still
    fails when run alone (5 out of 5). It isn't fixed, and stays under
    "Known issues".

## 2026-10-28 — Question bank, Phase 0.1: explanations that teach the right rule

First item of the question-bank plan
(`claude-agent/analysis/2026-10-28-mindmesh-question-bank-plan.md`).

- **150 grade-7 explanations stated the wrong rule (v1.37.5).** The
  `math-7-add-subtract-rational` generator used one explanation for both
  signs of `b`. So "−20 − (3)" said "Subtracting a negative is the same as
  adding its positive value" (78 items), and "−20 + (3)" said "Adding a
  negative is the same as subtracting" (72 items). The answers were right;
  the rule taught was wrong. Each explanation now matches the sign of `b`.
- **The same generator only ever started from a negative number.** A
  count cap stopped its loop at a = −7, so the skill never asked things
  like "8 + (−3)". The first operand now spans −20 to 19, in steps of 3.
  The skill has 328 items: 162 start from a positive number and 166 from
  a negative one. The bank is 24,042 questions, up from 24,030.
- **`db:verify` now checks explanations against the parsed prompt** (new
  `lib/content-checks.ts`), for every "A op B = ?" item:
  - a sentence-opening sign rule ("Adding a negative…", "Subtracting a
    positive…") must match the actual operation and the sign of B;
  - an explanation that states results ("= N") must state the answer
    among them. Worked steps like "30 + 20 = 50" or "42 tens = 420" are
    fine.

  Against the old generator it fails with exactly the 150 errors (72
  addition, 78 subtraction); the fixed bank has 0.
- **The independent arithmetic re-check covers more than twice as many
  items: 5,995, up from at most 2,600.**
  - **Before:** it matched only plain integers and decimals with an ASCII
    minus.
  - **Now it also handles:**
    - a Unicode minus and operands in parentheses;
    - comma-grouped numbers;
    - fractions and mixed numbers, compared by value, so `2/16` equals
      `1/8`;
    - answers that carry a unit ("13 cm").
  - **It now flags:** division by zero.
  - **It rejects:** malformed numerals like "1,23" and "(3,4)".

  All 5,995 match.
- **Code review (gate): 15 findings, all addressed.** The ones that
  changed the design:
  - **False positives.** The first version matched phrases anywhere, so
    it would have failed CI on correct text like "Adding a negative prefix
    like un-". Its result check also misread worked steps; 9 false
    positives appeared in the real bank before it was redesigned.
  - **Only one direction.** It missed the mirror case ("subtracting a
    positive" on a negative operand).
  - **Silent skips.** It skipped division by zero and answers with units.
  - **A malformed question** could crash the verifier before it printed
    its report. Later sections now visit only schema-valid questions.
- **Removed the `mathjs` dev dependency**, which nothing uses any more.
- **Known, not changed:** seeding deletes and reinserts every question
  with new random ids, so every reseed changes every id. Plan item 0.3
  (content as data, with stable ids) is where that gets fixed.
- **Production:** the fix reaches students with the next production
  reseed (readiness plan 0.5). Until then, production keeps the 150 wrong
  explanations.
- **Verified:**
  - 63 new unit tests for the parsing and explanation rules;
  - 370 API unit tests in total;
  - typecheck;
  - `db:verify` (exit 0);
  - full e2e: 224 passed and 1 skipped; the one failure is the known
    mobile session-start race. No sleep happened during the run.

## 2026-10-29 — Question bank, Phase 0.2: standards coverage matrix

- **The official standards are now in the repo as data (v1.37.6)**, in
  `content/standards/`. Each file records its source, retrieval date and
  license notice.

  | File | Contents | Source |
  |---|---|---|
  | `ccss-math.json` | 229 CCSS math standards, K–8, with text and lettered parts | corestandards.org domain pages |
  | `ccss-ela.json` | 373 CCSS ELA standards, K–8 (RL, RI, RF, W, SL, L) | corestandards.org strand pages |
  | `ngss-pe.json` | 137 NGSS performance expectations, K–8 including the K–2 and 3–5 engineering bands; codes only | NGSS "All DCI" PDF |

  - **CCSS:** corestandards.org's XML download currently returns its "not
    found" page, so the HTML was parsed instead. Placeholders like "(W.1.4
    begins in grade 3)" are dropped. Grade 3 math has 25 standards, which
    matches a manual count.
  - **NGSS:** the website's paginated search listing turned out to be
    incomplete; it never shows K-PS3-1 or K-PS3-2. So the codes come from
    the official PDF, and the "All Topic" PDF gives the identical set. Only
    codes are stored: the PDFs say "©2013 Achieve, Inc. All rights
    reserved."
- **`npm run content:coverage`** (new `lib/standards-coverage.ts`) writes
  `content/standards/COVERAGE.md`. For every standard it lists the skills
  tagged with it and the questions behind them. A tag on a lettered part
  counts for its parent standard. It needs `DATABASE_URL`, because skills
  live in Postgres.
- **What it shows today:**

  | Subject | Standards with at least one skill |
  |---|---|
  | Math | 117 of 229 (51%); 36–81% depending on grade |
  | ELA | 61 of 373 (16%) |
  | Science | 71 of 137 (52%) |

  - **ELA by strand:** RL 22%, RI 20%, RF 25%, L 27%, W 9%, SL 0%. Writing
    and speaking can only partly be practised with auto-graded items.
  - **Science:** no skill covers the K–2 or 3–5 engineering bands.
  - **Social studies** only lists NCSS themes until the framework is
    chosen. Themes V, VIII and IX have no skill.
- **Data error found, not fixed:** `sci-K-five-senses` is tagged
  `NGSS.K-PS4-1`, which doesn't exist; kindergarten has no PS4 performance
  expectation. Choosing the right tag is a content decision, and changing
  it needs a migration.
- **Code review (gate): 15 findings; 14 fixed, 1 not taken.**
  - **Corrupted standard text.** The first scrape stripped every `<sup>`,
    which removed exponents along with footnote markers: 8.EE.A.1 read
    "3 × 3 = 3 = 1/3 = 1/27". It also left entities like `&radic;` and cut
    italic examples badly. The parser now:
    - drops footnote markers;
    - writes exponents as superscripts (3² × 3⁻⁵ = 3⁻³);
    - keeps examples;
    - decodes entities after tags are stripped.

    No entities or tags are left in either file.
  - **Double counting.** A skill tagged with both a standard and its part
    was listed, and counted, twice.
  - **Report robustness:**
    - tags must match exactly, and a case-only mismatch is reported;
    - rows are ordered by skill id;
    - the report records which database it read, and refuses to write when
      it finds no skills;
    - social-studies tags are format-checked;
    - pipes are escaped in table cells;
    - the CCSS copyright notice is printed.
  - **Not taken:** a minor version bump. Repo practice uses patch versions
    for tooling; this ships no product feature.
- **Verified:**
  - the generated counts against the database (117 distinct math codes);
  - the grade 3 detail by hand;
  - texts spot-checked against the source HTML (8.EE.A.1–3, 6.RP.A.2,
    7.RP.A.1, K.G.B.6);
  - API lint in CI mode;
  - typecheck;
  - full e2e: 222 passed and 1 skipped, with 3 mobile failures. One is
    the known session-start race.
  - The other two (bottom nav visible; the Home "Review" button) ended
    on the login page with the student's session not recognized.
  - Both spec files then passed 18/18 on mobile, twice. The cause of
    that one lost login wasn't found. This change touches no app or auth
    code. No sleep happened during the run.

## 2026-10-29 — v1.37.4 review fixes, practice feedback, and a privacy contact that works

- **v1.37.4 deployed** (`dbc09ce`, revision `api-00019-748`). V12 was
  applied by the pipeline, and both cold starts connected on the first try.
  A live production check as a demo student found:
  - the leaderboard empty;
  - choice ids masked, with no explanation or pairs in the payload;
  - a resubmitted answer refused with a 409.
- **Fixes from the `/code-review` of v1.37.4 (v1.37.7):**
  - **A failed save no longer loses the answer.**
    - The claim now happens just before the first write, so a failure
      before it costs nothing.
    - If recording fails and no response was stored (checked in
      `session_responses`), the claim is released. The question goes back
      to the pool and becomes the waiting question again, unless a newer
      one already is.
    - Recording is two writes, so a release after the first one could
      have graded the answer twice.
    - Before, the answer was gone and every retry got a 409.
  - **Two tabs can't get one question graded twice.**
    - Claiming now also records the question in
      `sessions.answered_question_ids` (migration V13, additive).
    - Choosing the next question excludes those ids, and serving refuses
      them.
    - Before, a reload during an answer still being saved could serve and
      grade the same question again.
  - **Concurrent requests serve the same question.** Serving is a
    compare-and-set (`serveQuestion`): whichever request serves first
    wins, and the others serve that one too. Before, the last write won,
    and another tab was left showing a rejected question.
  - **Two kinds of 409.**
    - `QUESTION_CLOSED`: the session is waiting on a different question.
      The page reloads into it by itself, instead of showing an error no
      resubmit can clear. The wording is "This question is no longer
      open", not "already answered".
    - `SESSION_ENDED`: the page explains instead of reloading. Reloading
      could start a session that abandons another tab's session for a
      different skill, and the two tabs would keep ending each other's
      sessions.
  - **A question claimed between being picked and being served** is
    replaced by another candidate, up to 3 tries. Before, the session
    could end early.
  - **Resume skips retired questions.** A waiting question that's been
    retired or deleted is dropped, and a new one is picked.
  - **Resume reads past responses only when it has to pick a new
    question.**
  - **A test that couldn't catch a regression now can.** The next-question
    test uses a different id from the question just answered.
- **Found by a live check of this release itself: concurrent session starts.**
  - Background: `createSession` abandons any active session, so of two
    simultaneous starts, the first one's session was gone by the time it
    served a question.
  - Now, when selection finds its session has ended, it raises
    `SESSION_ENDED`.
    - A start then retries once and resumes the session that won.
    - An answer gets the 409. The answer is already saved, and the ended
      session is never completed or given the completion bonus. Before,
      it could be marked completed and given the bonus.
  - Submitting to a session that has ended is now `SESSION_ENDED` (409).
    It used to be a 400.
  - Two simultaneous starts converged on one session and question in 5 out
    of 5 live tries.
  - The known mobile race test still fails sometimes. See "Known issues"
    in CLAUDE.md.
- **Practice feedback (the owner's requests).**
  - **"Correct!" is now the same pop-up as "Not quite", in green:** an emoji,
    the heading, the explanation, XP and mastery, and a Next button.
    - It's at the bottom on phones and centered on desktop.
    - It closes itself after 3 seconds, and Next skips the wait.
    - It replaces the small toast at the top of the screen, which was far
      from the Submit button the student had just tapped.
  - **Finishing a session plays a confetti burst** over the completion
    screen.
    - It's plain CSS (`components/Confetti.tsx`) with no new dependency.
    - It's skipped entirely for anyone who prefers reduced motion.
  - **Found on the way:** `.s-card` is unlayered CSS, so it overrides
    Tailwind's `bg-*` and `border-*` utilities. The "Not quite" pop-up's
    intended red tint has never shown; it renders white. The green pop-up
    doesn't use `.s-card`. "Not quite" stays white on purpose, since that
    reads more encouraging.
  - **Slow readers can hold it open.**
    - Moving the pointer over it, touching it, or pressing a key other
      than Enter or Space holds it open until Next.
    - It responds to pointer movement, not entry, because the card often
      opens under the pointer that just tapped Submit.
    - The result is also announced through the always-on live region.
    - Screen-reader users still get 3 seconds unless they press a key.
      That's an open accessibility question (WCAG 2.2.1).
- **Privacy and terms pages: a contact that works.**
  - Both pages told parents to email `privacy@` or `hello@cognimesh.local`,
    which can't receive mail. Both now use `admin.alokasys@gmail.com`.
  - The retention section described a "soft delete, purged after a window"
    that doesn't exist. It now says what happens: deletion is by email
    request, done by hand, and daily backups are kept for 7 days.
- **Security review:** no vulnerabilities found. It noted one correctness
  gap, now fixed. `submitAnswer` stored responses under the URL's
  spelling of the session id but checked for them under the stored one.
  An uppercase UUID would make the "was it stored?" check miss. It now
  uses the stored id after the lookup. This fix came after the full e2e
  run below and is covered by a unit test.
- **Tests:**
  - 13 unit tests for serving, claiming, releasing, retired questions,
    concurrent starts and the session-id fix;
  - 7 integration tests against real Postgres (12 in all);
  - e2e tests for:
    - reloading on a 409;
    - the green pop-up closing itself;
    - confetti on the last answer;
    - no confetti with reduced motion.
- **Verified:**
  - typecheck and lint;
  - 313 API unit tests and the integration tests;
  - `db:verify`;
  - the full e2e suite on the worktree's own servers, under
    `caffeinate -i`: 237 passed, 1 skipped, 0 failed.
  - After rebasing onto v1.37.5 and v1.37.6 (the other session's content
    fixes and standards data, which don't change runtime code): typecheck, lint, 380 unit tests and
    `db:verify` passed again.

## 2026-10-29 — Question bank, Phase 0.3a: stable question ids and incremental seeding

- **Question ids no longer change on every reseed (v1.37.8).**
  - **Before:** every seed run deleted all questions and reinserted them
    with random `nanoid` ids. A reseed cut every recorded answer off from
    its question, which item statistics and calibration (plan Phase 5)
    depend on.
  - **Now:** an id is `q_` plus 16 hex characters of a SHA-256 of skill id
    and prompt. All 24,042 are unique, and two independent builds of the
    bank are byte-identical. `db:verify` errors on a repeated skill and
    prompt, so CI catches it before a reseed does.
- **Seeding is incremental** (new `lib/seed-plan.ts`, 18 unit tests):
  - it inserts new questions, replaces changed ones whole, and archives
    removed ones (`status: 'archived'`) instead of deleting them;
  - `createdAt`, `responseCount` and `calibrationStatus` are kept, and
    `irt` follows the bank until an item is calibrated;
  - inserts and replacements run before archiving, so a run that fails
    partway leaves duplicates rather than missing questions, and rerunning
    finishes the job.
- **The correct answer no longer moves on every reseed.**
  `seed-expansion.ts` places each multiple-choice answer by a hash of the
  question's id. With random ids, 1,899 items put their answer at a
  different position on each run. The stable ids fix that.
  - Compared with the previous build, all 24,042 items are identical
    apart from option order: 1,906 moved, once.
  - Answer positions stay balanced: A 5,968, B 5,555, C 5,473, D 5,283.
- **The questions collection had no indexes.** `infra/mongodb/init`
  creates them in a database named `mindmesh`, but the app uses
  `cognimesh`. So the collection had only `_id`, and every answer looked
  its question up by scanning about 24,000 documents.
  - New `lib/mongo-indexes.ts` creates questions `id` (unique) and
    `skillId`+`status`, plus `session_responses` `sessionId`+`questionId`.
    It runs at API startup (not awaited, failures only logged) and in every
    seed run.
  - Locally, an id lookup examines 1 document, and a per-skill query
    examines exactly the 403 it returns.
  - The init script itself is unchanged. Pointing it at `cognimesh` would
    also apply its validator, whose grade list stops at 5.
- **Code review (gate): 14 findings, 12 fixed:**
  - **An answer could leak through leftover fields.** Updating with `$set`
    left behind fields a question no longer had. A fill-in item turned
    into multiple choice under the same prompt kept its `answer`, and it
    went to students. Replaced documents now carry only the new version.
  - **A hash of the answer key went to students.** The first version
    stored a `contentHash` on each question, and question payloads include
    every field, so a student could check candidate answers offline against
    it. Nothing is stored now; hashes are computed at seed time, with
    sorted keys.
  - **Authored difficulty changes never took effect,** because `irt` was
    insert-only even though nothing calibrates yet. Removed questions were
    hard-deleted, which cut off their recorded answers.
  - **Smaller fixes:**
    - the ids are 16 hex characters, not 12;
    - the indexes live in shared code, run at startup and cover
      `session_responses` too;
    - the stale `q_<nanoid>` type comment is fixed;
    - CLAUDE.md now says that changing a skill id also re-ids a question.
  - **Not taken:**
    - Archiving before inserting. Inserting first means a failed run
      leaves duplicates rather than missing questions.
    - Guarding the narrow case of a question answered mid-reseed. CLAUDE.md
      says to reseed at low traffic.
- **Second code review, on the redesign: 14 findings, 12 fixed:**
  - **The order guarantee didn't hold.** `ordered: false` let a failed
    insert be followed by the archive step, which could leave a question
    with no active copy. Writes are now one ordered `bulkWrite`, and the
    seed fails if the written counts don't match the plan.
  - **Calibration and holds:**
    - "calibrating" counted as calibrated; only `calibrated` does now;
    - a calibrated item whose graded content changes has its calibration
      reset, rather than pooling responses to two different items;
    - an operator's `review` or `draft` status survives a reseed.
  - **Indexes:**
    - they use default names, so an equivalent index that already exists
      doesn't block the seed;
    - a startup index failure is logged as an error, so it reaches Error
      Reporting.
  - **The decoy database is gone.** `infra/mongodb/init` no longer creates
    `mindmesh`, the database nothing reads.
  - **Smaller fixes:**
    - a reseed reads only active documents, plus archived ones that are
      back in the bank;
    - the duplicate-id message says which bank entries clash;
    - one shared document type.
  - **Deferred:**
    - *Prompt-derived identity.* A typo fix re-ids the item; Phase 0.3b's
      content files will pin ids.
    - *Index creation inside the `db-migrate` deploy job.* That needs
      MongoDB credentials in the job; for now every seed creates the
      indexes and stops on failure.
- **Production:**
  - The next reseed (readiness item 0.5) changes every id one last time.
    The old random-id documents are archived, not deleted.
  - An in-progress session then drops its waiting question and serves a
    new one; `waitingQuestion` already handles that.
  - It may repeat a question it had answered under an old id.
- **Verified:**
  - typecheck;
  - lint in CI mode;
  - the full API unit suite;
  - **Local reseeds:**
    - the first archived 24,042 old documents and inserted 24,042 under
      the new ids;
    - later runs left all 24,042 unchanged;
    - both collections have their indexes, and an id lookup examines 1
      document.
  - **Migration path, on the final code**, against three fake
    old-scheme documents, one question with a stale explanation, and
    one on an operator `review` hold:
    - the plan was 1 replaced and 3 archived, and the writes matched;
    - the stale explanation was gone;
    - the hold stayed in place.
  - full e2e on the final code: 236 passed and 1 skipped; the one
    failure is the known mobile session-start race. No sleep happened
    during the run.

## 2026-10-29 — Question bank, Phase 0.3b: hand-written questions become reviewable content files

- **The 4,180 hand-written questions moved out of code (v1.37.9)** into
  `content/items/<subject>/<grade>/<skillId>.json`: 264 files, one per
  skill.
  - **Where they came from:** 701 were literals in `seed.ts` (1,246 lines,
    now 105). 3,479 came from `seed-expansion.ts` loops (6,755 lines,
    deleted).
  - **Why:** a teacher reviewer can now read and change items one by one,
    and a review diff shows exactly which option or explanation changed.
  - **Layout:** one line per field and one per option.
  - **Seeding is unchanged:** generated questions still come from
    `seed-generated.ts` and merge after content.
- **Ids are pinned in the files**, so fixing a prompt typo keeps the
  item's id and its recorded answers. New items get theirs from
  `npm run content:pin-ids`, which writes the files back in the same
  layout. It reproduces all 264 files byte for byte.
- **The loader (`content-items.ts`) is strict.** It rejects:
  - unknown fields, so a misspelling fails CI;
  - a file at the wrong path for its skill, subject and grade;
  - an id or prompt used twice across all content.

  A prompt repeated between hand-written items used to drop one of them
  silently in the merge (CLAUDE.md records two lost questions, 2026-10-12).
  It's now an error.
- **A lost generated question now fails CI.** The merge skips a generated
  question whose prompt or id is already in the bank: 528 today.
  - They're listed in `content/generated-skips.tsv`, and `db:verify` fails
    on any difference, naming each newly skipped prompt.
  - Accept an intended change with `npm run db:verify -- --accept-skipped`.
  - Before, finding them needed a hand-written pre-merge scan. Checked by
    adding a hand-written copy of a live generated prompt: verify failed
    with "1 newly skipped (math-2-add-within-20: 0 + 6 = ?)".
- **Code review (gate): 15 findings, all fixed:**
  - **Status in a content file had no effect** on items already in the
    database. The bank now decides status: `review` or `draft` in a file
    pulls an item, and `active` restores it. This replaces v1.37.8's rule
    that a status set by hand in the database survives a reseed, so
    content files are now the one place to hold an item.
  - **Each question type is held to its own fields.** A multiple-choice
    item could have kept a leftover `answer`, which would reach students.
    `db:verify` (for every question) and the loader now check:
    - which answer fields each type may carry;
    - that choice ids are unique and contain no `:`;
    - the IRT guessing parameter by type;
    - that a glossed fill-in answer also lists its variants, which `fb()`
      used to add for hand-written items.

    All 24,042 current questions pass.
  - **Ids could collide.** 48 hand-written items share prompt and id with a
    skipped generated question. Editing one of those prompts would have
    let the generated twin back in under the same id and blocked every
    reseed. The merge now also skips by id.
  - **`content:pin-ids` could do damage.** It could reuse an id or rewrite
    a malformed file. It now picks an unused id, skips files it can't
    safely read, and validates everything afterwards.
  - **Clearer errors:**
    - a JSON syntax error names its file, and a byte-order mark is
      accepted;
    - a misspelled field is named.
  - **Smaller fixes:**
    - stale docs and comments;
    - one shared directory walker;
    - tests no longer leave temp directories behind.
- **Schema v2 fields** (plan section 3.3), all optional and not used by
  any item yet:
  - `standards` (CCSS, NGSS or NCSS codes);
  - `dok` (1–4);
  - `hint`;
  - `status` (`draft` or `review` keeps an item from being served);
  - `provenance`: source, author, AI-assisted, reviewer and date. It stays
    in the files and is never written to the database.
- **Deferred: per-option rationales.** `QuestionRepository.toDTO` strips
  only `isCorrect` from options, so a rationale stored there would reach
  students before they answer. They'll come together with a whitelist in
  the student payload, with its own security review.
- **Verified:**
  - **The bank is unchanged.** All 24,042 questions are byte-identical to
    v1.37.8, compared by id over every field, and a local reseed reports
    24,042 unchanged.
  - The bank is still identical after the review fixes, and a reseed is
    still a no-op.
  - New tests for the loader, formatter, `pinIds`, shape checks and the
    status rule; 422 API unit tests pass.
  - `pin-ids` restored a removed id byte for byte.
  - typecheck and lint;
  - `db:verify` clean;
  - full e2e: 236 passed and 1 skipped; the one failure is the known
    mobile session-start race. No sleep happened during the run.
    The review fixes that followed changed only the content tooling,
    not the API or web app.

## 2026-10-29 — Question bank, Phase 0.4: answer cues fail CI for new questions

- **`db:verify` now checks every question for answer cues (v1.37.10)**
  (new `answerCues` in `content-checks.ts`). These are the cues the
  question-bank plan measured, from Haladyna, Downing & Rodriguez's
  item-writing guidelines:
  - **The correct option is clearly the longest:** at least 25% and 8
    characters longer than every other.
  - **A wrong option uses an absolute word** ("always", "never", "only"…),
    when the correct one has none.
  - **The explanation adds nothing to the answer:** "Roots is correct.",
    "The answer is sunlight.", "Yes, that statement is correct." This is
    feedback that doesn't teach. Explanations only show after answering,
    so it doesn't give the answer away.
  - **"All of the above" or "none of the above".**
- **Existing cues are recorded; new ones fail.**
  - `content/cue-baseline.tsv` lists the 1,276 cue entries present today,
    keyed by question id and cue, so editing a prompt doesn't make an entry
    look new.
  - CI fails on a new cue, and on a baseline entry that no longer applies,
    so a fixed cue can't quietly come back.
  - **Flags:**
    - `npm run db:verify -- --accept-cues` only shrinks the list after
      fixes;
    - `--accept-cues=all` records everything, and should only be used on
      purpose.
  - **A deliberate exception** on a hand-written item goes in its content
    file as `allowedCues`, which stays out of the database.
  - `content/generated-skips.tsv` now uses the same id-keyed format and
    helper.
- **CI prints the cue rate per subject**, and lists the 132 skills over
  the plan's 5% longest-correct line, worst first:

  | Subject | Questions with a cue |
  |---|---|
  | Social studies | 37.7% |
  | Science | 17.9% |
  | ELA | 16.0% |
  | Math | 0.3% |

  Several ELA skills are at 100%: every multiple-choice item in
  `ela-4-compare-texts` has its correct option longest. Phases 3–4 of the
  plan fix these.
- **Code review (gate): 15 findings, all fixed:**
  - **The restated-explanation check was unreliable in both directions.**
    It looked for "is correct" within 60 characters instead of comparing
    with the answer. It missed 91 restatements of long options and would
    have failed explanations that do give a reason ("…, so Sunlight is
    correct.").
  - **`--accept-cues` silently accepted new cues** along with the fixes.
    It now only shrinks.
  - **Baseline entries were keyed on prompt text,** which a typo fix would
    have broken. Stale entries are now errors, as in the skips check.
  - **A false absolute-word flag** was raised when the correct option used
    one too. There's now an `allowedCues` exception path, a per-skill
    report, and a message that doesn't call feedback quality an answer
    leak.
  - **Baseline writes:** they refuse while other errors exist, and one
    helper serves both baselines.
  - **Docs and tests:** the checkpoint docs now include the cue baseline,
    and boundary tests are added.
- **Verified:**
  - **The new semantics, end to end on real files, then restored:**
    - a prompt typo fix on a baselined item stays clean;
    - fixing its cue fails as stale, and a shrink clears it;
    - two new cues on a new item survive a shrink and still fail;
    - `allowedCues` clears them.
  - 432 API unit tests; typecheck and lint;
  - `db:verify` clean;
  - full e2e: 236 passed and 1 skipped; the one failure is the known
    mobile session-start race. No sleep happened during the run. The
    review fixes changed only content tooling.

## 2026-10-29 — Question bank, Phase 0.5: item specs for grade 3 math

- **All 25 grade-3 math standards have an item spec (v1.37.11)**, in
  `content/specs/math/3/`: one file per domain, plus an overview. Each
  spec gives:
  - the official text, verbatim from `content/standards/ccss-math.json`;
  - what the bank has today, measured;
  - skills to keep or create;
  - scope, with official limits quoted, e.g. "denominators 2, 3, 4, 6, and
    8";
  - item families with Depth of Knowledge levels;
  - the misconceptions each wrong option should come from;
  - visual needs;
  - one complete example.

  All 15 multiple-choice examples pass `db:verify`'s answer-cue checks.
- **Status: draft, not yet reviewed by a teacher.** Plan Phase 0.6 pilots
  that review. `content/specs/README.md` defines the template and the
  rules.
- **What the specs found:**
  - **"Covered" standards are shallow.** `math-3-area` has 403 questions,
    but 400 are one template ("A rectangle is N units long and N units
    wide. What is its area?"). `math-3-perimeter` is the same, and so are
    `math-3-round-numbers` (288 questions, 1 template),
    `math-3-fractions-compare` (150 of 152) and
    `math-3-multiply-multiples-10` (72 of 73, none of them × 10).
    `math-3-tell-time-minute` has 722 questions, 720 of them one clock
    description, and only 1 about time intervals, which are half of
    3.MD.A.1.
  - **3.MD.C.6 is tagged on `math-3-area`**, but none of its questions
    counts squares.
  - **Some items go beyond grade 3**, so Phase 1 prunes as well as adds:
    - 107 of 152 `math-3-fractions-compare` and 15 of 35
      `math-3-fractions-unit` items use denominators outside the
      standard's "2, 3, 4, 6, and 8";
    - 14 `math-3-multiply-facts` items have products over 100, and 10
      `math-3-divide-facts` items divide numbers over 100.
  - **A wording bug:** 78 area and perimeter prompts say "1 units".
  - **18 new skills** take grade 3 from 9 skills to 27.
  - **Visual support is a prerequisite for 5 standards:**
    - number lines (3.NF.A.2);
    - scaled graphs (3.MD.B.3);
    - rulers and line plots (3.MD.B.4);
    - grids (3.MD.C.6);
    - partitioned shapes (3.G.A.2).

    The bank has 0 images. Generated SVG with a read-aloud description is
    proposed as an early Phase 1 item.
  - **Build order:** text-ready standards first, including all of 3.OA
    (multiplication and division, the grade's first priority).
- **Standards data fix:** two CCSS texts had lost the space before "?"
  ("8 ×? = 48" in 3.OA.A.4 and 1.OA.D.8), because the parser collapsed
  spaces before every "?". Now fixed: re-fetched, and only those two texts
  changed.
- **Code review:** 15 findings, each checked against the data before
  fixing. The main ones:
  - the off-limit items above were missing;
  - 3.NF.A.2 wrongly excluded fractions greater than 1. The grade 3
    introduction says students "use fractions to represent numbers equal
    to, less than, and greater than one";
  - a false claim that the distributive property doesn't hold for ÷ or −;
  - wrong options that weren't tied to a misconception;
  - DOK levels on the unknown-factor families;
  - limits that were our own choices but weren't marked "(our choice)".
- **Verified:**
  - every standard's text comes straight from the data file;
  - every count in the specs was measured from the seed bank;
  - the example arithmetic was checked by hand, and three examples were
    corrected before commit;
  - the cue check on the 15 multiple-choice examples flags none;
  - the full e2e suite: 236 passed and 1 skipped. The one failure is the
    known mobile session-start race ("Frame load interrupted" on the
    reload). No sleep happened during the run.

## 2026-10-30 — Question bank, Phase 1.1: runtime item families, first skill

- **Questions generated at request time (v1.38.0).** A runtime item family
  (`apps/api/src/families/`) makes a fresh question from a seed whenever a
  session needs one, instead of a fixed set of stored rows:
  - **Ids:** a question's id carries its family, version and seed
    (`f_<family>_v<version>_<seed>`). The server regenerates the question
    from the id to serve, resume and grade it. Nothing new is stored, and
    the answer key never leaves the server.
  - **Small integration:** `QuestionRepository.findById` and
    `findCandidates` are the only entry points, so session flow, the
    adaptive engine and choice-id masking are unchanged.
  - **No repeats:** a session never gets a prompt it has already had.
- **First skill: `math-3-unknown-factor`** (migration V14), covering
  3.OA.A.4 and 3.OA.B.6. Both standards had no skill before; grade 3
  coverage goes from 10 to 12 of 25 standards. Six families, built to the
  item spec:
  - the unknown product or quotient (fill-in, easy);
  - the missing factor (fill-in, medium);
  - the unknown in a division equation, including "5 = ? ÷ 3" (fill-in,
    hard);
  - which multiplication fact solves a division (multiple choice, easy);
  - a situation → its equation with n for the unknown (multiple choice,
    DOK 2);
  - which reasoning finds the missing number (multiple choice, DOK 3).

  Every wrong option comes from a misconception the spec lists, and every
  question has a hint. The session page doesn't show question hints yet;
  that's the next plan item.
- **Property tests** (`families.test.ts`) run 3,000 seeds per family:
  - an independent solver re-derives each answer from the prompt alone,
    and judges every choice;
  - the same shape, answer-cue and explanation checks as stored questions;
  - every number in the prompt and choices within 100;
  - reading level within `db:verify`'s limit;
  - hints never give the answer;
  - each family version's output is pinned, so a change that would
    regrade questions already served fails until the version is bumped.
- **Fallback selection:** with the adaptive engine down, ties between
  equally close candidates are now broken at random. Keeping the first one
  served a single family per difficulty tier.
- **Recommendations and coverage:** recommendations treat a skill with
  families as having questions. `content:coverage` counts each family under
  its own standards.
- **Spec changes:**
  - **3.OA.A.4:** adds the misconception "swaps the total and the group
    size" (6 ÷ 24 = n), used by the situation family.
  - **3.OA.B.6:** drops the wrong option "8 × 32 = 256". Its product is far
    beyond 100, so it's wrong by its size alone, and it's replaced by a
    second neighbouring fact.
- **Code review:** 10 findings.
  - **Fixed:**
    - no test pinned the generated output;
    - coverage counted families per skill instead of per standard;
    - the fallback's tie-breaking;
    - an out-of-range distractor;
    - two small cleanups.
  - **Accepted:**
    - **During a deploy**, the old API lists the new skill before its
      questions exist. Starting it gives the "no questions" error that
      skills without questions already give, and the skill is locked
      behind `math-3-multiply-facts` for most students.
    - **A version bump** mid-session can repeat a prompt once.
- **Verified:**
  - API unit tests: 500 passed (432 before Phase 0.3a);
  - security review: no findings. The seed in the id is safe because every
    answer can already be worked out from the screen; CLAUDE.md records
    that limit for future families;
  - a new e2e spec (`14-item-families.spec.ts`) answers real generated
    questions in the browser, working each answer out from the prompt, and
    expects every one graded correct; it also checks that a reload
    re-serves the same question;
  - screenshots of a fill-in and a multiple-choice family question;
  - the full e2e suite: 240 passed and 1 skipped, including the new spec on
    both projects. The one failure is the known mobile session-start race,
    on a skill with no families; it landed on Home, as CLAUDE.md
    documents. No sleep happened during the run.

## 2026-10-30 — Question bank, Phase 1.3: each question's own hint

- **The Hint button shows the question's own hint (v1.39.0)**, e.g.
  "Count by 9s until you reach 36.". Before, it always showed the same
  general tip. Every generated question has its own hint. No stored
  question does yet, so they still get the general tip.
- **Accessibility review:**
  - **Fixed:**
    - **The hint opened off-screen on phones.** It showed in the
      assistant bubble above the question, 303px above the visible area
      after tapping Hint below a long question. It now opens right above
      the Hint and Submit buttons.
    - **The Hint label's color class (`text-hint-DEFAULT`) compiled to no
      CSS**, so the label and the open button were navy instead of the
      intended teal. Now `text-hint`, at 5.25:1 contrast.
  - **New for screen readers:** the button gets `aria-expanded` and
    `aria-controls`. The hint sits in an always-present polite live
    region, so it's announced when it opens, and the 💡 is hidden from
    screen readers.
  - **Read aloud** adds "Hint: …" while the hint is open. Opening or
    closing the hint stops speech that would no longer match the screen.
  - **Measured in all six themes:**
    - hint text 15.3:1 and label 5.25:1;
    - the keyboard focus ring is visible;
    - Enter and Space toggle the hint, and focus stays on the button;
    - the button is 90×48;
    - no horizontal scroll at 320px;
    - axe finds nothing with the hint open.

    Not yet tried with a real screen reader.
- **Hint use is recorded.** Each answer records `hintUsed` (opened at any
  point for that question). It isn't used in scoring yet: whether a hinted
  correct answer should count toward mastery is an owner decision. Without
  the flag, that history couldn't be recovered later.
- **`db:verify` fails a stored hint that states the answer**
  (`hintGivesAnswer`), because hints are shown before answering. The family
  tests now apply the same rule.
- **Code review:** 6 findings.
  - **Fixed:**
    - hint use wasn't recorded;
    - stored hints weren't checked for answer leaks;
    - stale speech after a hint toggle;
    - the version and changelog;
    - a misleading comment.
  - **Declined:** a null check the type needs for narrowing.
- **Verified:**
  - API unit tests: 506 passed;
  - `db:verify` clean;
  - in the real app, an answer with the hint opened and closed was stored
    with `hintUsed: true`, and one without with `false`;
  - new e2e tests:
    - the hint's own text, `aria-expanded`, the live region and
      `hintUsed`;
    - the general tip;
    - Read aloud with the hint;
    - an axe scan with the hint open on a real session;
  - security review: no findings. It was done inline after the review
    subagent hit a rate limit. `hintUsed` is a zod boolean that doesn't
    affect grading. The hint renders as React text from server content, and
    was already in the question payload before this change;
  - the full e2e suite: 246 passed and 1 skipped. Two failures were one
    `10-question-types` test whose exact submitted body now includes
    `hintUsed: false`. With the expectation updated, that spec passes 12
    of 12. The third failure is the known mobile session-start race; it
    landed on Home, as documented. No sleep happened during the run.

## 2026-10-30 — Phones, iPads and laptops: layout and touch fixes (v1.39.1)

- **What was checked:** 13 screens on four devices:
  - an iPhone 14 and an iPad, both upright and sideways, in WebKit
    (Safari's engine);
  - a 1366×768 laptop.

  Nothing scrolled sideways, and the practice flow already met the 44px
  tap-target size.
- **An upright iPad (768–1023px) now gets the phone's top and bottom
  bars.** The laptop sidebar used to take about 30% of its width. A
  sideways iPad and laptops keep the sidebar; the breakpoint moved from
  `md` to `lg`.
- **44px tap areas for controls that were 16–36px:**
  - on login: "Remember me", "Forgot password?" and show/hide password;
  - "Sign in with email instead";
  - "View all →" on Home and "View Profile →" in the sidebar;
  - the phone header's profile button;
  - the teacher's grade buttons.

  The text looks the same. The password field now leaves room for the
  bigger toggle.
- **Ordering questions say "Pick", not "Click"**, which reads right on
  touch screens too.
- **Found by the new iPad tests:**
  - **Pages couldn't scroll far enough.** Below 1024px, their last
    controls couldn't be scrolled out from under the bottom bar, because
    `md:p-10` cut the bottom room reserved for it. On an upright iPad, the
    classroom page's "Turn on picture sign-in" couldn't be reached at all.
    That's fixed.
  - **Scroll padding:** scrolling to an element now stops clear of both
    bars, on pages that have them.
  - **Keyboard focus** that lands under a bar is nudged clear
    (`KeepFocusClear`, WCAG 2.4.11), since Safari doesn't do this itself.
    It only reacts to keyboard focus: a first version also scrolled
    mid-tap and swallowed taps, which the tests caught too.
- **Tests:**
  - a new `tablet` Playwright project (iPad, WebKit) runs the navigation,
    accessibility, question-type, session-focus and class-login specs
    (44 tests);
  - a navigation test covers an upright and a sideways iPad.
- **Not fixed here:** the login page's "Forgot password?" button does
  nothing, because there's no password reset yet (readiness plan, item
  11).
- **Reviewed with `/code-review`.** All 10 findings were fixed, including:
  - the skip link making the page jump;
  - scroll padding applying on pages without the bars;
  - the password toggle overlapping the text;
  - padding that depended on CSS class order.
- **Verified:**
  - typecheck and lint;
  - 506 API unit tests;
  - `db:verify`;
  - full e2e on laptop, phone and iPad: 298 passed, 2 skipped, 1 failed.
    The failure is the known mobile session-start race (CLAUDE.md, "Known
    issues").

## 2026-10-31 — Question bank, Phase 1: what multiplication means

- **New skill: `math-3-multiplication-meaning` (v1.40.0, migration V15)**,
  for 3.OA.A.1, which had no skill. Grade 3 coverage goes from 12 to 13 of
  25 standards. It's first in the grade 3 list, with no prerequisite, so
  no student is locked out of it. Three runtime families, one for each
  item family in the spec:
  - a situation → its expression: equal groups, rows, or jumps on a
    number line (multiple choice, easy);
  - an expression → the situation it describes (multiple choice, medium);
  - which representations show a product: groups, an array, repeated
    addition, number line jumps (multi-select, hard). 5 choices with 2 or
    3 right, so counting how many to pick doesn't help.

  Every wrong option comes from a misconception the spec lists. The
  swapped product (6 groups of 4 for 4 × 6) is never offered, because it's
  equal in value.
- **Runtime families can be multi-select.** Like every stored multi-select
  prompt, the prompt ends "Select all that apply." itself, because Read
  aloud reads the prompt and choices, not the on-screen label.
- **A multi-select question no longer tells the browser how many choices
  are right.** `minCorrect` was sent with every multi-select question; the
  page never used it, but it was in the network response. Found while
  building the family; it affected the 24 stored multi-select questions
  too.
- **Spec changes (3.OA.A.1):** adds the misconception "reads the group
  size as the total" ("4 bags with 6 apples in all" for 4 × 6), used by
  two families. Arrays are described in words ("4 rows of 6 dots") until
  generated visuals exist. Factors are 2–9; products with 0 and 1 aren't
  asked yet.
- **Code review:** 9 findings.
  - **Fixed:**
    - `minCorrect` reached the browser (above);
    - the e2e read the choices without waiting for them;
    - two e2e branches never checked their answer against the screen;
    - the tests no longer pinned the number of choices (4, or 5 for
      multi-select);
    - the reload e2e covered only the first family skill;
    - a comment said what, not why.
  - **Accepted:**
    - the e2e keeps its own copy of the choice parser, as it already did
      for the equation solver, so it shares nothing with the API;
    - "Select all that apply." stays in the prompt rather than moving into
      Read aloud, which would read it twice for every stored question.
- **Verified:**
  - API unit tests: 537 passed. Each new family runs 3,000 seeds through
    the independent judge, which values every choice from its words, so a
    wrong option equal to the total would fail;
  - security review: no findings. A crafted family id from another skill
    resolves, but grading refuses any id the session didn't serve;
  - in the real app, a multi-select family question was served, answered
    and graded correct on desktop and mobile, with screenshots;
  - the full e2e suite: 302 passed and 2 skipped. The one failure is the
    known mobile session-start race; it landed on Home, as CLAUDE.md
    documents. No sleep happened during the run.

## 2026-10-31 — A failed sign-in check no longer signs anyone out (v1.40.1)

- **The mobile session-start race, root-caused and fixed.**
  - Reloading `/session` on an iPhone or iPad sometimes landed on Home.
  - When a reload starts, Safari cancels the page's pending `/auth/me`
    request ("Load failed"). `getMe()` treated any failed request as
    "signed out", so the guard moved to `/login`. That cancelled the
    reload, and `/login` forwards signed-in users to Home.
  - The `06-session` race test now passes 10 of 10 on the phone. It had
    failed in 3 of 5 runs.
- **A Wi-Fi blip could sign a student out.** The 30-second "still signed
  in?" check made the same mistake, and signing out clears the stored
  token, the only thing that keeps Safari signed in. Now:
  - only a 401 from `/auth/me` means signed out;
  - `getMe()` retries anything else (offline, 5xx, 429) with backoff, 1s
    doubling to 10s, using one shared request per tab;
  - each request gives up after 15s, so a half-open connection can't
    stall it;
  - the 30-second check starts only after sign-in is confirmed;
  - after 4s the loading screen says "Still trying to reach CogniMesh…".
- **Why `getMe()` waits instead of returning null:** every page also asks
  `getMe()` for itself when it first loads. A first version only taught
  `AuthGuard` to retry, and `/code-review` found the result:
  - after the network came back, those pages showed a half-empty
    dashboard;
  - the subjects page unlocked premium subjects for a free student.
- **The login form's email prefill after an automatic sign-out works
  again.** `fetchMe` used to clear the cached user before
  `handleSessionExpired()` read its email, so the 5-minute prefill cookie
  was never written on that path. It was found by the second
  `/code-review`, and a test now covers it.
- **Screen readers** now hear the sign-in status, sign-out included,
  through an always-mounted status region.
- **Tests:** 6 new e2e tests in `01-auth`, run on desktop and phone:
  - arriving on a page while `/auth/me` fails or answers 503 waits, then
    loads the student's real data;
  - a failed or 503 background check doesn't sign out;
  - a 401 background check still signs out, with the email kept;
  - a 401 after a failed check still reaches `/login`.

  On the old code, all 8 failure-handling runs fail.
- **Not changed:** the tests sign in with cookies, so the Bearer-token
  path Safari uses in production isn't exercised by e2e.
- **Verified:**
  - typecheck and lint;
  - an accessibility review: loading text contrast is 7.27:1, and the
    spinner is now hidden from screen readers;
  - full e2e on laptop, phone and iPad, on top of v1.40.0: 315 passed,
    2 skipped, 0 failed. This is the first full run with no known
    failure.

## 2026-10-31 — Question bank, Phase 1: what division means

- **New skill: `math-3-division-meaning` (v1.41.0, migration V16)**, for
  3.OA.A.2, which had no skill. Grade 3 coverage goes from 13 to 14 of 25
  standards. No prerequisite: requiring the new multiplication-meaning
  skill would lock out every student who already knows their division
  facts. Three runtime families, each using both meanings of a quotient
  (how many in each share, and how many shares):
  - a situation → its division expression (multiple choice, easy);
  - an expression → a situation it can describe; the reversed option takes
    the other meaning, so both are among the choices (multiple choice,
    medium);
  - a situation and its quotient → what the quotient tells (multiple
    choice, hard). New in the spec: the first two families can't show the
    spec's "mixes up the two meanings" misconception, because both meanings
    are the same expression.

  Quotients and divisors are 2–9 and never equal, or "36 ÷ 6 = 6. What
  does the 6 tell?" would have two answers.
- **Code review:** 9 findings.
  - **Fixed:**
    - the quotient-meaning hint ("The 4 must be something else") all but
      gave the answer by elimination; it now suggests acting the story out;
    - the prerequisite (above);
    - a hint said "into how many pages" for stickers;
    - two comments that said what, not why.
  - **Accepted:**
    - the quotient-meaning options "in all" and "are left" are weaker than
      the mixed-up meaning. They stand for the spec's "subtracts or
      multiplies instead" misconception, and the spec now says so;
    - each family file keeps its own word lists, so a change to one
      skill's words never changes another skill's pinned questions;
    - the e2e judge is looser than the unit judge, which is the strict one;
    - as with V14 and V15, during a deploy the old API lists the new skill
      before it can serve questions.
- **Verified:**
  - API unit tests: 567 passed. Each family runs 3,000 seeds through an
    independent judge; for the quotient-meaning family, it works out what
    each "How many …" phrase counts from the story itself;
  - security review: no findings;
  - in the real app, every family was served and graded correct, and
    deliberately wrong answers were graded wrong, with mobile screenshots.
    Easy questions only appear after wrong answers, as the adaptive engine
    intends;
  - the full e2e suite: 319 passed and 2 skipped, with no failures. No
    sleep happened during the run.

## 2026-11-02 — Sign out works in Chrome in production (v1.41.1)

- **Sign out on the profile page didn't sign you out in Chrome.** Reported
  by the owner; confirmed in the production logs: `POST /auth/logout` 204,
  then `GET /auth/me` 200 124 ms later, from Chrome 154 on a Mac.
  - **Cause:** in production the site (Firebase Hosting) and the API
    (Cloud Run) are on different sites, so the auth cookies are set
    `SameSite=None; Secure`. Logout cleared them with only a path. A
    browser ignores a cross-site Set-Cookie that isn't `SameSite=None`, so
    the still-valid access cookie survived. `/login` asked `/auth/me`, got
    the user back, and sent them to `/dashboard`.
  - **Why no test caught it:** locally `localhost:3000` and `:3001` are
    the same site, so `SameSite=Lax` cookies work and clearing them did
    too. Safari never stores the cross-site cookie, so it signed out fine.
    A cross-site experiment in Playwright reproduced it in Chromium and
    showed the fixed headers clear the cookie.
  - **Fix:** one list of auth cookies and their options, used to clear
    them with exactly the attributes they were set with.
- **Logout no longer needs a valid access token.** After 15 idle minutes
  the access token has expired, so logout answered 401 and left the
  30-day refresh token unrevoked and its cookie in place. Logout now
  always clears the cookies first, then revokes the refresh token it's
  given, so a failed revoke still signs the browser out. The web app no
  longer sends a Bearer token with it.
- **Two 500s fixed.** Express 5 leaves `req.body` undefined on a request
  with no body. `req.body.refreshToken` therefore threw on every logout
  without a refresh cookie (every Safari sign-out) and on a bodyless
  `/auth/refresh`, which now answers 400 as intended.
- **Tests:** a new `auth.router.test.ts` runs the real router with
  production and development cookie settings. Six of its seven tests fail
  on the old code: matching attributes in both modes, no body, an expired
  token, a failed revoke, and a bodyless refresh.
- **Reviews:**
  - code review: 8 findings, 6 fixed (above), plus a version bump and this
    entry;
  - security review: no findings. It notes paths that predate this change:
    - other open tabs stay signed in until their token expires (up to 15
      minutes);
    - an automatic sign-out after idle time only clears the browser, so
      the refresh cookie and its row survive. Calling logout from
      `handleSessionExpired` would close that; it's a follow-up.
- **Verified:** API unit tests 574 passed. Full e2e: 319 passed, 2
  skipped, no failures, no sleep during the run.

## 2026-11-02 — Teachers can reset a student's password; picture resets and class login limited to the creating teacher (v1.42.0)

- **A forgotten student password no longer means a new account.**
  - Before, the only fix was to create a new login, which lost the
    student's progress.
  - The classroom roster now has "Reset password" for each student the
    teacher created. It asks first, then shows the new login once, under
    the student's name.
  - The old password stops working at once, and every refresh session is
    revoked in the same SQL statement. Devices already signed in drop off
    when their 15-minute access token expires.
  - API: `POST /classrooms/:id/students/:studentId/password`.
- **Security fix: only the teacher who created a login can reset it.**
  - `/code-review` found that any teacher with the student in a class
    could reset the student's pictures and sign in as them, through class
    login.
  - Teacher accounts are self-serve, and any student can join a class with
    its join code. So anyone could register as a teacher, get a child to
    enter a code, and take over the child's account. That predates this
    change, and the new password reset would have added a second route.
  - V17 adds `students.provisioned_by_teacher_id`. Provisioning sets it,
    and existing teacher-created logins are credited to the teacher of
    their first class.
  - Both resets now require it to match. The roster's `canManageLogin`
    hides the buttons otherwise, and says "Only the teacher who made this
    login can reset it".
  - **Class login has the same rule.** A student who joins another
    teacher's class isn't shown on that class's picture sign-in screen,
    and can't sign in through its code. Otherwise that teacher, who
    controls the code, could guess the pictures, and each wrong guess
    would lock the student out of their own class.
  - One SQL rule, `loginCreatedBy` in `auth.repository.ts`, serves the
    roster flag, both resets and class login. The second `/code-review`
    caught the class-login gap.
  - **Behaviour change:** a co-teacher can no longer make pictures for, or
    offer picture sign-in to, a student another teacher created.
- **"Forgot password?" on the login page did nothing.** It now opens help
  for the selected role:
  - students: ask your teacher;
  - teachers: reset by email doesn't exist yet, so contact
    admin.alokasys@gmail.com.
- **Classroom page:**
  - each new password card stays until dismissed, across class switches
    and further resets;
  - once a reset of a just-added student succeeds, the card that still
    showed the old password closes;
  - a student added just before a class switch no longer lands in the
    other class's roster. Their card still shows, because the password is
    shown only once;
  - the credential card's close button is now 44px.
- **Tests:**
  - 5 Postgres integration tests:
    - the cross-teacher case;
    - parent-made, unattributed and deleted logins;
    - class login through another teacher's code;
    - the V17 backfill, run twice, scoped to its own rows;
    - token revocation;
  - service unit tests;
  - 5 e2e tests:
    - a student created by teacher A joins teacher B's class with the
      code, and B gets 403 for both the password and the pictures;
    - cancelling the confirmation sends no request.
- **Verified:**
  - typecheck and lint;
  - 571 API unit tests;
  - 35 Postgres integration tests;
  - V17 applied to the local database, plus a re-run of its backfill;
  - full e2e on laptop, phone and iPad, on top of v1.41.0: 329 passed,
    2 skipped, 0 failed;
  - screenshots of the roster reset and the login help, on phone and
    laptop;
  - two `/code-review` passes. Every finding was fixed, or is listed above
    under "Not changed".
- **Not changed:**
  - a login or token refresh already in progress when the reset lands can
    still get a session;
  - a non-creator who set a student's pictures before this fix keeps
    whatever session they already have;
  - students added in the few minutes between V17 and the new API going
    live are unattributed. The backfill is safe to run again for them;
  - the login rate-limit bucket isn't cleared, so a student who used up
    their attempts may wait up to 15 minutes;
  - teacher password reset still needs email (readiness plan, item 11);
  - **found by `/code-review`, not fixed here:** the API has no CSRF
    protection, and production cookies are `SameSite=None`. That affects
    every cookie-authenticated action. It's next.

## 2026-11-02 — A renamed account keeps its new name (v1.42.1)

- **Reported by the owner: renaming wasn't saved.**
  - The rename did reach the database. But `GET /auth/me` returned only
    the access token's contents, which carry no name, and the login
    response has none either.
  - So the app only ever showed this browser's cached copy, and signing
    out clears that. After signing in again, or on another device or
    browser, the old or default name came back.
  - Reproduced against the API: `PATCH /auth/me` saved "After Name" to the
    database, then `GET /auth/me` returned no `displayName`.
- **Fix:**
  - `GET /auth/me` now returns the saved `displayName`;
  - every sign-in check (`fetchMe`) refreshes the cached copy;
  - the dashboard and profile use the server's name.
- **A failed save no longer pretends to succeed.** The profile page used to
  keep the new name in this browser when the save failed. Now it says
  "Your name wasn't saved" (an alert) and keeps the old name. The name
  fields are capped at the API's 100 characters.
- **Tests:**
  - an API integration test renames, then reads the name back through
    `/me`;
  - an e2e test signs in from a fresh browser with no cookies or local
    storage, and finds the new name on the profile and dashboard;
  - an e2e test makes the save fail and checks the alert, and that the
    name isn't kept.

  Both e2e tests fail against the old web code.
- **Verified,** together with v1.42.0 on top of v1.41.1:
  - typecheck and lint;
  - 578 API unit tests;
  - 36 Postgres integration tests;
  - full e2e on laptop, phone and iPad: 332 passed, 2 skipped, 1 failed.
    The failure was an older profile test, "cancel restores original
    name". It looked for the name with `getByText(...).first()`, which
    now finds the side nav's greeting first, because that greeting finally
    shows the real name, and it's hidden on phones. The test now checks
    the profile heading. The profile spec then passed 40 of 40, on
    desktop and phone.

## 2026-11-10 — CI is green again (v1.42.2)

- **CI on `main` had been red since 2026-11-05**, across four pushes
  (`fd98ac5` to `72ed38d`). Unit tests added by the Qwen coverage agent
  didn't typecheck or lint, and two suites crashed on import:
  - 167 type errors. Most came from `vi.fn()` mocks declared as the real
    `Pool` and repository types, so `.mockResolvedValue` didn't exist on
    them. The rest were unchecked index access (`result[0].name`).
  - 38 lint errors: `any` casts and unused variables.
  - `error-handler.test.ts` and `parent.service.test.ts` imported
    `logger`, which imports `config/env.ts`, which exits when env vars
    are missing. They now mock the logger, as the other suites do.
- **Only tests changed; no API code did.** 814 unit tests pass, up from
  785, because the two crashing suites now run.
- **The answer-masking regression tests are intact.** `b09abdc` had
  dropped them from `question.repository.test.ts`. `72ed38d` brought them
  back, and all 27 original tests are present.
- **Coverage counts the routers again.** `72ed38d` had excluded all six
  `*.router.ts` files from coverage, the auth router among them, which
  inflated the figure. No threshold is enforced, so CI is unaffected.
- **`apps/web/next-env.d.ts` is no longer tracked.** `next dev` and
  `next build` write different paths into it, so running either dirtied
  the tree, and `429a763` committed the dev version. Both pipelines run
  `next build`, which writes the file, before they typecheck. Next.js's
  own project template ignores it.
- **Verified:**
  - every CI step locally: build, typecheck, lint, unit tests, engine
    pytest and `db:verify`;
  - full e2e: 333 passed, 2 skipped, 0 failed (laptop, phone and tablet).

## 2026-11-10 — Checks before and after every change (v1.42.3)

- **Why:** the red CI above went unnoticed for five days. The checks
  existed only in prompts and docs, and an agent that skipped them
  could push anyway.
- **Git hooks** in `.githooks/`, run for whoever commits (a person,
  Claude or Qwen):
  - `pre-commit`:
    - refuses a staged line that contains the local username;
    - requires a `CHANGES.md` entry and a web version bump for any change
      except docs and agent config;
    - runs typecheck, lint and unit tests, plus `db:verify` when question
      content changed.
  - `commit-msg` refuses Conventional Commit prefixes.
  - `pre-push` runs `scripts/ci-local.sh`, the same steps as `ci.yml`.
    It refuses to run while tracked files have uncommitted changes, so it
    tests what's being pushed. Docs and agent config are exempt: another
    agent's session may be editing its own config at the time.
- **`npm run preflight`** (`scripts/dev-preflight.sh`), for the start of
  work. It shows:
  - whether `main` is green on GitHub;
  - whether the hooks are installed;
  - uncommitted work;
  - the latest commits.

  Claude sessions run it automatically: a `SessionStart` hook in
  `.claude/settings.json` puts its output in each session's context.
- **Installing:** `npm install` sets `core.hooksPath` through `prepare`.
- **Tested:**
  - each refusal (username, missing changelog, missing version bump,
    uncommitted changes at push) blocks, in a scratch repo;
  - the CI fix above (v1.42.2) was the first commit made through the
    hooks.
- CLAUDE.md's "Before and after every change" section documents all of
  this.

## 2026-11-10 — Dependency updates merged (v1.42.4)

- **Why:** 14 Dependabot PRs had piled up behind the red CI. They
  include security fixes for `next` (critical and high), `body-parser`
  (high, a DoS through compressed request bodies) and `zod` (high).
- **Merged:**
  - **#78, the minor-and-patch group of 28 updates.** It brings:
    - `next` 16.4.5, `zod` 4.6.7 and `nodemailer` 10.3.1, so #67, #68 and
      #69 merged with nothing more to add (#69 had failed CI at 10.1.4);
    - express 5.3.0, mongodb 7.8.0, react 19.3.1, Playwright 1.65 and
      typescript-eslint 8.72.
  - **Lockfile-only bumps:** `qs` 6.17.1 (#73, already in #78),
    `body-parser` 2.4.0 (#71), `fast-uri` 3.1.9 (#70) and `ip-address`
    10.7.6 (#66). They conflicted with #78's lockfile, so `npm update`
    applied them instead of a hand merge.
  - **`pino` 10.4.0 (#45).**
  - **ESLint 10 for `apps/web` and `packages/config` (#44).** `apps/api`
    still lints with ESLint 9: it has no ESLint of its own and picks up
    the root copy, which `eslint-plugin-import` and
    `eslint-config-prettier` pull in because they don't support 10 yet.
  - **The adaptive engine's production image moves to Python 3.12
    (#72).** CI and the deploy pipeline now set up 3.12 to match.
    `Dockerfile.dev`, used by `docker compose` locally, stays on 3.14.
  - **`google-github-actions/auth` and `setup-gcloud` v3 (#58, #59)** in
    the deploy pipeline. v3 still has the two inputs it uses,
    `credentials_json` and `project_id`. The next deploy is their first
    real run.
- **Not merged: TypeScript 7 (#30), closed.**
  - The `typescript@7` package exports only a version stub, with no
    compiler API.
  - typescript-eslint 8.72 supports `typescript <6.1.0`.
  - So lint and Next's type-check can't run on it. Revisit once
    typescript-eslint supports 7.
- **Playwright 1.65 needs new browser builds.** Run
  `npx playwright install chromium webkit` from `apps/web` once.
  Otherwise every e2e test fails at launch with "Executable doesn't
  exist".
- **Production** needs a deploy to pick these up: `body-parser` and
  `zod` for the API, `next` for the web build.
- **Tested:**
  - `scripts/ci-local.sh` passed: build, typecheck, lint, 814 unit tests,
    pytest and `db:verify`.
  - The engine's 74 tests pass on Python 3.12, in a `python:3.12-slim`
    container. The production image builds and answers `/health`.
  - Full e2e: 333 passed, 2 skipped, 0 failed (laptop, phone and tablet).

## 2026-11-10 — Production dashboard (v1.42.5)

- **Why:** checking production meant running several `gcloud` commands
  and opening several consoles. Now one page shows it all.
- **A Cloud Monitoring dashboard, "MindMesh production".** It's free,
  and nothing on it bills while idle. It shows:
  - `/health`, overall and per region;
  - API and engine requests by status class, and API latency;
  - Cloud Run instances, memory, CPU and cold starts;
  - the database VM's CPU and time since boot;
  - the down alert's incidents;
  - error logs;
  - sessions started and completed.
- **Usage:** two log-based metrics, `mindmesh_sessions_started` and
  `mindmesh_sessions_completed`, count the API's existing session log
  lines. They count only from today on.
- **Source:** `infra/monitoring/dashboard.json`. CLAUDE.md has the
  update command.
- **Tested:**
  - every chart's query, run against the Monitoring API over the last 7
    days, is valid;
  - the empty ones are the new session counters, plus 5xx and error
    logs, which had none in that week.
- **No app code changed.** The full e2e run above passed on the same
  app code.

## 2026-11-10 — CI catches build and deploy problems; deploys check before switching traffic (v1.42.6)

- **Why:** some problems only showed up mid-deploy or in production, never
  in CI:
  - a Dockerfile that doesn't build;
  - a container that won't start;
  - a static export that fails;
  - a broken user flow.

  CI only ran the unit-level checks, and the deploy sent traffic to a
  new API revision without checking it. The goal is feature work that
  doesn't trip over the build.
- **CI (`ci.yml`) now has three jobs:**
  - **`checks`**, as before. It now builds the web static export exactly
    as deployed (`STATIC_EXPORT=1`).
  - **`images`** builds both production images. It boots the API image
    with `NODE_ENV=production` against throwaway Postgres, MongoDB and
    Redis, and boots the engine image, then requires each one's `/health`
    to answer 200.
  - **`e2e`** runs the desktop Playwright project against the stack
    `./start-local.sh` brings up, on pushes to `main`.
    - It skips pushes that change only docs or agent config.
    - On failure, the report and server logs are uploaded.
  - Every job has a timeout.
- **Deploy (`deploy-prod.yml`):**
  - refuses any ref but `main`, and any commit CI hasn't passed;
  - no longer repeats CI's tests;
  - deploys the API with no traffic, under the tag `candidate`, and
    switches traffic only after that revision's own `/health` reports
    every database `ok`;
  - checks the live API and web at the end;
  - has a 45-minute timeout.
- **`Dockerfile.dev` moves from Python 3.14 to 3.12**, matching
  production. A fresh 3.14 build fails, since numpy 2.2.1 has no 3.14
  wheels, and CI's `e2e` job builds it fresh.
- **`scripts/ci-local.sh`** (pre-push) builds the static export too,
  mirroring the `checks` job.
- **`apps/web/AGENTS.md`:** `next dev` rewrites this file's heading on
  every run. Committed so the tree stays clean.
- CLAUDE.md documents the jobs, the deploy order and how to roll back.
- **Tested:**
  - `ci-local.sh` passed with the new static export step;
  - the static export builds;
  - both engine images build on 3.12;
  - the new CI jobs ran green on a temporary branch before reaching
    `main`.

## 2026-11-12 — Parents sign students up; teacher accounts off in production (v1.43.0)

- **Why:** the owner asked to hide teacher sign-in and sign-up and to add a
  student sign-up. Direct student sign-up was blocked on 2026-10-24 as a
  COPPA gap: a child could make an account with nobody's consent. The owner
  chose to have a parent or guardian sign the child up instead.
- **`/register/student` is now a sign-up page for parents and guardians.**
  - **About the child:** first name or nickname, and a grade from K to 8.
  - **About the parent:** name, email and password. The child signs in with
    that email and password.
  - **Consent:** a required checkbox, unticked to start, saying the person
    is the child's parent or legal guardian and agrees to the Privacy Policy
    and Terms.
  - **After sign-up:** the child lands on their dashboard. If the email is
    already used, the page offers "Sign in instead".
- **`POST /auth/register/child`:**
  - It's rate-limited like the other sign-ups, and needs `consent: true`.
  - One transaction creates the student user and student, a parent record
    with the consent date and IP, and a `consent_given` entry (with the
    browser) in `coppa_consent_log`. A student account never exists without
    its consent record.
  - `POST /auth/register/student` still answers 403.
- **Migration V18:**
  - `parents.user_id` can be null, so a consenting parent can be recorded
    without a login of their own. A parent dashboard can attach one later.
  - Adds `parents.display_name`.
  - Both only add or relax, so the running API is unaffected.
- **Teacher accounts are off in production.** `deploy-prod.yml` sets one
  switch, `TEACHER_LOGIN_ENABLED: 'false'`, which feeds two flags:
  - `ENABLE_TEACHER_LOGIN` on the API, which refuses teacher sign-up,
    sign-in, Google sign-in and refresh;
  - `NEXT_PUBLIC_ENABLE_TEACHER_LOGIN` on the web build, which hides the
    role toggle and teacher links. `/register` redirects to
    `/register/student`.

  Admin sign-in is unaffected. Local runs and CI keep teachers on, because
  the e2e helpers create students through a teacher.
- **Login page:**
  - "Sign up a student" replaces "Student? Ask your teacher".
  - The forgot-password help covers both teacher-made and parent-made
    logins.
  - The tagline no longer says students can't sign up.
- **Privacy Policy:** now says what a parent's sign-up collects.
- **Verified:**
  - **Unit tests:** 12 new. Consent is required, including rejecting the
    string "true".
  - **e2e:** `15-student-signup.spec.ts` (5 tests, desktop and phone) signs
    up, checks `/auth/me` and signs in from a second browser. It also checks
    the consent box, the duplicate email and the API refusal.
  - **Database:** every e2e family account has its parent row and consent
    log entry.
  - **Production build:** a static export built with teachers off shows no
    teacher UI, and `/register` redirects.
- **Not done, for the owner:**
  - **Consent:** a checkbox is not "verifiable parental consent" under the
    FTC's COPPA rule. The usual low-cost method ("email plus": a
    confirmation email to the parent) needs production email, which isn't
    set up. A lawyer should confirm the approach.
  - **One login per child:** each child needs a different email. Siblings
    sharing one parent login would need a parent dashboard with child
    profiles.

## 2026-11-12 — Multiplication and division word problems (grade 3) and roomier questions on phones (v1.44.0)

- **New skill `math-3-multiply-divide-word-problems`** (V19, position 12, no
  prerequisite) for CCSS 3.OA.A.3, which had no skill. Grade 3 math
  standards coverage goes from 14 to 15 of 25.
  - It's built from the item spec in `content/specs/math/3/OA.md`, as
    four runtime families (`apps/api/src/families/math-3-word-problems.ts`).
    Every question is generated per session and graded on the server.
  - **Situations:** the three in CCSS Table 2. Equal groups ("7 bags with
    3 apples in each"), arrays ("24 cars parked in rows of 8") and
    measurement ("56 feet of rope cut into 8 equal pieces").
  - **Families:**
    - **Fill-in answers:** one family each for an unknown product (easy),
      an unknown group size (medium) and an unknown number of groups
      (medium).
    - **Matching equation (hard, multiple choice):** "Which equation fits
      this story? The ? stands for the answer." The right choice is
      `24 ÷ 3 = ?` or `3 × ? = 24`.
      - Its wrong choices come from the spec's misconceptions: "each"
        means multiply, dividing in the wrong order, and adding or
        subtracting instead.
      - Product equations are left to `math-3-multiplication-meaning`.
  - Every story has its own hint, and an explanation that checks itself
    ("Check: 3 × 8 = 24").
  - **Verified:**
    - an independent solver and choice judge over 3,000 seeds per family;
    - the grade-3 reading-level, cue, hint and within-100 checks;
    - pinned outputs;
    - the e2e test serves, answers and grades real sessions on desktop and
      phone, and a reload re-serves the same question.
  - Production needs a deploy (V19 runs in the pipeline). There's no
    reseed: families store nothing.
- **Questions get the full card width on phones.** The "Read aloud" button
  sat beside the prompt and squeezed a short word problem into a 7-line
  column. Below 640px it now sits under the prompt, which makes that
  example 4 lines. The DOM order is unchanged (prompt, then button), so
  focus and screen-reader order are the same.

## 2026-11-13 — Multiplying and dividing with properties (grade 3) (v1.45.0)

- **New skill `math-3-properties-multiplication`** (V20, position 13, no
  prerequisite) for CCSS 3.OA.B.5, which had no skill. Grade 3 math
  standards coverage goes from 15 to 16 of 25.
  - It's built from the item spec in `content/specs/math/3/OA.md`, as
    four runtime families (`apps/api/src/families/math-3-properties.ts`).
    Every question is generated per session and graded on the server.
  - The properties are used as strategies, never named, as the standard's
    footnote allows.
  - **Families:**
    - **Missing number (easy, fill-in):** `6 × 4 = 4 × ?`,
      `3 × 5 × 2 = 3 × ?`, `8 × 7 = (8 × 5) + (8 × ?)` and
      `48 ÷ 4 = (40 ÷ 4) + (? ÷ 4)`.
    - **Same product (easy, multiple choice):** "Which has the same
      product as 3 × 5 × 2?" The right choice groups two factors first
      (`3 × 10`, `15 × 2`, `6 × 5`). The wrong ones add two of them, or
      add the third after multiplying.
    - **Break apart (medium, multiple choice):** "Which is equal to
      8 × 7?" The factor splits as the standard's example does: 5 and the
      rest from 6 up, otherwise 2 and the rest. A third of the items break
      a dividend instead (`48 ÷ 4 = (40 ÷ 4) + (8 ÷ 4)`). The wrong choices
      come from the spec's misconceptions:
      - leaving one part unmultiplied or undivided;
      - multiplying the parts instead of adding them;
      - adding instead of multiplying;
      - dividing in the other order (`4 ÷ 48`).
    - **Who is right (hard, multiple choice, DOK 3):** two students each
      say what a product or quotient is the same as. Each claim is a
      correct strategy or one of those misconceptions, and the student
      decides who is right, both or neither. The explanation says why
      each claim works or fails.
  - **Verified:**
    - an independent expression evaluator, solver and choice judge over
      3,000 seeds per family;
    - the grade-3 reading-level, cue, hint and within-100 checks;
    - pinned outputs;
    - the e2e test serves, answers and grades real sessions on desktop and
      phone, and a reload re-serves the same question.
  - Production needs a deploy (V20 runs in the pipeline). There's no
    reseed: families store nothing.

## 2026-11-13 — Engine test tools updated; pytest security alert closed (v1.45.1)

- **pytest 8.4.2 → 9.2.0 and pytest-asyncio 1.2.0 → 1.5.0** in
  `services/adaptive-engine/requirements.txt`. This closes Dependabot
  alert 89 (moderate, "pytest has vulnerable tmpdir handling", fixed in
  9.0.3).
  - pytest had been held on 8.x because pytest-asyncio 1.2.0 required
    `pytest<9`. Release 1.5.0 requires only `pytest>=8.4`, so the comment
    explaining the hold is gone too.
  - `setup.cfg` now sets `asyncio_default_fixture_loop_scope = function`.
    That's the scope the tests already ran with, and setting it silences
    pytest-asyncio's warning that the default will change.
  - **Verified:** the engine's 74 tests pass on Python 3.11 locally, and
    `pip check` finds no conflicts. CI runs them on 3.12, as production
    does.
- **Left open:** Dependabot alert 147, `minimatch` < 11.0.1 (moderate,
  dev-only). It comes in through eslint and typescript-eslint, which
  require minimatch 3 and 10. Forcing 11 could break linting, and the
  risk is a slow glob pattern in local tooling.

## 2026-11-13 — Two-step word problems (grade 3) (v1.46.0)

- **New skill `math-3-two-step-word-problems`** (V21, position 14, no
  prerequisite) for CCSS 3.OA.D.8, which had no skill. Grade 3 math
  standards coverage goes from 16 to 17 of 25.
  - It's built from the item spec in `content/specs/math/3/OA.md`, as
    three runtime families (`apps/api/src/families/math-3-two-step.ts`).
    Every question is generated per session and graded on the server.
  - **Stories:** seven step pairs across all four operations:
    - × then −, × then +, and money minus a product ("has $50, buys 5
      notebooks at $8 each");
    - + then ÷, − then ÷, + then × and ÷ then +.

    Two need parentheses, and two rely on multiplying or dividing first.
    Every number stays within 100. Three-digit sums are left for later.
  - **Families:**
    - **Solve (medium, fill-in):** the explanation gives each step, then
      the whole problem as one equation with a letter.
    - **Equation (medium, multiple choice):** "Which equation finds s, the
      number of stickers Sam has left?" The wrong choices come from the
      spec's misconceptions:
      - only the first step;
      - the wrong operation;
      - using every number regardless of meaning;
      - leaving out the parentheses.
    - **Reasonable (hard, multiple choice, DOK 3):** someone's answer to
      an adding-and-subtracting story; the student rounds each number to
      the nearest ten and picks "Yes/No. It should be about N."
      - Half the answers are right. The rest come from doing only the
        first step, or the second step the wrong way.
      - A right answer is within 10 of the estimate, a wrong one at least
        20 away, and every estimate is at least 30.
  - **Found by the independent judge before pinning:** a money story
    starting with exactly twice the cost (e.g. $40 and 4 toy cars at $5)
    made the "first step only" equation right too. That case is excluded.
  - **Verified:**
    - an independent story interpreter, equation solver and rounding judge
      over 3,000 seeds per family;
    - the grade-3 reading-level, cue, hint and within-100 checks;
    - pinned outputs;
    - the e2e helpers agree with the answer key on 21,000 generated
      questions;
    - the e2e test serves, answers and grades real sessions on desktop and
      phone, and a reload re-serves the same question.
  - Production needs a deploy (V21 runs in the pipeline). There's no
    reseed: families store nothing.

## 2026-11-13 — Arithmetic patterns (grade 3) (v1.47.0)

- **New skill `math-3-arithmetic-patterns`** (V22, position 15, no
  prerequisite) for CCSS 3.OA.D.9, which had no skill. Grade 3 math
  standards coverage goes from 17 to 18 of 25. That completes every
  grade-3 Operations & Algebraic Thinking standard.
  - It's built from the item spec in `content/specs/math/3/OA.md`, as
    three runtime families (`apps/api/src/families/math-3-patterns.ts`).
    Every question is generated per session and graded on the server.
  - **Families:**
    - **Continue (easy, fill-in):** "Find the missing number in the
      pattern: 3, 7, ?, 15, 19." The patterns go up or down by 2–10, and
      half the rising ones are a multiplication-table row.
    - **Table pattern (medium, multiple choice):** a few numbers from one
      row, then "Which is true about every number from 4 × 1 to 4 × 10?"
      - The right statements: even rows are all even; odd rows go odd,
        even, odd, even; the 5s end in 0 or 5; the 9s' digits add to 9.
      - The wrong ones hold only for the numbers shown ("Every one ends
        in 4").
    - **Who is right (hard, DOK 3):** two claims about even and odd sums
      and products, "k times any number", or the last digits of the 5s
      and 10s. The explanation reasons with pairs for a true claim and
      gives a counterexample for a false one.
  - **Test harness:** `independentAnswer` may return null for a choice
    between claims, which has no number to find, and the number checks
    are skipped for it. Statements and claims are judged by checking
    every case (the whole row, or every number from 1 to 20), not from
    the generator's tables.
  - **Verified:**
    - the independent judges over 3,000 seeds per family;
    - the grade-3 reading-level, cue, hint and within-100 checks. One
      claim pair read at grade 6.1, so "the product of an even number and
      any number" became "an even number times any number";
    - pinned outputs;
    - the e2e helpers agree with the answer key on 9,000 generated
      questions;
    - the e2e test serves, answers and grades real sessions on desktop and
      phone.
  - Production needs a deploy (V22 runs in the pipeline). There's no
    reseed: families store nothing.
- **CI was red on v1.46.0.** The two-step equation family's answer-key
  test timed out at 10 seconds on the CI runner (14.7 seconds), although it
  passed locally. Its judge brute-forced every choice over 0–1000, about
  12 million evaluations.
  - Choices like "… = s" are now judged by evaluating the left side
    directly.
  - The test evaluator tokenizes each expression once instead of on every
    trial value.
  - Every family test now runs in under a second locally.

## 2026-11-13 — Mastery never rises on a wrong answer; equations wrap after a sign (v1.47.1)

- **A wrong answer showed "+39 mastery".**
  - **Why:** the API took the adaptive engine's new MeshScore and
    subtracted the stored one. A skill starts at 0 here, but the engine's
    scale puts a new student (theta 0) at 50. So a first wrong answer, which
    lowered theta a little, still came back about 39 points above the
    stored 0. The pill said "+39 mastery" under "Not quite!", and the
    header jumped too.
  - **Fix:** mastery now only moves the way the answer went. A wrong answer
    can't raise the stored MeshScore, and a correct one can't lower it.
  - **Unchanged:** theta still takes the engine's estimate, so question
    selection is as before.
  - **Verified:** two unit tests, one for a first miss on a new skill and
    one for a correct answer the engine scored lower.
  - **Open (owner decision):** whether a new skill should start at the
    engine's 50 instead of 0.
- **Equations in explanations broke before a sign** ("81" at the end of
  one line, "÷ 9 = 9" on the next).
  - **Fix:** the feedback dialogs now put a non-breaking space before each
    operator and "=" that has spaces around it. A line can break after a
    sign but never before one, the usual rule in math typesetting.
  - **Unaffected:** negative numbers (−3), and the screen-reader status
    text, which stays as written.
  - **Verified:** an e2e assertion in `12-session-focus.spec.ts`.

## 2026-11-13 — Adding and subtracting within 1000 (grade 3) (v1.48.0)

- **Two new skills, `math-3-add-within-1000` and
  `math-3-subtract-within-1000`** (V23, positions 16 and 17, no
  prerequisite), for CCSS 3.NBT.A.2, which had no skill. Grade 3 math
  standards coverage goes from 18 to 19 of 25.
  - They're built from the item spec in `content/specs/math/3/NBT.md`, as
    three runtime families each
    (`apps/api/src/families/math-3-add-subtract-1000.ts`).
  - **Compute (easy, fill-in):** each kind of regrouping is equally likely:
    none, ones, tens, both, and, for subtraction, across a zero
    (`405 − 246`). The explanation works the column method in words
    ("515 is 4 hundreds, 10 tens and 15 ones").
  - **Named mistakes (medium, multiple choice):**
    - **Subtraction:** smaller-from-larger digits, forgetting to reduce
      the place a ten or hundred was regrouped from, and adding instead.
    - **Addition:** forgetting the regrouped ten, hundred, or both.
  - **Check (hard, DOK 2):** "Ava works out 515 − 357 = 242. Check by
    adding: is Ava right?" The answer shown is right half the time,
    otherwise one of the named mistakes. The choices pair Yes or No with
    the right inverse (undoing it on Ava's answer) or the wrong one (on
    the two given numbers).
  - **Test harness:** the within-100 check is now per skill; these two
    skills allow 1000.
  - **Verified:**
    - the independent solver and judges over 3,000 seeds per family;
    - the reading-level, cue, hint and number-limit checks;
    - pinned outputs;
    - the e2e helpers agree with the answer key on 18,000 generated
      questions;
    - the e2e test serves, answers and grades real sessions on desktop and
      phone.
  - Production needs a deploy (V23 runs in the pipeline). There's no
    reseed: families store nothing.

## 2026-11-13 — Mass and liquid volume (grade 3) (v1.49.0)

- **New skill `math-3-mass-liquid-volume`** (V24, position 18, no
  prerequisite) for CCSS 3.MD.A.2, which had no skill. Grade 3 math
  standards coverage goes from 19 to 20 of 25.
  - It's built from the item spec in `content/specs/math/3/MD.md`, as two
    runtime families (`apps/api/src/families/math-3-mass-volume.ts`).
  - **Estimate (easy, multiple choice):** 37 everyday objects and 11
    containers, asked both ways: "About how much mass does an apple have?"
    and "Which has a mass of about 200 grams?"
    - The wrong choices are the spec's misconceptions: grams and kilograms
      swapped (200 kilograms), grams for a liquid, or amounts at least 10
      times off.
    - Explanations compare with a paper clip (about 1 gram) and 1-liter
      bottles of water (about 1 kilogram each).
  - **One-step (medium, fill-in):** adding, taking away, equal amounts and
    sharing equally, with masses or volumes in the same units.
  - **Not built yet:** the spec's third family, reading a scale or beaker,
    waits for visuals.
  - **Facts are checked independently:** the tests judge every estimate
    choice against a separate table of plausible ranges
    (`apps/api/src/families/mass-volume-ranges.json`). The e2e test answers
    from the same table. A wrong typical value in the generator fails the
    tests.
  - **Fixed in the sample review:** a 19-liter pot of soup and 8-liter water
    jugs (now 6–12 liters, and coolers of lemonade). "A backpack full of
    books" became "a backpack of books": its name was so much longer than
    any wrong choice that it would have been a length cue.
  - **Reading level:** "Which is the best estimate for the mass of a
    watermelon?" read above the grade-3 limit (6.4), so the prompts now ask
    "About how much mass does … have?" "A refrigerator" became "a fridge"
    for the same reason.
  - **Verified:**
    - judges over 3,000 seeds;
    - the reading-level, cue, hint and number-limit checks (this skill's
      numbers go to 1000);
    - pinned outputs;
    - the e2e helpers checked against the answer key over the generated
      questions;
    - e2e on desktop and phone.
  - Production needs a deploy (V24 runs in the pipeline). There's no
    reseed.

## 2026-11-13 — Questions can show a number line; fractions on a number line (grade 3) (v1.50.0)

- **Questions can carry a figure.**
  - **What it is:** `ContentBlock.figure` (shared types) is a picture sent
    as data, not an image. The browser draws it as inline SVG, so there's
    nothing to host and no third-party requests from children's devices.
    It scales with zoom and follows the theme.
  - **First kind:** the number line. Its positions are whole tick indexes,
    so the data says exactly what's drawn, the same rule as a family's
    seed.
  - **Accessibility:** every figure has a `description`. Screen readers
    announce it (`role="img"`) and Read aloud speaks it after the prompt.
  - **Look:** lines in the card's text colour; points as dots in the
    theme's darkened primary with a letter, so colour isn't the only cue.
    The labels stay at least 16px at a 320px screen.
  - **Families:** they return `figure` alongside the text. The repeat check
    (`promptKey`) now compares the words and the figure, so the same
    question on a different line counts as new. Existing families' output
    is unchanged, and every pinned digest still matches.
- **New skill `math-3-fractions-number-line`** (V25, position 19, no
  prerequisite) for CCSS 3.NF.A.2, which had no skill. Grade 3 math
  standards coverage goes from 20 to 21 of 25.
  - **Families:** point → fraction, fraction → which point, and jumps of
    1/b from 0. They use denominators 2, 3, 4, 6 and 8, and lines to 1 or 2.
  - **Wrong choices:** the spec's misconceptions: counting marks instead of
    spaces, counting the 0 mark as a jump, naming one part, and writing
    the fraction upside down.
  - **Point names:** P, Q, R and S. The answer tiles are lettered A–D, and
    the first screenshots showed "B. Point C".
  - **Verified:**
    - the judges read the figure data, not the words, over 3,000 seeds;
    - a new figure check (ticks, labels, distinct points, a description
      that matches) runs for any family with a figure;
    - axe, the 320px reflow and text-spacing check on a number-line
      question (`09-accessibility`);
    - the e2e test answers from the figure's text alternative, as a screen
      reader would, and its helpers agree with the answer key on 9,000
      questions;
    - screenshots checked on phone, desktop and 320px.
  - Production needs a deploy (V25 runs in the pipeline). There's no
    reseed.

## 2026-11-13 — Rulers and line plots; measuring to halves and fourths of an inch (grade 3) (v1.51.0)

- **Two new figure kinds**, drawn by the browser from data like the number
  line, each with a text alternative that screen readers announce and Read
  aloud speaks.
  - **`ruler`:** inches marked in halves or fourths, with the measured object
    as a bar and dashed guides down to its ends.
  - **`line-plot`:** a scale in wholes, halves or fourths with stacked Xs.
    The labels for fourths alternate between two rows, so mixed numbers
    don't overlap at 320px. The description lists every stack ("1 3/4
    inches: 3 Xs.").
  - `QuestionFigure` picks the drawing for a figure's kind.
- **New skill `math-3-measure-line-plots`** (V26, position 20, no
  prerequisite) for CCSS 3.MD.B.4, which had no skill. Grade 3 math
  standards coverage goes from 21 to 22 of 25.
  - **Read a ruler (multiple choice):** "How long is the crayon?" The wrong
    choices are the spec's misconceptions: starting at 1, reading the marks
    as the other size, and only the part past the last whole inch.
  - **Read a line plot (fill-in):** how many at a length, how many more,
    how many longer than a whole number, and how many in all.
- **A flaky e2e test, fixed:** the family test waited for the next question
  by its words alone. A line-plot question can repeat its words over a
  different plot, which the repeat check rightly allows, so the wait could
  time out. It now waits for the words or the figure to change, matching
  `promptKey`. The reload test also checks the figure comes back unchanged.
- **Verified:**
  - judges that read the figure over 3,000 seeds;
  - figure checks for rulers (the object's span, a description that
    matches) and line plots (every stack listed with its count);
  - axe and the 320px reflow check on a ruler or line-plot question;
  - the e2e helpers, which read the text alternative, agree with the answer
    key on 6,000 questions;
  - repeated e2e runs (24 of 24);
  - screenshots on phone, desktop and 320px.
- Production needs a deploy (V26 runs in the pipeline). There's no reseed.

## 2026-11-13 — Picture and bar graphs (grade 3) (v1.52.0)

- **Two new figure kinds**, drawn by the browser from data.
  - **`picture-graph`:** rows of symbols with a key ("● = 5 kids").
  - **`bar-graph`:** horizontal bars, so names like "Swimming" fit in a
    column on the left. The scale counts by 2s, 5s or 10s along the bottom.
    Past six gridlines its labels alternate between two rows: at 320px,
    "10 12 14 16 18 20" ran together.
  - **Descriptions** say what's drawn, never the values ("Dogs: 4
    symbols", "The Fall bar ends halfway between the 60 and 70 lines"). So
    with Read aloud the scale is still the student's to apply.
- **New skill `math-3-scaled-graphs`** (V27, position 21, no prerequisite)
  for CCSS 3.MD.B.3, which had no skill. Grade 3 math standards coverage
  goes from 22 to 23 of 25.
  - **Read a value (multiple choice):** the wrong choices are the spec's
    misconceptions: counting symbols or steps as 1 each, misreading a bar
    that ends halfway between lines, and one step off.
  - **How many more or fewer (fill-in)**, and a **two-step comparison**
    (fill-in): one category against two others together.
  - **Wording:** "The graph shows which fruits kids like best." The first
    wording ("students' favorite fruits") read at grade 6.8. Every survey
    and name combination now reads at 5.8 or below.
  - **Fixed before pinning:** a wrong choice of 105 (85 plus two steps).
    Choices stay within 100.
  - **Verified:**
    - judges that read values from the figure over 3,000 seeds;
    - figure checks (symbol counts, the scale, bars ending on a line or
      exactly halfway, matching descriptions);
    - axe and the 320px reflow check on a graph question;
    - the e2e helpers agree with the answer key on 9,000 questions;
    - e2e repeated twice;
    - screenshots of both kinds at 320px.
- Production needs a deploy (V27 runs in the pipeline). There's no reseed.

## 2026-11-13 — The demo lesson is off unless turned on (v1.53.0)

- **Why:** the owner asked to hide the login page's "Try a demo lesson — no
  signup required" behind a feature flag. The demo made a real, throwaway
  student account for any visitor, with no adult's consent and a real
  student token (CLAUDE.md, "Authenticated is not a privacy boundary").
- **API:** a new `ENABLE_DEMO` setting, off by default. While it's off,
  `POST /auth/demo` and its rate limiter aren't registered, so the route
  answers 404.
- **Web:** `NEXT_PUBLIC_ENABLE_DEMO` shows the button, also off by default.
  The terms page mentions demo mode only while it's on.
- **Production:** `deploy-prod.yml` sets both to false through
  `DEMO_ENABLED`, next to `TEACHER_LOGIN_ENABLED`. `.env.example` and
  `.env.production.example` document the pair.
- **Verified:**
  - two router tests: a 404 while off, and a demo session when on;
  - an e2e check that the login page offers no demo and the API has no
    demo route.

## 2026-11-14 — Coordinate-plane questions at the right grade (v1.53.1)

- **Why:** two generated math skills taught another grade's content.
  - `math-5-coordinate-plane` is tagged 5.G.A.1–2, which cover the first
    quadrant only, but all 252 of its generated items used negative
    coordinates or quadrants (grade 6).
  - 120 of them read "-1 units left of the origin and -7 units below", a
    double negative that describes a different point from the keyed
    answer. They also read at grade 8.8.
  - `math-6-negative-numbers` is tagged 6.NS.C.5–6 (what signed numbers
    mean and where they sit), but all 578 of its generated items were
    integer addition and subtraction, which is grade 7. 14 of them also
    blocked identical prompts in `math-7-add-subtract-rational`.
- **Grade 5, 208 items, first quadrant, coordinates 0–10:**
  - moves from the origin, or distances from the axes, to coordinates;
  - coordinates to the distance from one axis;
  - points in context (plant growth, savings, reading, a town map). Half
    of these name the y-quantity first, so the order of mention isn't the
    order of the pair;
  - which axis (0, 7) lies on.
- **Grade 6, 298 items:**
  - signed numbers in 5 contexts (6.NS.C.5);
  - opposites, and opposites of opposites (6.NS.C.6a);
  - quadrants, now moved here from grade 5, plus axes and reflections
    (6.NS.C.6b);
  - placing points with negative coordinates (6.NS.C.6c), with the
    wording fixed: "4 units left of the origin and 7 units below it".
- **Wrong options** come from misconceptions: swapped coordinates,
  off-by-one counting, a dropped sign, reflecting across the wrong axis,
  and reciprocal for opposite.
- **Specs:** `content/specs/math/5/G.md` and `content/specs/math/6/NS.md`
  (drafts, not teacher-reviewed).
- **Grade 7:** the 14 blocked items now reach it, so
  `content/generated-skips.tsv` loses 14 lines.
- **Verified:**
  - a throwaway checker re-derived all 506 answers from the prompt text
    with its own parser;
  - the correct option is spread evenly across positions;
  - `db:verify` is clean: no new answer cues, and no reading-level
    warnings on either skill.
- **Production needs a reseed.** The old items are archived, so
  recorded answers still resolve.

## 2026-11-14 — Answer cues out of ELA and the first science items (v1.53.2)

- **Why:** db:verify's answer-cue check showed that many hand-written
  items could be answered without knowing the content:
  - the right option was the longest;
  - a wrong option said "always", "never" or "only" when the right one
    didn't;
  - an explanation only repeated the answer ("A period (.) is correct.").

  Rates were 16.0% in ELA, 17.9% in science and 37.7% in social studies.
- **ELA:** all 229 flagged items are fixed, so ELA is at 0%.
  - **Wrong options** are now misconceptions a student might really hold,
    as specific and as long as the right one. Before, they were
    throwaways like "Both texts are about cooking", "The price of the
    book" or "Nothing at all".
  - **Explanations** now say why. "I packed apples, grapes, and crackers.
    is correct." became a rule about commas in a list.
  - **Wrong keys fixed:**
    - grade 4 said frogs go through "complete metamorphosis", an insect
      term;
    - two grade-8 items keyed "Time is a thief" and "a deep well that
      never ran dry" as analogy; they're metaphors.
  - **Stem giveaways removed:** "What is a pronoun?" offered "A pronoun
    (replaces a noun…)".
- **Science, first 47 of 270:**
  - **Grade-1 diets:** "What does a rabbit eat?" offered "Only plastic",
    "Only rocks and sand" and "Nothing". Wrong options are now other
    animals' foods, checked against each animal's real diet. Pandas
    don't get "mostly grass", because bamboo is a grass.
  - **Grade-1 plant items:** 14 shared one answer, "It has adapted to
    survive in its environment", and each prompt gave the purpose away
    ("…so it can survive with very little rain"). Each now asks what its
    feature does.
    - The tomato item wasn't an adaptation at all (gardeners stake it). It
      now asks why gardeners stake it.
  - **Weather:** wrong options like "Fireworks" are now other kinds of
    weather.
  - **Caves:** the cave-plants answer no longer counts fungi as plants.
- **Verified:**
  - content-loader validation and `db:verify` pass;
  - every edited item passes the cue check;
  - `content/cue-baseline.tsv` shrank to 901 entries (`--accept-cues`).
- **Ids:** edited prompts keep their pinned ids.
- **Production needs a reseed.**

## 2026-11-14 — Help & feedback that reaches the support inbox (v1.54.0)

- **Why:** the owner asked for feedback and support email to work through
  the whole flow, tested by a spec. The app had email plumbing (nodemailer,
  and Mailpit locally), but nothing ever sent an email. The only way to
  reach support was a `mailto:` link.
- **`/help` ("Help & feedback"),** linked from Profile:
  - choose Share feedback or Get help, then write up to 2,000 characters;
  - the hint asks for a grown-up's help, and for no full name, home
    address or phone number;
  - it says where the copy and the reply go. A teacher-made login has no
    email, so it says to ask a teacher or grown-up to email support;
  - the result shows next to Send, in status and alert regions that are
    always mounted. Every failure offers the support address as a mailto
    link;
  - if email isn't set up, the page shows only the support address.
- **API (`modules/support`):**
  - `GET /support/contact` and `POST /support/messages`, both signed in.
    Sending is limited to 5 an hour per verified user.
  - The message goes to `admin.alokasys@gmail.com` with a `CM-XXXXXX`
    reference, the account's email as Reply-To, and the account's role,
    grade, id and browser. The text is HTML-escaped.
  - A copy goes to the account's email. For a family login that's the
    parent's, so a parent sees what their child sent.
  - Teacher-made, demo and test logins (`@cognimesh.local`) get no
    Reply-To and no copy.
  - A failed support email is a 503 `EMAIL_UNAVAILABLE`. A failed copy
    isn't an error.
  - Nothing is stored: the email is the record. The `Support message sent`
    log line has the reference, user id and kind, never the text.
- **Email transport:** `SMTP_USER` and `SMTP_PASS` are in the env schema,
  and auth is used whenever `SMTP_USER` is set. In production without
  `SMTP_USER`, no transport is created and `emailAvailable()` is false.
  Before, production would have tried `localhost:1025`.
- **Production doesn't send yet.** It has no SMTP credentials, so `/help`
  shows only the support address there until they're set (CLAUDE.md,
  "Email").
- **Privacy Policy:** "What we collect" now covers Help & feedback
  messages and the copy sent to the account's email.
- **Tests:**
  - 16 unit tests (`support.test.ts`) against the real router and service,
    with the transport mocked.
  - `17-support.spec.ts` (6 tests, desktop and phone) follows the emails
    into Mailpit through its API. It checks subjects, recipients,
    Reply-To, the raw text and the escaped HTML. A teacher-made login
    gets exactly one email. It also covers a too-short message, a 503, a
    429, and email not set up.
  - `09-accessibility.spec.ts` scans `/help` in every theme and in its
    alert and sent states, and checks its title and reflow. Its "student
    pages" test now scans 11 pages, which took it past 30 seconds on a
    loaded phone run, so it gets 90.

## 2026-11-14 — Pre-K, and a free tier at the child's own grade (v1.55.0)

- **Why:** the owner asked for a Pre-K grade "with good number of fun
  things".
- **The grade:** `PK` (shown as "Pre-K").
  - **V28** adds it to the grade checks on skills, students and classrooms
    (an added value only, so it's safe with the API that's already
    running).
  - It's also in the `GradeLevel` type, the API validators (parent
    sign-up, classrooms, curriculum) and the content schemas, and it reads
    as grade −1 in the reading-level checks.
  - **Web:** sign-up, the classroom and subjects grade pickers, and the
    grade labels show "Pre-K", through a shared `gradeLabel()`.
- **Eleven Pre-K skills**, as runtime families (`apps/api/src/families/prek.ts`,
  spec in `content/specs/prek/README.md`):
  - counting, finding numbers, most and fewest, shapes and corners,
    patterns, and big and small;
  - letters, first sounds and rhymes;
  - animal sounds and where animals live;
  - feelings, from faces and from short stories.
  - No CCSS covers Pre-K. The Head Start ELOF is the reference for a later
    mapping.
- **Pre-K mode in the session page:**
  - **Tiles:** big picture tiles, two to a row on phones, with no A–D
    letters.
  - **Pictures** in a prompt get their own rows (groups to compare, or
    rows of five to count).
  - **Read aloud:** each question reads its prompt aloud when it appears.
    Read aloud now leaves emoji out for every grade, and for Pre-K it
    leaves out the choices too: speech would otherwise count the pictures
    or name the answer.
- **The free tier is now Math at the child's own grade** (owner's decision).
  It was Grade 2 Math for everyone, so a free Pre-K child would have been
  shown Grade 2, and so were free students in every other grade. The API
  check, the subjects page and the terms page changed together.
- **The repeat check now counts choices:** `promptKey` compares a
  question's words, figure and set of choices. "Which one is the biggest?"
  only differs in its pictures, and without this it could be asked just
  twice a session.
- **Fixed before release, found by the independent judges and screenshots:**
  - an elephant against a car as "the biggest" (too close; the car was
    dropped);
  - surprised and scared faces offered together;
  - "Which group has the most?" giving its answer away by tile length;
  - family ids with `_`, which the question id format uses as a separator;
  - pictures wrapping mid-group.
- **Verified:**
  - judges over 3,000 seeds per Pre-K family;
  - a new `e2e/16-prek.spec.ts` (run twice, 52 of 52):
    - a parent signs up a Pre-K child, who gets Pre-K Math and a 403 for
      Grade 2;
    - every Pre-K skill answered and graded correct, with no A–D letters,
      and each question reading itself without its pictures or choices;
    - an axe scan of a Pre-K question;
  - screenshots on a phone.

## 2026-11-14 — No answer cues left in the question bank (v1.55.1)

- **Why:** this finishes the cue cleanup v1.53.2 began. Social studies had the worst rate, 37.7%: wrong options like "Nothing — they just relax all day", "A kind of food" and "On the moon". Students could pick the answer without knowing the content.
- **Now:** every hand-written and generated question passes `db:verify`'s answer-cue check, and `content/cue-baseline.tsv` is empty.
- **Science, the remaining 223 items:**
  - wrong options now come from real misconceptions, such as another organelle's job, another boundary type or another kind of front;
  - explanations that said "X is correct." now say why.
- **Social studies, all 273 items:**
  - community helpers, map features, branches of government and world regions now use each other as wrong options;
  - definitions no longer contain the word they define.
- **Math, the 7 hand-written and 46 generated items:**
  - generated grade-8 vocabulary items (functions, irrational numbers, the hypotenuse, correlation, systems) always put the answer first; it now moves;
  - all 20 grade-4 true/false geometry facts now explain why. They used to say only "Yes, that statement is correct." or "check the definition carefully";
  - in 25 grade-1 length items, "Cannot tell" became "There is no way to tell", so "They are the same length" is no longer the longest option.
- **Wrong or contested keys fixed:**
  - "Ancient Rome began as a republic": it began as a kingdom. The item now asks what Rome became after it overthrew its last king in 509 BCE;
  - "A trapezoid has exactly one pair of parallel sides" is keyed true, but curricula disagree. It now reads "at least one pair", which is true under both definitions;
  - the camel's hump is now explained as stored fat, not water;
  - prompts like "What is a(n) element?", "a occluded front" and "A migratory bird has flying south" were reworded.
- **Verified:**
  - `db:verify` is clean with no answer cues;
  - every patch checked each edited item against the cue rules as it was applied;
  - full Playwright run after a local reseed.
- **Production needs a reseed.**

## 2026-11-14 — Quadrilaterals and equal parts of shapes (grade 3) (v1.56.0)

- **Two new figure kinds**, drawn by the browser from data.
  - **`polygons`:** shapes on a dot grid. The browser marks equal sides with
    tick marks and right angles with a small square, worked out from the
    corner points. Four shapes sit in a 2-by-2 layout labelled P–S. A
    single shape sits centred on a fixed 4-by-4 grid, so a small one isn't
    blown up to fill the card.
  - **`partition`:** rectangles of unit squares split into parts. A faint
    grid shows the squares, thick lines show the parts, and a part can be
    shaded.
  - The descriptions say what's drawn ("4 sides, all the same length, and
    4 right angles"; "4 parts of 3, 3, 3 and 3 squares").
- **Two new skills (V29, no prerequisite)** finish grade 3: every one of
  its 25 standards now has a skill.
  - **`math-3-quadrilaterals` (3.G.A.1):**
    - every name that fits (multi-select);
    - which statement about a square, rectangle or rhombus is true;
    - which of four quadrilaterals is none of the special kinds.

    Every shape is randomly turned and flipped, and squares are
    sometimes tilted, so naming by orientation fails.
  - **`math-3-partition-shapes` (3.G.A.2):**
    - which shape is split into halves, thirds, fourths or sixths;
    - the unit fraction one shaded part is (wrong choices: n/1, counting
      the lines, n/n);
    - "Ava says this rectangle is split into halves. Is she right?" (DOK
      3). The equal-area halves are different shapes, which targets "equal
      parts must look the same".
- **Built in a separate git worktree** while other sessions committed in
  the shared tree, then brought over.
- **Found by the independent judges before pinning:**
  - every hand-drawn "other quadrilateral" and both kites hid a right
    angle. The quadrilaterals are now from a search (no equal sides, no
    right angle, no parallel sides), and the kite has no right angle;
  - one "equal halves" template split 7 and 5;
  - a hint saying "square" gave the answer away;
  - the halves question's right answer was the longest choice;
  - a rhombus and a parallelogram didn't fit their 4-unit space;
  - the four-shape prompt read at grade 7.6, so it's now two sentences.
- **Tests:**
  - the judges classify shapes from their corners and partitions from
    their squares (congruence checked under every turn and flip);
  - figure checks;
  - the e2e helpers, which read the descriptions, agree with the answer
    key on 18,000 questions;
  - axe and the 320px reflow check on both skills. The "student pages"
    axe test now allows 150 seconds for its eight session scans.
  - The e2e loop now uses the question counter to tell it has moved on.
    Two rectangles split differently into 6 and 6 squares have the same
    words, description and choices, so the old text check timed out
    after a correct answer.
- Production needs a deploy (V29 runs in the pipeline). There's no reseed.

## 2026-11-14 — Comparing fractions, and tenths as hundredths (grade 4) (v1.57.0)

- **Two new skills (V30, no prerequisite)** for grade-4 standards that had
  none. Both are runtime families, specced in `content/specs/math/4/NF.md`,
  which starts the grade-4 specs.
  - **`math-4-compare-fractions` (4.NF.A.2):**
    - "Compare 3/4 and 5/8. Which is true?", with the three symbols and
      "you can't tell" (DOK 1). About one pair in five is equal;
    - which fraction is greater or less than 1/2 (DOK 2);
    - the greatest or least of four (DOK 2);
    - who ate more, when two children eat parts of one shared food or of
      a small and a large one (DOK 3). "You can't tell" is right only in
      the second story.

    The fraction with the biggest numerator is never the greatest, so
    "biggest numbers win" fails.
  - **`math-4-tenths-hundredths` (4.NF.C.5):**
    - 3/10 = ?/100 and back, in fractions and in words (fill-in);
    - 3/10 + 4/100 = ?/100 (fill-in);
    - dimes and pennies as a fraction of a dollar, and two ribbons in
      meters. The wrong choices add the numerators, add the tops and the
      bottoms, or swap the digits.
- **Grade-4 spec README:** official limits quoted from the standards. It
  also records a measurement: 499 of the 606 generated
  `math-4-fractions-add-sub` questions use denominators outside grade 4's
  list (7, 9, 11, 13–18, 20). So do 29 of 51 `fractions-equivalent` and
  19 of 48 `fractions-multiply-whole` questions. Pruning them is next.
- **Tests:**
  - independent judges that compare fractions by cross-multiplying;
  - the family number-limit test is no longer named for grade 3;
  - the e2e signs each student up in the skill's own grade. Its helpers
    agree with the answer key on 21,000 questions.
- Production needs a deploy (V30 runs in the pipeline). There's no reseed.

## 2026-11-14 — Place value and multistep word problems (grade 4) (v1.58.0)

- **Two new skills (V31, no prerequisite)** for grade-4 standards that had
  none, specced in `content/specs/math/4/NBT.md` and `OA.md`:
  - **`math-4-place-value-times-ten` (4.NBT.A.1):**
    - 10 × 340 and 3,400 ÷ 10 (fill-in);
    - how many times as much the first of two equal digits is worth (10,
      100 or 1,000 times, or "the same amount");
    - which number has the digit worth 10 times as much as in another;
    - the standard's own "700 ÷ 70 = ?" with other digits and places.
  - **`math-4-multistep-word-problems` (4.OA.A.3):**
    - what a remainder means in a story: one more van, only the full
      cartons, or the marbles left over. The wrong choices are the other
      two readings and "q R r";
    - two-step stories with all four operations (fill-in);
    - which equation, with a letter for the unknown, matches a story.
- **Fill-in grading ignores the commas in a number** (`evaluateAnswer`):
  3,400 and 3400 both match. Grade 4 writes numbers of 1,000 or more
  with commas, and the answer box is plain text, so a student could have
  been marked wrong for typing them.
- **Tests:**
  - the family tests read 3,400 as one number;
  - each skill has its own number limit (a million for place value, the
    NBT limit);
  - judges read a digit's place from the number and a story's answer
    from its words;
  - the e2e helpers agree with the answer key on 42,000 grade-4
    questions.
- Production needs a deploy (V31 runs in the pipeline). There's no reseed.

## 2026-11-14 — Line plots in eighths and adding angles; grade 4 complete (v1.59.0)

- **Two new skills (V32, no prerequisite)** for the last two grade-4
  standards that had none, specced in `content/specs/math/4/MD.md`. Every
  grade-4 standard now has a skill.
  - **`math-4-line-plots-fractions` (4.MD.B.4):** a line plot over one inch
    in eighths, with lengths of insects, shells, leaves and the like. It
    asks:
    - the difference between the longest and the shortest (the standard's
      own example);
    - how long the row is when all of one length go end to end, in
      eighths;
    - how many are longer than 4/8.

    The labels are in eighths, so every sum and difference has like
    denominators.
  - **`math-4-angles-add` (4.MD.C.7):** the whole angle from its parts, a
    missing part (two or three parts), which equation finds x, and turns
    of a skater or a sprinkler. Each is drawn.
- **A new figure kind, `angle`:**
  - rays from one vertex, drawn to scale;
  - an arc and a label on each angle, the whole's arc further out;
  - labels with a white halo, so they read where they cross a ray;
  - the whole's label over its widest part. A screenshot of 45° and 45° put
    it on the middle ray.

  The description gives every known measure and which angle is unknown,
  never its size.
- **Line plots take eighths:** their labels stagger onto two rows, as
  fourths do.
- **CLAUDE.md** lists the figure kinds added since v1.52.0, which it had
  missed: `polygons`, `partition` and `angle`.
- **Tests:**
  - a figure check: rays in order and at least 25° apart, known labels
    matching the drawing, one unknown, and a description that names them;
  - judges that measure the unknown from the rays and solve each equation
    for x;
  - the e2e helpers agree with the answer key on 63,000 grade-4
    questions;
  - axe and the 320px reflow check on both skills. The "student pages"
    axe test now allows 190 seconds for its ten session scans.
- Production needs a deploy (V32 runs in the pipeline). There's no reseed.

## 2026-11-14 — Typecheck the e2e specs (v1.59.1)

- **`npm run typecheck` in `apps/web` now checks `e2e/` too**, through
  `e2e/tsconfig.json` (ES2023 and the DOM, since the specs run in Node and
  drive a browser). The web tsconfig had always excluded `e2e/`, so a
  spec's type errors reached nobody until Playwright ran it. A repeated
  name fails a whole spec file at load time. That nearly happened in
  v1.58.0, where a new `placeValueChoices` would have collided with the
  grade-3 one.
- **The 10 errors it found are fixed, none of them a behaviour change:**
  - an unused locator in `05-subjects`;
  - `openSessionWith` in `10-question-types` is generic over the question
    type, so `question.items` and the matching columns are typed;
  - a cast before `.remove()` in `a11y-layout.ts`.
- CI's `checks` job and the pre-commit hook run `typecheck`, so both now
  cover the specs.

## 2026-11-15 — Grade-3 and grade-4 fractions keep to their grade's denominators (v1.59.2)

- **The CCSS limits each grade's fractions:** grade 3 to denominators 2,
  3, 4, 6 and 8, and grade 4 to 2, 3, 4, 5, 6, 8, 10, 12 and 100. Measured
  on 2026-11-14, 669 questions went outside that in their prompt or
  answer:
  - `math-4-fractions-add-sub`: 499 of 606 (7, 9, 11, 13–18, 20, 24);
  - `math-4-fractions-equivalent`: 29 of 51;
  - `math-4-fractions-multiply-whole`: 19 of 48;
  - `math-3-fractions-compare`: 107 of 152;
  - `math-3-fractions-unit`: 15 of 35.
- **Now none does.**
  - The generators loop over each grade's list (`GRADE_3_DENOMINATORS` and
    `GRADE_4_DENOMINATORS` in `seed-generated.ts`).
  - Three hand-written items moved to listed denominators: 2/3 or 2/8,
    2/8 + 3/8, and 6/5 as 6 × 1/5, the standard's own example.
  - The skills now have 213, 56, 46, 59 and 23 questions, in the order
    above.
- **Fixed on the way:**
  - **add-sub:**
    - 1/8 + 3/8 no longer comes with a twin 3/8 + 1/8;
    - it covers every sum below one whole and every difference, not a
      sample of them;
    - the wrong choices are mistakes students make (adding the
      denominators, an answer one off), not a denominator one smaller.
  - **equivalent:**
    - every choice has the denominator the prompt asks for, so none can
      be ruled out by its denominator alone;
    - it also works back to simplest terms (6/8 → 3/4), for denominators
      of 4 and up.
  - **multiply-whole:** the fractions are in simplest terms. Multiplying
    only the denominator (3 × 1/4 = 1/12) replaces a choice with a
    denominator one bigger, which matched no misconception.
  - **grade-3 compare:**
    - before, the greater fraction always came second when the
      denominators matched, and first when the numerators did;
    - now the order alternates, and half the questions ask for the
      lesser.
  - **grade-3 unit:** the wrong choice 1/(b+1) became the flipped b/1.
- Wrong choices may still use another denominator when that is the
  mistake they stand for (2/10 + 3/10 = 5/20).
- `content/generated-skips.tsv`:
  - the generator now makes "1/4 + 2/4 = ?" and "5/6 - 2/6 = ?", which
    hand-written items already ask;
  - it no longer makes "3/5 + 1/5 = ?".
- Production was reseeded on 2026-11-15, together with v1.59.3: 231
  questions inserted, 861 replaced and 727 archived, all in the skills
  named here and in v1.59.3. No deploy is needed.

## 2026-11-15 — No wrong choice is worth the same as the answer (v1.59.3)

- **334 questions marked a right answer wrong,** because a "wrong" choice
  was the answer written another way:
  - **Grade 5:** 284 fraction products. "1/2 × 2/5 = ?" marked 2/10
    wrong, though the prompt never asks for simplest form. One of them
    is hand-written: "2/3 × 3/5 = ?" had 6/15 right and 2/5 wrong.
  - **Grade 4 decimals:** 30. 0.130 was wrong for 13/100. The
    hand-written "What is 0.7 as a fraction?" marked 70/100 wrong,
    which 4.NF.C.5 teaches.
  - **Grade 8 slopes:** 19. 0/2 was wrong for a slope of 0.
  - **Grade 4 fractions:** "5/6 - 2/6 = ?" marked 1/2 wrong. Its own
    explanation says 3/6 = 1/2.
- **The new wrong choices are mistakes:**
  - cross-multiplying, for fraction products;
  - 1.3 for 13/100, the digits in the wrong place;
  - for slopes, a rise or run one off, checked by value. That also drops
    2/-3, which sat beside -2/3;
  - 2/6, 10/9 and 7/1 in the three hand-written items.
- **`db:verify` now fails on this** (`equalValueWrongChoices` in
  `content-checks.ts`). It catches a wrong choice that reads as the same
  number as a right one: a fraction, mixed number or decimal.
  - It allows one when the prompt asks for simplest form or lowest terms,
    where 4/6 for 2/3 really is wrong.
  - The family tests apply it to 3,000 seeds of every family.
- Production was reseeded with v1.59.2. Only choices changed here, so the
  reseed replaced these questions and kept their ids.

## 2026-11-15 — Grade-5 place value and decimals (v1.60.0)

- **Two new grade-5 skills** cover 5.NBT.A.1–A.4, which had none (V33):
  - `math-5-powers-of-ten`:
    - a digit is worth 10 times as much as one place to its right, and
      1/10 of one place to its left;
    - moving the decimal point to multiply or divide by 10, 100 or 1,000,
      written plainly or as 10² and 10³;
    - the zeros in a product such as 40 × 10³;
    - writing powers of 10 with exponents.
  - `math-5-decimal-place-value`:
    - reading and writing decimals to thousandths in words and in expanded
      form;
    - comparing them;
    - rounding to the nearest whole number, tenth or hundredth.
- **Eight runtime families** (`apps/api/src/families/math-5-decimals.ts`),
  built to the new spec `content/specs/math/5/NBT.md`.
  - Numbers are kept as whole numbers of their smallest place, so no
    answer depends on floating-point rounding.
  - The decimal answers are multiple choice. Fill-in grading matches
    exactly, and a student could type 0.5, .5 or 0.50.
  - Wrong choices come from known mistakes: a missing placeholder 0
    (6.42 for six and forty-two thousandths), moving the point the wrong
    way, reading 10³ as 30, cutting off digits instead of rounding, and
    taking the longer decimal for the greater one.
- **Tests:**
  - the family tests judge every choice from the prompt alone, with their
    own word, expanded-form and rounding readers;
  - the e2e family spec answers both skills from the screen. Its helpers
    agreed with the answer key on 3,000 seeds of each family.
- **`content/specs/math/5/README.md`** records what the existing grade-5
  skills get wrong, for later work:
  - 351 of `math-5-fractions-divide`'s 356 questions divide a fraction by
    a fraction, which is grade 6;
  - 201 of `math-5-patterns`' 206 continue one pattern, which is grade 4;
  - `math-5-order-operations` has 7 negative answers, and 377 of its 503
    questions have no grouping symbols;
  - 91 `math-5-volume` prompts say "1 units";
  - `math-5-decimals-operations` never divides.
- Runtime families need no reseed; the migration runs in the deploy.

## 2026-11-15 — Kindergarten counting, make 10 and teen numbers (v1.61.0)

- **Seven more kindergarten standards have a skill,** taking kindergarten
  math from 9 of 22 to 16. Five new skills are made by runtime families
  (`apps/api/src/families/math-K-number.ts`, migration V34), built to
  `content/specs/math/K/`:
  - `math-K-how-many` (K.CC.A.3, K.CC.B.5): count up to 20 pictures in
    rows of five or in rectangles, pick out the group with a given number,
    and say 0 for an empty nest, jar or basket;
  - `math-K-one-more` (K.CC.B.4): one more joins, and the count stays the
    same when things are moved or counted the other way;
  - `math-K-number-pairs` (K.OA.A.3): the rest of a group, "7 = 3 + ?",
    and another pair that makes the same number;
  - `math-K-make-ten` (K.OA.A.4): ten-frames, equations and stories;
  - `math-K-teen-numbers` (K.NBT.A.1): a full ten-frame and more,
    "16 = 10 + ?" and "Which is the same as 16?".

  V34 also tags `math-K-add-within-5` and `math-K-subtract-within-5`
  with K.OA.A.5, fluency within 5, which is what they practise.
- **Pictures at any grade** (session page):
  - A prompt's trailing pictures show in rows under the words at every
    grade, not only Pre-K. Before, only one question outside Pre-K ended
    in pictures.
  - Picture choices get bigger pictures, and each row of five stays whole,
    wrapping only between rows. Emoji can break anywhere, so before this a
    phone split fives across lines. The tiles stay one to a row on a
    phone, so a row of five fits.
  - Read aloud skips a choice that is only pictures, so it can't count
    for the child.
  - Kindergarten keeps its A–D letters and doesn't read itself aloud.
    Whether it should is the owner's call: it would play sound unasked,
    in every kindergarten subject.
- **The stored counting questions are fixed.** The 80 in
  `math-K-count-to-10` and `math-K-count-to-20` showed up to 20 pictures
  in one unbroken line, and said "fishs" and "leafs". They now ask "How
  many leaves are there?" over rows of five. One hand-written item moved
  to the same form.
- **Tests:**
  - judges for all 11 families, which count the pictures and read the
    numbers in the words;
  - the e2e helpers agree with the answer key on 33,000 kindergarten
    questions;
  - axe and the 320px reflow check on a kindergarten picture question;
  - the e2e helpers click a tile by its position, since a picture tile's
    text loses a space where its rows wrap.
- Production needs a deploy (V34 runs in the pipeline), then a reseed
  for the counting questions.

## 2026-11-15 — Grade-5 multi-digit operations and fractions (v1.62.0)

- **Seven new grade-5 skills** cover 5.NBT.B.5–B.6, 5.NF.A.1–A.2 and
  5.NF.B.3, B.5 and B.6, which had none (V35):
  - `math-5-multiply-multidigit`: 3 digits by 2, 4 by 2 and 3 by 3 with
    the standard algorithm, the partial products of 2-digit multipliers,
    and word problems about equal groups;
  - `math-5-divide-two-digit`: dividends up to 9,999 by 11 to 99, with a 0
    in the quotient now and then (3,780 ÷ 36 = 105), partial quotients,
    remainders and word problems;
  - `math-5-fractions-unlike`: adding and subtracting fractions and mixed
    numbers with unlike denominators, and the common-denominator step on
    its own;
  - `math-5-fraction-word-problems`: stories about one whole, and the
    standard's own check that 2/5 + 1/2 = 3/7 can't be right, because
    3/7 is less than 1/2;
  - `math-5-fraction-as-division`: a/b = a ÷ b, equal shares with fraction
    and mixed-number answers, and the standard's sack of rice: between
    which two whole numbers is each share;
  - `math-5-multiply-scaling`: whether a product is less than, equal to or
    greater than a factor, without multiplying, and why 3/5 × 6/6 is
    still 3/5;
  - `math-5-fraction-multiply-problems`: a fraction of a group, a part of a
    part, and a mixed number times a whole number.
- **`math-5-decimals-operations` can now divide** (5.NBT.B.7). Its 367
  stored questions add, subtract and multiply but never divide. A runtime
  family asks a decimal by a whole number, a whole number by tenths and a
  decimal by tenths, to hundredths.
- **Twenty-three runtime families** (`apps/api/src/families/math-5-multiply-divide.ts`,
  `math-5-fractions.ts` and `math-5-fraction-multiply.ts`), built to the
  5.NBT.B sections added to `content/specs/math/5/NBT.md` and the new
  `NF.md`.
- **A choice that is one fraction or mixed number is in simplest form,**
  right and wrong alike, so simplest form never marks the answer.
- **Wrong choices come from known mistakes:**
  - a tens row not shifted (609 × 4 for 609 × 40), shifted twice, or the
    digits multiplied in each other's places;
  - a remainder as big as the divisor (42 R 66 for 43 R 5), one group too
    many, or a quotient ten times too big;
  - the decimal point one or two places off;
  - adding the numerators and the denominators, keeping the numerators
    over a common denominator, renaming 1/2 as 3/4 by adding to the top
    and bottom, and a forgotten carry in mixed numbers;
  - flipping a division (3/2 for 2 ÷ 3), dropping a remainder or putting it
    over the dividend, and believing multiplying always makes a number
    bigger;
  - adding, subtracting or dividing where a part of a part needs
    multiplying, and multiplying only the whole number of a mixed number.
- **Remainders are multiple choice only:** fill-in grading can't match the
  ways a student might type one.
- **Tests:** the family tests judge every answer from the prompt alone,
  and the e2e family spec answers the seven new skills from the screen. Its
  helpers agreed with the answer key on 3,000 seeds of each grade-5
  family.
- Runtime families need no reseed; the migration runs in the deploy.

## 2026-11-15 — Every grade-5 math standard has a skill (v1.63.0)

- **Four new grade-5 skills** cover the last five standards with none
  (V36). Grade 5 now has a skill for all 26.
  - `math-5-write-expressions` (5.OA.A.2): words to expressions and back
    ("add 8 and 7, then multiply by 2" is 2 × (8 + 7)), and comparing
    4 × (19,456 + 850) with 19,456 + 850 without calculating.
  - `math-5-convert-units` (5.MD.A.1): customary and metric conversions,
    decimals like 4,205 grams = 4.205 kilograms, and stories that convert
    before subtracting.
  - `math-5-line-plots` (5.MD.B.2): line plots in halves, fourths or
    eighths of an inch, on the existing figure. They ask for the total
    length, a total for one length, and the standard's own example:
    water poured so every glass holds the same.
  - `math-5-classify-shapes` (5.G.B.3–4): which category is inside which,
    what a square gets from being a rectangle, and ordering categories
    from general to specific. Trapezoids and isosceles triangles are left
    out, because curricula define them two ways.
- **Twelve runtime families** (`apps/api/src/families/math-5-expressions-units.ts`
  and `math-5-plots-shapes.ts`), built to the new specs
  `content/specs/math/5/OA.md` and `MD.md` and the 5.G.B section of `G.md`.
- **Wrong choices come from known mistakes:**
  - leaving out the parentheses, or writing the steps in the order they're
    said;
  - "3 times as large" read as "3 more";
  - dividing by 10 the wrong number of times, or not converting;
  - adding each length once and ignoring the Xs, or taking the middle or
    most common value for an equal share;
  - reading "every square is a rectangle" backwards, or taking siblings
    for one inside the other.
- **Every expression choice has a different value,** so working each one
  out tells them apart. The family tests check it. That caught 7 × (14 + 13)
  and 7 + (14 × 13), which are both 189.
- **Tests:** the family tests judge every answer from the prompt or the
  figure, with their own unit table and shape categories. The e2e helpers
  agreed with the answer key on 3,000 seeds of every grade-5 family.
- Runtime families need no reseed; the migration runs in the deploy.

## 2026-11-15 — Grade-5 skills that didn't fit their standards (v1.64.0)

- **`math-5-fractions-divide`** (5.NF.B.7): all 351 generated questions
  divided a fraction by a fraction ("1/2 ÷ 3/4"), which is grade 6. The
  generator is gone. Three runtime families take its place: a unit
  fraction divided by a whole number (1/5 ÷ 4), a whole number divided by
  a unit fraction (4 ÷ 1/5), and stories of each. The 5 hand-written items
  already fit.
  - The 73 grade-6 questions that grade 5's identical prompts had blocked
    now reach `math-6-divide-fractions` (`content/generated-skips.tsv`).
- **`math-5-patterns`** (5.OA.B.3): all 201 generated questions continued
  one pattern, which is grade 4. The generator is gone. Three families ask
  about two patterns from two rules, as the standard does: how matching
  terms compare (3 times as large, or 1/3 as large), the ordered pair of
  matching terms, and a missing matching term.
  - One hand-written item asked for "the 5th term" after adding 3 five
    times and keyed 15, which its own list made the 6th. It now asks
    what number you reach.
- **`math-5-order-operations`** (5.OA.A.1): the 7 questions with negative
  answers are dropped, and every other question stays as it was. Two
  families add brackets and braces ("6 × [12 − (2 + 2)]") and ask which
  grouping gives a value.
- **`math-5-volume`:** 91 prompts said "1 units"; they now say "1 unit".
- **Specs:** the 5.NF.B.7 section in `content/specs/math/5/NF.md`, and
  5.OA.A.1 and 5.OA.B.3 in `OA.md`. The README table records what changed.
- **Production needs a deploy, then a reseed,** in that order:
  - The deploy puts the families live.
  - The reseed archives the removed questions and replaces the volume
    ones.
  - Reseeding first would leave `math-5-fractions-divide` and
    `math-5-patterns` with only their 5 hand-written items until the
    deploy.

## 2026-11-16 — Kindergarten measuring, sorting and solid shapes (v1.65.0)

- **Five more kindergarten standards have a skill,** taking kindergarten
  math from 16 of 22 to 21. Four new skills are made by runtime families
  (`apps/api/src/families/math-K-measure-shapes.ts`, migration V37),
  built to `content/specs/math/K/MD-G.md`:
  - `math-K-measure` (K.MD.A.1–2): "Which one is heavier than a cat?",
    and the same for longer, shorter, taller and holds more or less. Also
    "Look at the crayon. What can you measure?";
  - `math-K-sort-count` (K.MD.B.3): mixed pictures of up to four kinds:
    how many of one kind, and which kind has the most or fewest;
  - `math-K-flat-solid` (K.G.A.3): flat or solid, and which thing is
    shaped like a sphere, cube, cylinder or cone;
  - `math-K-build-shapes` (K.G.B.5): how many sticks and clay balls a
    shape needs, and which shape a set of sticks makes.
- **Comparisons are never close calls.** The answer is at least twice
  the thing it's compared with, and each wrong choice at most half.
  - The tests judge with their own size estimates. They caught a tulip
    that wasn't clearly shorter than a dog.
  - Dogs, which range from smaller than a cat to bigger than a child,
    and trees are left out.
- **No circles among the flat shapes:** some phones draw 🔴 as a shiny
  ball.
- **Tests:**
  - judges for the 8 families, from size, shape and side tables written
    apart from the generator's;
  - the e2e helpers agree with the answer key on 57,000 kindergarten
    questions;
  - axe and the 320px reflow check on the picture-and-word choices.
- Only K.G.B.6, composing shapes, is left in kindergarten. It needs a
  figure that draws shapes touching, which comes next.
- Production needs a deploy (V37 runs in the pipeline). There's no
  reseed.

## 2026-11-16 — Log out from the side navigation (v1.65.1)

- **Log out** now sits at the bottom left of every signed-in page on a
  computer: a logout icon and "Log out", in the side navigation above the
  version. Before, the only way to sign out was the Sign out button on the
  Profile page.
- **It signs out the same way.** `signOut()` in `lib/sign-out.ts` is now
  shared with Profile:
  - `api.auth.logout()` revokes the refresh token and clears the cookies;
  - then /login loads fresh, as CLAUDE.md's auth rules require.
- **Narrower screens:** phones and tablets under 1024px wide have no side
  navigation, so there Sign out stays on the Profile page.
- **Short screens:** the side navigation now scrolls when the window is too
  short to show all of it. At 720px tall the version line was already cut
  off, and Log out would have been next.
- **e2e:** Log out reaches /login, and `/auth/me` answers 401 afterwards
  (desktop).

## 2026-11-16 — The whole Playwright suite runs in pre-commit; CI kept light (v1.65.2)

The owner asked for the test suite to run locally before each commit, as a
pre-commit step, and for CI to stay light.

- **pre-commit now runs the whole Playwright suite** for any change except
  Markdown, `docs/`, `.qwen/` and `.claude/`. That's the desktop, phone
  and tablet projects (about 530 tests, about 45 minutes), through the new
  `scripts/e2e-full.sh`, after the fast checks.
  - **A pass is recorded for the exact working tree** it ran on, in the
    git dir's `e2e-passed`. A commit from a tree that already passed goes
    straight through, so running the script first, or committing several
    changes from one tested tree, doesn't repeat the 45 minutes.
  - **The fingerprint** comes from a throwaway index of the files
    themselves, so neither HEAD, the staging area, nor Markdown and agent
    config changes affect it. A file edited during the run records
    nothing.
  - **The script refuses to run in a linked worktree**, because the local
    stack serves only the main checkout. It also refuses when the stack
    isn't answering.
- **CI's e2e job runs only when started by hand.** Pushes run the checks
  and the image build, a few minutes instead of about 20.
  `deploy-prod.yml` still refuses a commit CI hasn't passed.
- CLAUDE.md's hooks, testing and CI notes describe the new arrangement. The
  testing note also had stale numbers (2 projects, 146 tests, 6–9 minutes).

## 2026-11-16 — Kindergarten composing shapes; every kindergarten standard has a skill (v1.66.0)

- **`math-K-compose-shapes` (K.G.B.6, migration V38)** was kindergarten
  math's last standard with no skill. Kindergarten is now 22 of 22.
  - "Two triangles touch side to side. What big shape do they make?"
  - "Look at the shape. How many triangles are in it?"
  - Twelve compositions on whole grid points, each turned four ways:
    squares into rectangles and squares, triangles into squares,
    rectangles and triangles, rectangles into squares, and two four-sided
    shapes into a hexagon. Spec: `content/specs/math/K/MD-G.md`.
- **The `polygons` figure takes `together`.**
  - The parts are drawn on one grid, touching where they meet, with
    alternate parts shaded so the lines between them show.
  - There are no names or tick marks, so the grade-3 drawings are
    unchanged.
  - The description names the parts, never the whole, unless the prompt
    does.
- **A square is a rectangle too,** so the two are never both offered.
- **Judging:**
  - **unit tests:** work the whole out from the parts' corners. Edges two
    parts share are inside, and the outline's corners name the shape.
    They also check that the parts fill the outline exactly;
  - **e2e helper:** does the same from the polygons drawn on the page,
    and agrees with the answer key on 6,000 questions.
- **axe and the 320px reflow check** cover the new drawing.
- Production needs a deploy (V38 runs in the pipeline). There's no
  reseed.

## 2026-11-16 — Grade 5 multiplying fractions and volume: unit cubes, base × height, two boxes (v1.67.0)

- **Every grade-5 standard now has an item spec.** The last two, 5.NF.B.4
  and 5.MD.C, are in `content/specs/math/5/NF.md` and `MD.md`.
- **`math-5-fractions-multiply` (5.NF.B.4)** had 354 questions, all a
  fraction times a fraction. Four runtime families add the rest of the
  standard:
  - "12 × 3/5 = ?", in both orders;
  - what a/b × q means: "Leo cuts a 10-foot board into 3 equal pieces and
    keeps 2 of them. Which expression gives the number of feet Leo
    keeps?";
  - an area from tiles: a unit square split into small squares, with a
    rectangle of them shaded, on the existing partition figure;
  - an area by multiplying: "A rug is 3/8 yard long and 1/6 yard wide."
- **`math-5-volume-cubes` (new, migration V39)** measures volume with unit
  cubes, which `math-5-volume` said it did but never showed:
  - "This box is packed with unit cubes, with no gaps. What is its volume?";
  - which expression gives the volume: 4 × 3 × 5 or 12 × 5, not
    4 + 3 + 5, 4 × 3 or 12 + 5;
  - two boxes side by side, added together.
- **`math-5-volume`** keeps its stored questions and gets base × height
  (and the height back from the volume), a missing edge, and real shapes
  made of two boxes: a building, a planter, a block tower, a pool.
  V39 and seed S2 change its description to say what it asks.
- **A new figure, `cubes`,** draws boxes of unit cubes in an oblique view,
  back to front so each cube covers what it hides. The second box is
  darker. Its text alternative gives every box's edges in cubes.
- **Judging:**
  - **unit tests:** count cubes from the figure's boxes, read the edges
    out of the prompts, and value every fraction choice on its own;
  - **e2e helper:** reads the boxes from the figure's text alternative,
    and agrees with the answer key on 9,000 questions.
- **axe and the 320px reflow check** cover the new figure.
- Production needs a deploy (V39 runs in the pipeline). There's no
  reseed: no stored question changed.

## 2026-11-16 — Grade 1: three addends, properties, counting on, unknowns, tens and composite shapes (v1.68.0)

- **Every grade-1 math standard now has a skill:** the seven that had none
  got one, taking grade 1 from 14 of 21 to 21. These are runtime families
  (`math-1-operations.ts` and `math-1-compose.ts`, migration V40), built to
  `content/specs/math/1/`:
  - `math-1-add-three` (1.OA.A.2): stories with three addends, sums up to
    20, and the equation that shows one;
  - `math-1-add-properties` (1.OA.B.3): turn-around facts, and making a
    ten first;
  - `math-1-subtract-think-add` (1.OA.B.4): subtraction as a missing
    addend, and the addition fact that helps;
  - `math-1-count-on` (1.OA.C.5): counting on and back, and which numbers
    come next;
  - `math-1-find-unknown` (1.OA.D.8): the unknown in any of five places, as
    fill-in;
  - `math-1-subtract-tens` (1.NBT.C.6): multiples of 10, as tens and with
    an addition fact;
  - `math-1-compose-shapes` (1.G.A.2): twelve composite shapes of squares,
    rectangles, triangles and trapezoids. Questions ask what big shape they
    make, which parts a shape is made of, and how many of one kind it has.
- **One true answer for shapes.** A square is a rectangle, and both are
  trapezoids by the inclusive definition, so:
  - those names are never offered against each other;
  - no wrong choice names the parts another true way;
  - "how many" never asks for a kind another part could also be called.
- **Wrong choices come from mistakes:**
  - adding only two of three groups;
  - counting the start number when counting on;
  - answering 4 for 40;
  - true addition facts that don't help.
- **Tests:**
  - judges for all 17 families, which name shapes from their corners
    (square corners, equal and parallel sides). The test's `shapeName` now
    knows trapezoids;
  - the e2e helpers agree with the answer key on 57,000 questions,
    kindergarten composing shapes included;
  - the composite-shape descriptions may say "square corners" without
    counting as naming a square.
- **Measured for later** (`content/specs/math/1/README.md`):
  - 206 of `math-1-add-within-100`'s 306 questions add two two-digit
    numbers, which grade 1 doesn't;
  - `math-1-coins-values` is grade-2 money with no standard tag.
- Production needs a deploy (V40 runs in the pipeline). There's no
  reseed.

## 2026-11-16 — Dependabot's updates merged, and the Python 3.15 bump closed (v1.68.1)

The owner asked for every branch's changes merged, leaving only `main`.
Here's what happened to Dependabot's three open pull requests:

- **#80, nine minor and patch updates.** These are next and
  eslint-config-next 16.4.6, mongodb 7.9, nodemailer 10.5, express-rate-limit,
  google-auth-library, prettier, turbo and @typescript-eslint. They were
  applied here from the PR's `package.json` changes, with `npm install`
  regenerating the lockfile. That way they went through the full local
  Playwright suite before this commit, which a GitHub merge would have
  skipped.
- **#81, ajv 6 to 8, for the API's content checks.** ajv 8 needed three
  code changes:
  - it's a named import (`import { Ajv } from 'ajv'`);
  - an error's `dataPath` is now `instancePath`;
  - the base validator compiles as `ajv.compile<any>`, because ajv 8's
    validators narrow their argument's type.

  The rest of the workspace (eslint) keeps ajv 6.
- **#79, Python 3.12 to 3.15 for the adaptive engine, closed instead.**
  numpy 2.2.1 has no 3.15 wheels, so the engine image failed to build.
  Making it work would also mean upgrading numpy, scipy, pydantic and
  fastapi, a production runtime change. The owner chose to stay on 3.12,
  which has security support until 2028. Dependabot was told to ignore
  3.15.

## 2026-11-16 — Grade 2: four addends, why strategies work, two units, line plots (v1.69.0)

- **Four grade-2 standards that had no skill have one,** taking grade 2
  from 21 of 26 to 25. These are runtime families
  (`apps/api/src/families/math-2-batch.ts`, migration V41), built to
  `content/specs/math/2/`:
  - `math-2-add-four` (2.NBT.B.6): three or four two-digit numbers, as
    fill-in and as stories, explained by adding the tens, then the ones;
  - `math-2-explain-strategies` (2.NBT.B.9):
    - which written method adds with tens and ones correctly;
    - why "make a ten first" works;
    - which addition checks a subtraction;
  - `math-2-measure-two-units` (2.MD.A.2): the same thing measured in two
    units. A longer unit takes fewer;
  - `math-2-line-plots` (2.MD.D.9): line plots of lengths in whole inches.
    Questions ask how many at a length, how many in all, the most common
    length, and how many more.
- **Tests:**
  - judges for all 11 families. The unit questions are judged with the
    test's own rough unit lengths, and line plots from their figure, whose
    description is checked against the marks;
  - the e2e helpers agree with the answer key on 33,000 questions. The
    e2e fill-in answers now add up a four-number sum, which the equation
    solver can't.
- **Measured for later** (`content/specs/math/2/README.md`):
  - 65 of `math-2-arrays`' 104 questions go past the standard's 5 rows and
    5 columns;
  - "A eraser" appears in `math-2-measure-length`.
- **Left in grade 2:** only 2.MD.B.6, the number line. It needs the
  `number-line` figure extended past fractions.
- Production needs a deploy (V41 runs in the pipeline). There's no
  reseed.

## 2026-11-16 — Grade 2 number lines; every grade-2 standard has a skill (v1.70.0)

- **`math-2-number-line` (2.MD.B.6, migration V42)** was grade 2's last
  standard with no skill. Grade 2 is now 26 of 26, so every K–2 math
  standard has one. Its runtime families:
  - "What number is at point C?" The point sits on a mark with no
    number under it, so it has to be counted from one;
  - "Start at point A. Jump forward 30. What number do you land on?" Or
    back;
  - "How far is it from point B to point E?"
- **The `number-line` figure takes `unit`.**
  - Set, each mark is worth `unit` and the long marks show their values:
    0 to 20 by ones (numbered every 5), or 0 to 100 by tens (numbered
    every 20, so "80" and "100" don't run together at 320px).
  - Unset, it's the grade-3 fraction line as before. Their questions and
    pins are unchanged, and the component needed no change.
- **Tests:**
  - a whole-number branch of the number-line figure check;
  - a judge that reads each point's value off the figure;
  - the e2e helper reads the marks from the description. It agrees with
    the answer key on 9,000 questions, and on 42,000 across all of
    grade 2's new skills.
- Production needs a deploy (V42 runs in the pipeline). There's no
  reseed.

## 2026-11-16 — eslint 10.15, Playwright 1.65.1 and postcss 8.5.33, from Dependabot (v1.70.1)

While v1.68.1 was in its suite run, Dependabot replaced #80 with #82: the
same group plus two newer releases, eslint 10.15.0 and @playwright/test
1.65.1. After v1.68.1 landed, it rebuilt the group again as #83: those two
plus postcss 8.5.33. All three are applied here, with `npm install` updating
the lockfile; nothing was added or removed. They went through the full local
suite like the rest. #81 (ajv 8) closed itself once main had ajv 8.20.0.

- **eslint 10.15.0** moves eslint and `@eslint/config-array` onto minimatch
  11, clearing their part of Dependabot alert #147 (minimatch before 11.0.1).
- **Still on minimatch 10.2.6:** `@typescript-eslint/typescript-estree` and
  `@stryker-mutator/core`. Both pin `^10.2` or `~10.2`, so the alert stays
  open until they release. Both are dev-only and only ever see this repo's
  own glob patterns.
- **Playwright 1.65.1 needs Chromium build 1255**, where 1.65.0 used 1254.
  The first suite run after the bump failed all 280 desktop tests in 0 ms
  ("Executable doesn't exist"). `scripts/e2e-full.sh` now runs
  `npx playwright install chromium webkit` first, which does nothing when
  they're already installed. CI already installs Chromium on every run.
- **postcss 8.5.33** is the copy Tailwind uses. Next keeps its own pinned
  8.5.23, as before.

## 2026-11-16 — Grade 5 coordinate grid: points, graphs and patterns drawn on a grid (v1.71.0)

- **A new figure, `coordinate-grid`,** draws the first quadrant: 10 squares
  on each axis, counting by 1, 2, 3, 4, 5 or 10, with optional axis titles
  and points named P, Q, R, S, T or W. A–D would read like the choice
  letters. Its text alternative gives the number each point lines up with
  on each axis.
- **`math-5-coordinate-grid` (new, migration V43)** puts 5.G.A.1 and
  5.G.A.2 on the grid. `math-5-coordinate-plane` keeps its text-only
  questions. Five runtime families:
  - "What are the coordinates of point Q?";
  - "Which point is at (3, 5)?", with points at the swapped coordinates
    and a gridline off;
  - "Which point is on the y-axis?", with a point on the other axis and
    one a square off each;
  - reading a story's graph: "How tall was the sunflower after 6 weeks, in
    centimeters?", or the other way around;
  - "What does point P show?" → "After 4 weeks, the sunflower was 9
    centimeters tall."
- **`math-5-patterns` (5.OA.B.3)** gets the part of its standard that
  needed a grid. The pairs of matching terms are graphed:
  - how each term of one pattern compares with the other, read from the
    points;
  - "Which point does not?", where one of four points pairs the wrong
    terms or has them swapped.
- **Judging:**
  - **unit tests:** read every point and axis from the figure's data;
  - **e2e helper:** reads the points from the figure's text alternative,
    and agrees with the answer key on 15,000 questions.
- **axe and the 320px reflow check** cover the new figure.
- Production needs a deploy (V43 runs in the pipeline). There's no reseed:
  no stored question changed.

## 2026-11-17 — Grade 6 computation and expressions: seven skills for nine standards (v1.72.0)

- **Grade 6 goes from 11 of 29 standards with a skill to 20.** Seven new
  skills (migration V44) cover the nine standards that need no figure of
  their own. They are runtime families (`math-6-number-system.ts` and
  `math-6-expressions.ts`), built to new specs in `content/specs/math/6/`
  (`NS.md`, `EE.md` and a grade README with the plan for the other nine
  standards):
  - `math-6-long-division` (6.NS.B.2): five-digit dividends, a 0 in the
    quotient, and stories that say what the remainder means. The
    explanation walks the algorithm step by step;
  - `math-6-decimal-operations` (6.NS.B.3): all four operations, with
    wrong options from lining up the last digits and misplacing the point;
  - `math-6-gcf-lcm` (6.NS.B.4): greatest common factors, least common
    multiples, 36 + 8 = 4(9 + 2), and gift-bag and blinking-light stories;
  - `math-6-variable-expressions` (6.EE.A.2, B.6): words and stories to
    expressions, naming the parts, and evaluating, with V = s³, A = 6s² and
    P = 2l + 2w;
  - `math-6-equivalent-expressions` (6.EE.A.3–4): distributing, factoring
    out the greatest common factor, combining like terms, and a multi-select
    "which are equivalent";
  - `math-6-inequalities` (6.EE.B.8): writing x > c or x < c for a
    condition, and which numbers are solutions;
  - `math-6-dependent-variables` (6.EE.C.9): which variable depends on
    which, and the equation from a story, a table or a graph on the
    coordinate grid.
- **Judging:**
  - **unit tests:** read each expression with their own small parser and
    compare values at several points, decimals exactly as whole numbers of
    their smallest place;
  - **e2e helper:** does the same from the screen, and agrees with the
    answer key on 50,000 questions.
- `gridFigure` in `math-5-coordinate-grid.ts` is exported for grade 6's
  graph family; grade 5's output is unchanged.
- Production needs a deploy (V44 runs in the pipeline). There's no reseed.

## 2026-11-17 — Grade 7: rates with fractions, rational numbers, multi-step problems, scale drawings, area and volume (v1.73.0)

Grade 7 had a skill for 10 of its 24 standards. This adds five more, built
from new item specs (`content/specs/math/7/`) as runtime families
(`math-7-number-measure.ts`, 17 families). Migration V45 creates the
skills.

- **`math-7-unit-rates-fractions` (7.RP.A.1):**
  - unit rates as complex fractions ("1/2 mile in each 1/4 hour"), the
    standard's own example;
  - which of two people is faster, where a choice can name the right person
    with the wrong speed;
  - price per pound for a fraction of a pound.
- **`math-7-rational-word-problems` (7.NS.A.3):** temperatures, a diver's
  elevation and an overdrawn bank balance that rise and fall, repeated
  changes, and a steady fall shared equally. Answers are signed decimals or
  money, written with "−".
- **`math-7-multi-step-rational` (7.EE.B.3):**
  - the standard's two examples, a raise and centering a towel bar, with the
    bar's gap in eighths of an inch;
  - a best-estimate family: the answer is within 15% of the exact product and
    every wrong choice at least 40% away;
  - a fraction, then a percent of the rest.
- **`math-7-scale-drawings` (7.G.A.1):** actual lengths, drawing lengths,
  actual areas (scaled by the square of the scale), and redrawing at a new
  scale.
- **`math-7-area-volume-surface` (7.G.B.6):** a rectangle with a triangle or a
  hole, triangular and trapezoid prisms, and boxes' surface area.

Every family is multiple choice, so no one has to type a fraction, a "−" or
a dollar sign. Wrong choices come from named mistakes: multiplying the two
fractions, a fall added, a percent added as dollars, a scale applied once to
an area, a triangle's ½ left out.

**Tests.** The family tests judge each item from its prompt alone, with their
own parser for signed decimals, fractions, mixed numbers and money. The e2e
judge is written separately again. Run offline over 3,000 seeds of each
family, it picked exactly the right choice for all 51,000 questions. One
mistake was found while building: a 4 × 6 × 12 box has a volume and a
surface area of 288, so the volume couldn't be a wrong choice there. Such
boxes are never used.

- **Coverage:** grade 7 math 15 of 24 standards (was 10); math 193 of 229 with grade 6's v1.72.0. The geometry
  (7.G.A.2–3, 7.G.B.5) and statistics (7.SP) batches are next.
- Production needs a deploy, which runs the migration. There's no reseed.

## 2026-11-17 — Grade 7 geometry: triangles from three measures, cross-sections, angle relationships (v1.74.0)

Three more grade-7 standards get skills, built from a new item spec
(`content/specs/math/7/G.md`) as runtime families (`math-7-geometry.ts`,
11 families). Migration V46 creates the skills.

- **`math-7-construct-triangles` (7.G.A.2):**
  - whether three sides make one triangle or none, including sides that add
    up exactly and lie flat;
  - whether three angles make many triangles (the same shape in different
    sizes) or none;
  - a possible third side;
  - which set of lengths makes a triangle.
- **`math-7-cross-sections` (7.G.A.3):** a slice of a box parallel to its
  base, front or end, and a slice of a rectangular pyramid halfway up or
  straight down through its top point, by shape and size.
- **`math-7-angle-relationships` (7.G.B.5):**
  - adjacent angles that fill a straight line or a right angle;
  - two lines crossing, with x opposite the known angle or next to it;
  - "Which equation can you use to find x?", where one angle is marked with
    an expression such as 3x + 10;
  - solving for x.

**The angle figure's new `full` option** draws two lines crossing, with the
vertex in the middle and rays all the way round. An unknown can now be labeled
with an expression, which is set further out from the vertex so it fits. The
figure check in the family tests accepts both, and requires the angle across
0° to be at least 25° too.

**Found by the tests while building:** a 45° angle made two equation choices
right. In a right angle split 45° and 45°, "3x = 45" solves to the same x as
"3x + 45 = 90". The same happens where lines cross at 45°. Angles marked with
an expression are never 45° or 90°.

The family tests and the e2e judge each work the unknown out from how the
angles are related. They then check that it matches the drawing, and solve
each equation choice with a small linear solver of their own. Offline over
3,000 seeds of every grade-7 family, the e2e judge picked exactly the right
choice for all 84,000 questions.

- **Coverage:** grade 7 math 18 of 24. Statistics (7.SP) is the last batch.
- Production needs a deploy, which runs the migration. There's no reseed.

## 2026-11-17 — Grade 6 coordinate plane, polygons and fractional volume (v1.75.0)

- **The coordinate-grid figure reaches all four quadrants.**
  - An axis can start below 0 (`from`). The axes are then drawn inside the
    grid, with numbers along them, every other one past 10 squares.
  - `polygon` joins the points in order, closing the shape.
  - First-quadrant figures and grade 5's questions are unchanged.
- **Grade 6 goes from 20 of 29 standards with a skill to 23.** Three new
  skills (migration V47, `math-6-geometry.ts`), built to specs in
  `content/specs/math/6/NS.md` and a new `G.md`:
  - `math-6-coordinate-plane` (6.NS.C.8): reading and finding points in
    all four quadrants, and distances between points that share a
    coordinate, plain or in a story (a map, a diver and a bird either side
    of a lake's surface, an elevator below ground);
  - `math-6-polygons-coordinates` (6.G.A.3): side lengths, perimeters and
    areas of rectangles and right triangles drawn from their corners, and a
    rectangle's missing corner;
  - `math-6-volume-fractions` (6.G.A.2): a box packed with 1/2, 1/3 or
    1/4 cubes on the cubes figure, length × width × height, and
    base × height, with fractional edges.
- **Readable drawings.** Points stay off the axis numbers and away from the
  edges, and shapes are at least 3 units across. The family tests check
  this for every four-quadrant figure.
- **Judging:**
  - **unit tests:** read every point from the figure's data, and multiply
    the sizes in the prompt as fractions;
  - **e2e helper:** reads the points from the figure's text alternative,
    minus signs included, and agrees with the answer key on 60,000
    questions, grade 5's grid included.
- **axe and the 320px reflow check** cover the four-quadrant grid and the
  polygons.
- Production needs a deploy (V47 runs in the pipeline). There's no reseed.

## 2026-11-17 — Grade 7 statistics and probability; every grade-7 standard has a skill (v1.76.0)

The last six grade-7 standards get skills, built from a new item spec
(`content/specs/math/7/SP.md`) as runtime families (`math-7-statistics.ts`,
12 families). Migration V48 creates the skills. The data are given in words,
so no figure is needed. 7.SP.B.3's two dot plots are described by their means
and mean absolute deviations, as the standard's own example does.

- **`math-7-sampling` (7.SP.A.1):** which sample represents a whole group
  (chosen at random, against a club, the first to arrive, or volunteers), and
  why a sample of people who care about the topic leans one way.
- **`math-7-sample-inferences` (7.SP.A.2):** scaling a random sample up to a
  population, and, from four samples, the range an estimate is likely to fall
  in.
- **`math-7-distribution-overlap` (7.SP.B.3):** the difference in means as a
  multiple of the mean absolute deviation, and which of three pairs overlaps
  least. In at least half of these items, the pair with the biggest
  difference in means isn't the answer, so the spread has to be used.
- **`math-7-compare-samples` (7.SP.B.4):** two samples of five, compared by
  mean and by range.
- **`math-7-relative-frequency` (7.SP.C.6):** predicting a count from a
  probability (number cubes, coins, spinners) or from data so far.
- **`math-7-compound-events` (7.SP.C.8):** counting the outcomes of two
  stages, and the probability of a compound event, including sums of two
  number cubes.

The answer choices were written so that the right one never stands out by
its length or by an absolute word. The family tests' answer-cue check holds
for every seed.

**Tests.** The family tests and the e2e judge each work answers out from the
words. They list and count outcomes, compute means and ranges from the data,
and read a sample as random only if it was chosen at random from everyone.
Offline over 3,000 seeds of all 40 grade-7 families, the e2e judge picked
exactly the right choice for all 120,000 questions.

- **Coverage:** grade 7 math 24 of 24 standards; math 205 of 229 (90%), with grade 6's v1.75.0.
- Production needs a deploy, which runs the migration. There's no reseed.

## 2026-11-17 — Grade 8: irrational numbers, roots and scientific notation (v1.77.0)

Grade 8 had a skill for 10 of its 28 standards. This adds four more, built
from new item specs (`content/specs/math/8/`) as runtime families
(`math-8-roots-powers.ts`, 14 families). Migration V49 creates the skills.

- **`math-8-irrational-estimates` (8.NS.A.2):**
  - which two whole numbers a square root lies between;
  - a root to the nearest tenth, never a close call, with the explanation
    squaring the tenths and the halfway point;
  - the greatest or least of four numbers such as √50, 7.2, 22/3 and π + 4,
    all between the same two whole numbers.
- **`math-8-roots` (8.EE.A.2):**
  - x² = p with both roots;
  - x³ = p, and a cube's edge from its volume, in whole numbers, fractions
    and decimals;
  - evaluating √144 + ∛27;
  - which root is irrational.
- **`math-8-scientific-estimates` (8.EE.A.3):** the best single-digit
  estimate of a very large or very small number, and how many times as large
  one is as another (populations, sand grains and bacteria, hairs and
  viruses).
- **`math-8-scientific-operations` (8.EE.A.4):** multiplying, dividing and
  adding in scientific notation, renormalized as needed; converting meters
  to millimeters and kilometers to meters; reading a calculator's "4.2E7".

Numbers in scientific notation are kept as a whole-number mantissa and a
power of 10, so every answer is exact. Every choice is normalized, so no
wrong choice is the right value written another way.

**Tests.** Two fixes came out of building it:
- The decimal cube roots' first wrong choices didn't terminate
  (0.0208333…), so decimals now use only mistakes that do.
- "x³ = p" made only 20 distinct questions until fractions, decimals and the
  cube-edge form were added.

The family tests and the e2e judge each read the superscripts back and
recompute every answer. Offline over 3,000 seeds of each family, the e2e
judge picked exactly the right choice for all 42,000 questions.

- **Coverage:** grade 8 math 14 of 28; math 209 of 229 (91%).
- Production needs a deploy, which runs the migration. There's no reseed.

## 2026-11-18 — Grade 6 statistics: dot plots, histograms and box plots (v1.78.0)

- **Two new figures, and dot plots:**
  - `histogram`: touching bars over equal whole-number intervals, each
    labelled "10–19" under its bar, on a count scale;
  - `box-plot`: a box and whiskers over a number line, each of the five
    values on a numbered mark, with a faint guide down to it;
  - `line-plot` with `dots` draws dots instead of Xs, for a dot plot. Other
    line plots are unchanged.
- **Grade 6 goes from 23 of 29 standards with a skill to 28.** Three new
  skills (migration V50, `math-6-statistics.ts`), built to a new spec,
  `content/specs/math/6/SP.md`:
  - `math-6-statistical-questions` (6.SP.A.1, A.3):
    - telling a statistical question from one with a single answer, from 34
      pairs about the same thing ("How much do the apples in this basket
      weigh?" and "How much does this basket of apples weigh?");
    - what a mean, median, range, interquartile range or mean absolute
      deviation tells you;
  - `math-6-data-displays` (6.SP.A.2, B.4): reading dot plots, histograms
    and box plots, outliers, and about what percent of the data lies
    between two of a box plot's five numbers;
  - `math-6-data-summaries` (6.SP.B.5): the mean, median, mean absolute
    deviation and interquartile range of a list, and whether the mean or
    the median better describes data with an outlier.
- **Judging:**
  - **unit tests:** read the data from the figure or the prompt's list. They
    find quartiles and outliers on their own, and judge statistical
    questions from their own list;
  - **e2e helper:** reads the same from the figure's text alternative and
    agrees with the answer key on 162,000 grade-6 questions.
- **axe and the 320px reflow check** cover the data-displays skill.
- 6.G.A.4 (nets) is the one grade-6 standard left without a skill.
- Production needs a deploy (V50 runs in the pipeline). There's no reseed.

## 2026-11-18 — Grade 8: linear functions, volume of round solids, lines of fit and two-way tables (v1.79.0)

Five more grade-8 standards get skills, built from a new item spec
(`content/specs/math/8/F-G-SP.md`) as runtime families
(`math-8-functions-data.ts`, 18 families). Migration V51 creates the skills.

- **`math-8-linear-functions` (8.F.A.3):**
  - which equation is linear, or isn't, where y = 3(x + 2) is linear and
    y = x(x + 3) isn't;
  - which list of (x, y) pairs could come from a linear function, including
    y going up evenly while x jumps 1, 2, 4, 8;
  - the slope and y-intercept of y = mx + b, y = 7 − 2x and y = 3(x + 2).
- **`math-8-linear-models` (8.F.B.4):**
  - the equation through two points;
  - the equation for a story, some going up and some going down (a pool
    draining, a candle burning);
  - the rate of change and initial value from a table whose x goes up by 2
    or 3;
  - what each number in C = 4h + 6 means.
- **`math-8-cylinders-cones-spheres` (8.G.C.9):**
  - volumes of cylinders, cones, spheres and half-spheres, from a radius or
    a diameter, in terms of π or using 3.14;
  - a cylinder's or cone's height from its volume;
  - how much a cone holds next to a cylinder of the same radius and height
    (a third), and a sphere next to the cylinder it just fits in
    (two-thirds).
- **`math-8-line-of-fit` (8.SP.A.3):** predictions from a line of fit, what
  its slope and intercept mean, and the difference between two predictions.
  The five situations include two that go down: ticket prices and hot
  chocolate on warm days.
- **`math-8-two-way-tables` (8.SP.A.4):**
  - completing a two-way table;
  - the percent within a row;
  - whether two things are associated. That means comparing row percents,
    not counts: rows of 10 and 25 with 4 and 10 "yes" show no association.

**Tests.** The family tests read each equation with a small evaluator of
their own, then check linearity at five points and each choice against the
prompt's points or story. Offline over 3,000 seeds of every grade-8 family,
the e2e judge picked exactly the right choice for all 96,000 questions. That
run also found a bug in the judge itself: it read "A taxi ride costs" as a
falling story.

- **Coverage:** grade 8 math 19 of 28; math 219 of 229 (96%), with grade 6's v1.78.0.
- Production needs a deploy, which runs the migration. There's no reseed.

## 2026-11-18 — Grade 8 transformations, congruence, similarity and distance (v1.80.0)

- **The coordinate-grid figure can show a shape and its image.**
  - `image` is a second polygon, drawn dashed, with its corners named with
    primes: P′ is the image of P.
  - `path` joins the points in order without closing, for graphs of
    stories (mindmesh-51's 8.F.B.5 batch will use it). `gridPath()` makes
    one.
  - Shapes are now drawn under the axis numbers, so a shape crossing an
    axis no longer fades its numbers.
- **Grade 8: five more standards get a skill.** Three new skills (migration
  V52, `math-8-geometry.ts`), built to a new spec,
  `content/specs/math/8/G.md`:
  - `math-8-transformations` (8.G.A.1, A.3):
    - where a translation, reflection, rotation or dilation takes a point;
    - which coordinate rule maps a triangle onto its image;
    - what a move must keep the same;
  - `math-8-congruence-similarity` (8.G.A.2, A.4):
    - which sequence of a flip or turn and a slide maps one triangle onto
      another;
    - whether two rectangles or right triangles are congruent, similar or
      neither;
    - a dilation's scale factor;
  - `math-8-distance-coordinates` (8.G.B.8): the distance between two
    points with the Pythagorean Theorem, on a grid or a map, and between
    which two whole numbers it lies.
- **Judging:**
  - **unit tests:** apply each move, in words or as a rule, to the corners
    in the figure's data, and compare the result with the image's corners;
  - **e2e helper:** does the same from the figure's text alternative and
    agrees with the answer key on 27,000 questions.
- **axe and the 320px reflow check** cover the two-shape grid.
- Production needs a deploy (V52 runs in the pipeline). There's no reseed.

## 2026-11-18 — Grade 8: parallel lines, angles of triangles, the Pythagorean proof and slope triangles (v1.81.0)

Three more grade-8 standards get skills, built from a new item spec
(`content/specs/math/8/G-EE.md`) as runtime families
(`math-8-angles-proof-slope.ts`, 11 families). Migration V53 creates the
four skills. 8.G.A.5 has two skills, so one of them draws a figure on every
question.

- **`math-8-parallel-lines` (8.G.A.5):** two parallel lines crossed by a
  transversal, drawn by a new figure.
  - **Find x:** vertical angles, a linear pair, corresponding, alternate
    interior, alternate exterior and same-side interior angles. Each kind is
    as likely as any other.
  - **Solve:** the unknown angle is marked with an expression such as
    3x + 5.
- **`math-8-triangle-angles` (8.G.A.5):**
  - the third angle, including isosceles triangles both ways round;
  - an exterior angle as the sum of the two opposite interior angles, both
    ways round;
  - the angle-angle test for similar triangles. The right choice lists all
    the angles. The wrong ones say one equal angle is enough, or that
    similar triangles must be the same size.
- **`math-8-pythagorean-proof` (8.G.B.6):**
  - the area proof: a square with sides a + b split into four copies of a
    right triangle and a tilted square, drawn on the polygons figure;
  - the converse: is a triangle with these sides a right triangle? The wrong
    choices use a shorter side as the hypotenuse, or add the sides instead
    of their squares;
  - which set of lengths makes, or doesn't make, a right triangle.
- **`math-8-slope-triangles` (8.EE.B.6):**
  - another slope triangle's rise, where adding instead of scaling is the
    first wrong choice;
  - y = mx through the origin;
  - y = mx + b from where a line crosses the y-axis and a slope triangle.

**The `transversal` figure** draws two parallel lines, marked with matching
arrows, crossed by a slanted line. Each crossing can carry an angle in any
of its four corners. The figure tests check that each given angle matches
the slant and that the description names every mark. The skill joins the
accessibility scan.

**Tests.** The family tests work every answer out from the figure or the
prompt. For the area proof they also check that the drawing's five parts
have the areas the prompt implies. Offline over 3,000 seeds of every
grade-8 family, the e2e judge picked exactly the right choice for all
129,000 questions; for the parallel lines it reads the description alone.

- **Coverage:** grade 8 math 27 of 28; math 227 of 229 (99%), with grade 8's v1.80.0. The two left are 6.G.A.4 (nets) and 8.F.B.5 (describing graphs), which uses v1.80.0's open path.
- Production needs a deploy, which runs the migration. There's no reseed.

## 2026-11-18 — Grade 8: describing graphs; every grade-8 math standard has a skill (v1.82.0)

8.F.B.5, the last grade-8 standard without a skill, gets one: `math-8-describe-graphs`. It's built from a new item spec
(`content/specs/math/8/F-B-5.md`) as runtime families
(`math-8-describe-graphs.ts`, 3 families) and created by migration V54.

Every question draws a graph of a situation on the coordinate grid's open
path from v1.80.0. Each graph has four straight parts through P, Q, R, S and
T, each going up, staying level or going down. The situations are a bike
ride's distance from home, the water in a tank, a drone's height and the
temperature in a greenhouse.

- **Which part:** where the graph stays the same, where it goes down, or
  where it rises fastest. Exactly one part fits, and the fastest rise is at
  least 1½ times as steep as the next.
- **Describe the graph:** "The water in the tank increases, then stays the
  same, then decreases, then stays the same." The wrong choices read the
  parts backwards, swap up and down, or swap two parts.
- **How long:** how long the level part lasts. The wrong choices are the time
  it ends, the time it starts, and its height.

No two parts in a row go the same way. No part rises at exactly 45°, because
a point's letter sits up and to its right and the line would run through it.

**Tests.** The family tests read every graph from the figure's points. Offline
over 3,000 seeds of every grade-8 family, the e2e judge, which reads the
points from the description, picked exactly the right choice for all 138,000
questions. The skill joins the accessibility scan.

- **Coverage:** grade 8 math 28 of 28; math 228 of 229. The last, 6.G.A.4
  (nets), comes in v1.83.0.
- Production needs a deploy, which runs the migration. There's no reseed.

## 2026-11-18 — Grade 6 nets and surface area; every math standard has a skill (v1.83.0)

- **A new `net` figure.** It draws a solid's faces, rectangles and
  triangles, touching on a light grid of unit squares, shaded in turn so the
  fold lines show. Its text alternative lists every face as drawn.
- **6.G.A.4, the last math standard without a skill**, gets
  `math-6-nets-surface-area` (migration V55, `math-6-nets.ts`), built to
  `content/specs/math/6/G.md`:
  - which solid a net folds into: a rectangular prism, a cube, a 3-4-5
    triangular prism or a square pyramid;
  - surface area from the net;
  - surface area of boxes in stories, with or without a top: wrapping
    paper, cardboard, paint, wood and glass.
- **The family tests check that every net folds:**
  - the sides are in one strip;
  - the ends are on opposite sides of it, each on a face of the right
    width;
  - a prism's right angles are on the edge between the faces as wide as
    its legs;
  - a pyramid's triangles are all the same height, and taller than half
    the base.

  Two deliberate breaks in the generator each made the check fail.
- **e2e:** the helper reads the faces from the text alternative and agrees
  with the answer key on 15,000 questions. axe and the 320px reflow check
  scan the nets skill. It has its own scan, since its box stories have no
  figure.
- Production needs a deploy (V55 runs in the pipeline). There's no reseed.

## 2026-11-22 — Clear Dependabot alert #147, minimatch (v1.83.1)

- **The alert:** minimatch below 11.0.1 can be made to spend a long time on
  crafted glob patterns. It's a development dependency only: nothing in the
  API or the web app uses it at runtime. Two packages brought in 10.2.6:
  - typescript-eslint, through eslint-config-next. Its 8.73.0 release uses
    minimatch 11, so the lockfile now takes it (from 8.70.0);
  - `@stryker-mutator/core` 10.1.1, the latest, which pins `~10.2.4`. A
    root `overrides` entry gives it minimatch `^11.0.1`. Stryker only calls
    `minimatch()` and `Minimatch` with the `dot` option, which minimatch 11
    keeps. Remove the override once Stryker allows 11 itself.
- No minimatch from 7 up to 11.0.1 remains (`npm ls minimatch`).
- The lockfile's copy of the web package's version catches up from 1.71.0
  to 1.83.0.

## 2026-11-23 — Kindergarten ELA: language and reading short sentences (v1.84.0)

The owner chose ELA Language and RF next, after math. Kindergarten's six
uncovered standards each get a skill (migration V56), built to
`content/specs/ela/K/L.md` and `RF.md`:

| Skill | Standard | Items |
|---|---|---|
| `ela-K-grammar-words`: nouns and verbs, -s and -es plurals, question words, prepositions, whole sentences | L.K.1 | 72 |
| `ela-K-capitals-punctuation`: capitals for the first word and I, end marks, short-vowel and ending letters, spelling picture words | L.K.2 | 64 |
| `ela-K-word-meanings`: words with two meanings (duck, bat, bark…), and -s, -ed, re-, un-, pre-, -ful, -less | L.K.4 | 61 |
| `ela-K-word-sorting`: categories, opposites, real-life connections, shades of meaning (tiptoe, walk, stomp) | L.K.5 | 70 |
| `ela-K-everyday-words`: home, body, feelings, weather, school, helpers, story words, manners | L.K.6 | 62 |
| `ela-K-reading-sentences`: short texts of sight words and sound-it-out words; picture match, details, does it make sense, order, signs and labels | RF.K.4 | 60 |

- **Hand-written items**, the convention agreed with the grade 4–8 work: each
  carries its sub-standard (e.g. L.K.1.C), its DOK, a hint and provenance.
  Every skill has at least 60 items, at least 25% easy and 25% hard, and
  uses matching, ordering, multi-select or one-letter fill-in where the
  standard fits them.
- **Built for five-year-olds:** short sentences, pictures that show in rows
  under the words, and picture-only choices where reading the word on the
  tile would give the answer away. Spelling items show the picture, never the
  word. Words starting with a /k/ sound are left out of spelling, since
  "kat" is a fair phonetic spelling at this age.
- **Checks:** `db:verify` passes with no errors, no answer cues and no change
  to the skipped list. The only warnings are reading levels: an adult or
  Read aloud reads kindergarten prompts. Answers are spread evenly across
  A–D.
- **Coverage:** ELA kindergarten 9 of 41 standards (was 3).
- Production needs a deploy, which runs V56, and then a reseed, since the
  items are stored questions.

## 2026-11-24 — Grade 4 ELA: grammar, conventions, word choice, figurative language, vocabulary, phonics and fluency (v1.85.0)

Every grade-4 ELA language and foundational-skills standard without a skill
now has one. There are seven new skills, created by migration V57, and their
430 questions are hand-written items in `content/items/ela/4/`. Each is built
from an item spec in `content/specs/ela/4/` (`L.md` and `RF.md`):

| Skill | Standard | Items |
|---|---|---|
| `ela-4-grammar-usage` | L.4.1: relative pronouns, progressive tenses, helping verbs, adjective order, prepositional phrases, fragments and run-ons, confused words | 65 |
| `ela-4-capitalization-punctuation` | L.4.2: capitals, speech and quotations, commas in compound sentences, spelling | 63 |
| `ela-4-word-choice` | L.4.3: precise words, punctuation for effect, formal and informal English | 60 |
| `ela-4-figurative-language` | L.4.5: similes and metaphors, idioms, adages and proverbs, synonyms, antonyms and shades of meaning | 60 |
| `ela-4-academic-vocabulary` | L.4.6: words for precise actions and feelings, science and social studies words, school words | 61 |
| `ela-4-decoding-multisyllable` | RF.4.3: syllables, word parts, letter sounds | 61 |
| `ela-4-reading-accuracy` | RF.4.4: using context to catch misreadings, reading with a purpose, reading with expression | 60 |

- **Mix:** each skill has at least 60 items, at least a quarter easy and a
  quarter hard, and at least two thirds at DOK 2 or above. About a quarter
  are ordering, matching, multi-select, fill-in or true/false.
- **Tags:** every item carries its sub-standard (e.g.
  `CCSS.ELA-LITERACY.L.4.1.A`), a DOK level, a hint and provenance
  (hand-written, AI-assisted, not yet reviewed).
- **One right answer:**
  - a "who" item never offers "that," which is also correct for people;
  - a "precise word" item says what the word must show;
  - multi-select capital-letter choices are written in lowercase, so the
    capitals don't give the answer away.
- **Checks:** `db:verify` finds no errors, no answer cues and no
  near-duplicates. Correct answers are spread evenly over the four
  positions in every skill.
- **Reading level:** 74 items get Flesch-Kincaid warnings, most because the
  prompt names the skill ("uses capital letters correctly").
- **Coverage:** grade 4 ELA goes from 8 to 15 of 43 standards. The app
  can't hear a student read, so RF.4.4's oral reading (B) is covered only
  by questions on the cues a reader uses.
- **Production:** needs a deploy (V57) and then a reseed, since the items
  live in MongoDB.

## 2026-11-24 — Grade 1 ELA: sentences, sounds, reading for meaning and word work (v1.86.0)

Grade 1's six uncovered standards each get a skill (migration V58), built
to `content/specs/ela/1/L.md` and `RF.md`:

| Skill | Standard | Items |
|---|---|---|
| `ela-1-sentence-features`: first words, end marks, counting words and sentences, run-together sentences | RF.1.1 | 60 |
| `ela-1-sounds-in-words`: long and short vowels, blending, first, middle and last sounds, counting sounds | RF.1.2 | 60 |
| `ela-1-reading-for-meaning`: short texts, what happens next, fixing a misread word, look-alike words, order | RF.1.4 | 60 |
| `ela-1-word-meanings`: context clues, un-, re-, -ful, -less, -er, -ly, root words and their -s, -ed, -ing forms | L.1.4 | 62 |
| `ela-1-word-relationships`: sorting, defining by group and what's different, real-life connections, look/peek/glance/stare/glare, warm/hot/boiling | L.1.5 | 61 |
| `ela-1-conjunctions`: because, so, and, but, or, before, after, when | L.1.6 | 63 |

- **Sounds are written between slashes**, one per sound (/sh/ /i/ /p/), and
  the items focus on where letters and sounds don't match one to one: ship
  has 4 letters and 3 sounds, and frog has a sound fog doesn't.
- **Joining-word items offer only one word that works.** "And" fits loosely
  in most sentences, so it isn't a wrong choice where it could be read as
  right; the same goes for "after" where "before" is the answer.
- **Counting sentences** includes the traps grade 1 readers meet: names and
  "I" have capitals mid-sentence, a comma doesn't end a sentence, and the
  period in "Mr." doesn't either.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 1 ELA goes from 4 to 10 of 41 standards.
- **Production:** needs a deploy (V58) and then a reseed.

## 2026-11-24 — Grade 5 ELA: grammar, commas and titles, sentence style, figurative language, transitions, phonics and fluency (v1.87.0)

Every grade-5 ELA language and foundational-skills standard without a skill
now has one. There are seven new skills, created by migration V59, and their
426 questions are hand-written items in `content/items/ela/5/`. Each is built
from an item spec in `content/specs/ela/5/` (`L.md` and `RF.md`):

| Skill | Standard | Items |
|---|---|---|
| `ela-5-grammar-usage` | L.5.1: what conjunctions, prepositions and interjections do; perfect tenses; tense for time and conditions; tense shifts; either/or and neither/nor | 60 |
| `ela-5-punctuation-spelling` | L.5.2: commas in a series, after an introductory part, with yes, no, tag questions and names; titles; spelling | 60 |
| `ela-5-sentence-style` | L.5.3: combining, shortening and expanding sentences; dialects, British English, registers and old-fashioned English in stories and poems | 60 |
| `ela-5-figurative-language` | L.5.5: similes, metaphors and personification in context; idioms, adages and proverbs; synonyms, antonyms and homographs | 63 |
| `ela-5-academic-vocabulary` | L.5.6: transition words for contrast, addition, result and example; grade-5 science and U.S. history words | 60 |
| `ela-5-decoding-multisyllable` | RF.5.3: syllables and moving stress, Greek and Latin word parts, harder letter patterns | 63 |
| `ela-5-reading-accuracy` | RF.5.4: look-alike words, words with two pronunciations, reading with a purpose and with expression | 60 |

- **Mix:** each skill has at least 60 items, at least a quarter easy and a
  quarter hard, and at least two thirds at DOK 2 or above. Every item carries
  its sub-standard, a DOK level, a hint and provenance.
- **One right answer:**
  - no tense item offers a second form that its time clue also allows;
  - no series item offers the same list with and without the serial comma;
  - no transition item offers two words with the same logic.
- **Kinds of English:** dialect items explain that a dialect is a full way
  of speaking with its own rules, not a mistake.
- **Checks:** five first-draft prompts repeated grade-4 prompts word for
  word. The content loader caught them, and they were reworded.
  `db:verify` now finds no errors, no answer cues and no near-duplicates.
  Reading-level warnings: 52 items.
- **Coverage:** grade 5 ELA goes from 7 to 14 of 43 standards.
- **Production:** needs a deploy (V59) and then a reseed.

## 2026-11-24 — Grade 2 ELA: phonics, reading for meaning, formal English and describing words (v1.88.0)

Grade 2's five uncovered standards each get a skill (migration V60), built
to `content/specs/ela/2/L.md` and `RF.md`:

| Skill | Standard | Items |
|---|---|---|
| `ela-2-phonics`: vowel teams, long and short vowels, syllables, prefix–base–suffix, ea/ow/oo/c/g sounds, said and friend | RF.2.3 | 60 |
| `ela-2-reading-for-meaning`: who, what, where and why in short texts, what a text is for, fixing a misread word | RF.2.4 | 63 |
| `ela-2-formal-informal`: formal or informal, who you'd say it to, making it formal, kids–children word pairs | L.2.3 | 60 |
| `ela-2-shades-of-meaning`: describing foods, places and things, toss/throw/hurl, thin/slender/scrawny | L.2.5 | 63 |
| `ela-2-describing-words`: exact adjectives, adverbs that tell how, when and where, adjective or adverb, -ly words | L.2.6 | 60 |

- **Informal English isn't treated as wrong.** The explanations say it's
  right for friends and family, and wrong options come from the real
  misconceptions: that formal means long or uses big words, and that rude
  means informal.
- **Phonics distractors come from how grade 2 readers misread:** a vowel
  team read as two sounds, a syllable split inside a vowel team or digraph,
  and letters that only look like a prefix, such as the un in "uncle".
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 2 ELA goes from 5 to 10 of 40 standards.
- **Production:** needs a deploy (V60) and then a reseed.

## 2026-11-24 — Grade 6 ELA: pronouns, punctuating extra information, style and tone, word-meaning strategies, academic words (v1.89.0)

Every grade-6 ELA language standard without a skill now has one. There are
five new skills, created by migration V61, and their 303 questions are
hand-written items in `content/items/ela/6/`, built from the item spec in
`content/specs/ela/6/L.md`. Grade 6 has no RF standards, and L.6.5 already
had a skill.

| Skill | Standard | Items |
|---|---|---|
| `ela-6-pronouns-usage` | L.6.1: pronoun case, intensive pronouns, shifts in number and person, vague pronouns, nonstandard English | 60 |
| `ela-6-punctuation-spelling` | L.6.2: commas, parentheses and dashes around extra information; spelling | 63 |
| `ela-6-style-tone` | L.6.3: sentence variety; consistent style and tone | 60 |
| `ela-6-word-meaning-strategies` | L.6.4: context, Greek and Latin roots and affixes, dictionary entries and other references, checking a guessed meaning | 60 |
| `ela-6-academic-vocabulary` | L.6.6: school words, science words, ancient-history words, ways to learn key terms | 60 |

- **Mix:** each skill has at least 60 items, at least a quarter easy and a
  quarter hard, and at least two thirds at DOK 2 or above.
- **One right answer:**
  - no item tests number agreement with singular "they," which many style
    guides now accept;
  - comma items about restrictive clauses use nouns there's only one of, or
    clauses that clearly pick one out;
  - tone items sometimes reward the informal choice (an email to a cousin),
    so "most formal" is never automatically right.
- **Dictionary entries:** L.6.4 items print an entry in the prompt and ask
  which meaning fits a sentence.
- **Checks:** one first-draft prompt repeated a grade-4 prompt word for word
  ("Match each science word with its meaning."). The content loader caught
  it, and it was reworded. `db:verify` finds no errors, no answer cues and
  no near-duplicates. Reading-level warnings: 25 items.
- **Coverage:** grade 6 ELA goes from 8 to 13 of 41 standards. With grades
  1, 2 and 5 (V58–V60), ELA goes from 74 to 97 of 373 standards in the
  regenerated `content/standards/COVERAGE.md`.
- **Production:** needs a deploy (V61) and then a reseed.

## 2026-11-24 — Grade 7 ELA: phrases, clauses and modifiers, commas between adjectives, concise language, academic words (v1.90.0)

Every grade-7 ELA language standard without a skill now has one. There are
four new skills, created by migration V62, and their 241 questions are
hand-written items in `content/items/ela/7/`, built from the item spec in
`content/specs/ela/7/L.md`. L.7.4 and L.7.5 already had skills.

| Skill | Standard | Items |
|---|---|---|
| `ela-7-phrases-clauses` | L.7.1: what phrases and clauses do; simple, compound, complex and compound-complex sentences; misplaced and dangling modifiers | 60 |
| `ela-7-commas-spelling` | L.7.2: commas between coordinate adjectives, but not cumulative ones; spelling | 60 |
| `ela-7-concise-language` | L.7.3: precise words; cutting wordiness and redundancy without losing meaning | 61 |
| `ela-7-academic-vocabulary` | L.7.6: argument and reading words, science words, medieval-history words, ways to learn key terms | 60 |

- **Mix:** each skill has at least 60 items, at least a quarter easy and a
  quarter hard, and more than half at DOK 2 or above (65–75%).
- **One right answer:**
  - coordinate-adjective items use only pairs where the switch test and the
    "and" test clearly agree;
  - the "concise but complete" items each include a wrong choice that is
    shortest but drops a needed fact, so the shortest choice is not
    automatically right.
- **One allowed cue:** "compound-complex sentence" is naturally the longest
  choice in one sentence-type item, so that item carries
  `allowedCues: ["longest-correct"]`.
- **Checks:** two first-draft prompts repeated grade-4 prompts word for word.
  The content loader caught them, and they were reworded. `db:verify` finds
  no errors, no answer cues and no near-duplicates. Reading-level warnings:
  25 items.
- **Coverage:** grade 7 ELA goes from 11 to 15 of 41 standards.
- **Production:** needs a deploy (V62) and then a reseed.

## 2026-11-24 — Grade 8 ELA: verbals, voice and mood, pauses and omissions, voice and mood for effect, word-meaning strategies, academic words (v1.91.0)

Every grade-8 ELA language standard without a skill now has one. There are
five new skills, created by migration V63, and their 302 questions are
hand-written items in `content/items/ela/8/`, built from the item spec in
`content/specs/ela/8/L.md`. L.8.5 already had skills. With this batch, every
grade 4–8 Language standard and every RF standard in grades 4 and 5 has a
skill.

| Skill | Standard | Items |
|---|---|---|
| `ela-8-verbals-voice-mood` | L.8.1: gerunds, participles and infinitives; active and passive voice; the five moods; shifts in voice and mood | 60 |
| `ela-8-punctuation-spelling` | L.8.2: commas, ellipses and dashes for pauses and breaks; ellipses for omissions; spelling | 62 |
| `ela-8-voice-mood-effects` | L.8.3: choosing voice and mood to emphasize the actor or action, express uncertainty or describe what isn't true | 60 |
| `ela-8-word-meaning-strategies` | L.8.4: context, Greek and Latin roots (the cede family and others), general and specialized references, checking a guessed meaning | 60 |
| `ela-8-academic-vocabulary` | L.8.6: argument words, physics and chemistry words, U.S. history and government words, ways to learn key terms | 60 |

- **Mix:** each skill has at least 60 items, at least a quarter easy and a
  quarter hard, and more than half at DOK 2 or above (65–75%).
- **One right answer:**
  - no item asks students to reject the common spoken "I wish I was," and
    the subjunctive is tested as "which sentence uses the subjunctive";
  - L.8.3 items never call the passive voice wrong, only a poorer fit for
    a stated purpose;
  - the one real quotation shortened with an ellipsis, from the Gettysburg
    Address, leaves out only "on this continent."
- **Checks:** `db:verify` finds no errors, no answer cues and no
  near-duplicates. Reading-level warnings: 9 items.
- **Coverage:** grade 8 ELA goes from 8 to 13 of 41 standards.
- **Production:** needs a deploy (V63) and then a reseed.

## 2026-11-24 — Grade 3 ELA: word analysis, reading for meaning, conventions, word choice and academic words (v1.92.0)

Grade 3's five uncovered standards each get a skill (migration V64), built
to `content/specs/ela/3/L.md` and `RF.md`:

| Skill | Standard | Items |
|---|---|---|
| `ela-3-word-analysis`: what prefixes and suffixes mean, -tion, -sion, -able and -ous, syllables in long words, island and though | RF.3.3 | 61 |
| `ela-3-reading-for-meaning`: short texts and poems, reading punctuation with expression, what a text is for, fixing a misread word | RF.3.4 | 63 |
| `ela-3-conventions`: capitals in titles, commas in places and dates, punctuating dialogue, possessives, spelling with suffixes, ABC order and guide words | L.3.2 | 60 |
| `ela-3-word-choice`: exact, vivid words for effect, changing spoken English into standard written English | L.3.3 | 60 |
| `ela-3-academic-words`: compare, predict, summarize and other direction words, grade 3 subject words, during, meanwhile, beneath and between | L.3.6 | 61 |

- **Word meanings don't repeat grade 2's.** `ela-2-prefixes-suffixes`
  already asks about 43 words, so grade 3 uses others (misplace,
  disconnect, prepay, fixable, brightness) and asks about the parts, not
  just the whole word.
- **Wrong options come from grade 3 mistakes:** mis- read as "not", letters
  that only look like a prefix (the dis in "dish"), the end mark outside
  the quotation marks, its for it's, "smileed" and "crys", and a longer
  word that isn't more exact.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 3 ELA goes from 7 to 12 of 42 standards.
- **Production:** needs a deploy (V64) and then a reseed.

## 2026-11-30 — Kindergarten science: sunlight and shade, changing places, needs and homes, forecasts, caring for Earth (v1.93.0)

Kindergarten's six NGSS expectations without a skill get five skills
(migration V65), built to `content/specs/science/K/PS.md` and `ESS.md`:

| Skill | Standards | Items |
|---|---|---|
| `sci-K-sunlight-warming`: sun versus shade on sand, rocks and water; building and testing shade | K-PS3-1, K-PS3-2 | 56 |
| `sci-K-changing-places`: dams, nests, burrows, roots and gardens, and the needs they meet | K-ESS2-2 | 52 |
| `sci-K-needs-and-homes`: what plants and animals need, and placing them in a park or farm model | K-ESS3-1 | 51 |
| `sci-K-weather-forecasts`: what forecasts are for, and getting ready for storms, floods, snow and heat | K-ESS3-2 | 51 |
| `sci-K-caring-for-earth`: less trash, saving water and energy, cleaner air, protecting animals | K-ESS3-3 | 52 |

- **NGSS text isn't stored** (it's © Achieve), so the science specs give
  each code with a summary in our own words; the specs README now says so.
  This is the first science batch: grades 1–4 follow in V66–V69, and V70–V73
  are kept for grades 5–8.
- **`sci-K-five-senses` loses its tag.** It carried `NGSS.K-PS4-1`, which
  doesn't exist, and no kindergarten expectation covers the senses, so V65
  and the S2 seed row give it no standard instead.
- **Kindergarten layout:** prompts end with pictures where they help, and
  every scenario is described in words, since hand-written items can't carry
  figures.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** kindergarten science goes from 4 to 10 of 10 expectations.
- **Production:** needs a deploy (V65) and then a reseed.

## 2026-11-30 — Grade 1 science: parents and young, light and materials, signals (v1.94.0)

Grade 1's four NGSS expectations without a skill each get one (migration
V66), built to `content/specs/science/1/LS.md` and `PS.md`:

| Skill | Standard | Items |
|---|---|---|
| `sci-1-parents-and-young`: feeding, protecting and teaching young, and the signals young animals give | 1-LS1-2 | 50 |
| `sci-1-like-their-parents`: alike but not exactly: body parts, leaf shapes, spots and colors | 1-LS3-1 | 51 |
| `sci-1-light-and-materials`: light that goes through, partly through, is blocked or bounces; fair flashlight tests | 1-PS4-3 | 52 |
| `sci-1-signals-far-away`: lights, bells, whistles, codes and cup phones, and which works where | 1-PS4-4 | 50 |

- **Plain words over vocabulary:** the light items say what happens to the
  light ("some light goes through") rather than asking for transparent,
  translucent and opaque, which the standard doesn't require.
- **Official limits kept:** no inheritance, metamorphosis or hybrids in
  1-LS3-1, and no device internals in 1-PS4-4.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 1 science goes from 5 to 9 of 9 expectations.
- **Production:** needs a deploy (V66) and then a reseed.

## 2026-11-30 — Grade 2 science: Earth changes, water, seeds and pollen, materials, engineering (v1.95.0)

Grade 2's six NGSS expectations without a skill, and the K–2 engineering
band, get seven skills (migration V67), built to `content/specs/science/2/`
(`ESS.md`, `LS.md`, `PS.md`, `ETS.md`):

| Skill | Standards | Items |
|---|---|---|
| `sci-2-fast-slow-changes`: earthquakes and floods next to canyons and worn mountains | 2-ESS1-1 | 51 |
| `sci-2-wind-water-solutions`: windbreaks, levees, sea walls, sand fences and plants, compared with test results | 2-ESS2-1 | 50 |
| `sci-2-water-on-earth`: oceans, lakes, rivers, glaciers and ice caps, solid and liquid | 2-ESS2-3 | 50 |
| `sci-2-seeds-and-pollen`: pollinators and seed spreaders, and pipe-cleaner and fuzzy-sock models | 2-LS2-2 | 50 |
| `sci-2-materials-for-jobs`: choosing waterproof, absorbent, strong or flexible materials from test data | 2-PS1-2 | 50 |
| `sci-2-pieces-new-objects`: taking an object apart and building something new from the same pieces | 2-PS1-3 | 42 |
| `sci-2-engineering-design`: defining a problem, shape and function, and comparing two designs' results | K-2-ETS1-1, -2, -3 | 51 |

- **`sci-2-pieces-new-objects` stops at 42,** the real ceiling for a
  standard that makes one point; its spec says so rather than padding to 50.
- **The K–2 engineering band** sits in grade 2, one skill for its three
  steps; each item carries its own standard.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 2 science goes from 5 to 11 of 11 expectations, and
  the K–2 engineering band from 0 to 3 of 3.
- **Production:** needs a deploy (V67) and then a reseed.

## 2026-11-30 — Grade 3 science: climates, life cycles, fossils, variation, magnets and static (v1.96.0)

Grade 3's six NGSS expectations without a skill get five skills (migration
V68), built to `content/specs/science/3/ESS.md`, `LS.md` and `PS.md`:

| Skill | Standards | Items |
|---|---|---|
| `sci-3-world-climates`: weather versus climate, world climates, and reading temperature and rain data | 3-ESS2-2 | 51 |
| `sci-3-life-cycle-patterns`: different life cycles that all share birth, growth, reproduction and death | 3-LS1-1 | 50 |
| `sci-3-fossils`: fossil types, how they form, past environments and older and younger layers | 3-LS4-1 | 50 |
| `sci-3-variation-survival`: differences that help some individuals survive, find mates and have young | 3-LS4-2 | 50 |
| `sci-3-magnets-static`: pushes and pulls without touching, and design problems magnets solve | 3-PS2-3, 3-PS2-4 | 50 |

- **No repeat of the stage drills:** `sci-2-life-cycles` and
  `sci-3-life-cycles-adv` already order the stages of many animals, so the
  new life-cycle skill compares cycles and the pattern they share.
- **Data in words:** climate tables, fossil layers and survival counts are
  given in the prompt, since hand-written items can't carry figures.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 3 science goes from 9 to 15 of 15 expectations.
- **Production:** needs a deploy (V68) and then a reseed.

## 2026-11-30 — Grade 4 science: weathering, energy resources, hazards, collisions, waves, light, codes, engineering (v1.97.0)

Grade 4's seven NGSS expectations without a skill, and the 3–5 engineering
band, get eight skills (migration V69), built to
`content/specs/science/4/ESS.md`, `PS.md` and `ETS.md`:

| Skill | Standards | Items |
|---|---|---|
| `sci-4-weathering-erosion`: weathering versus erosion, and the measurements that show them | 4-ESS2-1 | 51 |
| `sci-4-energy-resources`: renewable and nonrenewable resources and their effects | 4-ESS3-1 | 50 |
| `sci-4-hazard-solutions`: comparing ways to reduce harm from earthquakes, floods, tsunamis and volcanoes | 4-ESS3-2 | 50 |
| `sci-4-collisions`: energy passed on and turned into sound and heat when objects collide | 4-PS3-3 | 51 |
| `sci-4-waves`: crests, troughs, amplitude and wavelength, and waves moving objects | 4-PS4-1 | 50 |
| `sci-4-seeing-light`: light from a source, reflected off objects, into the eye | 4-PS4-2 | 50 |
| `sci-4-coded-information`: Morse code, drum codes and 1-and-0 picture grids, compared | 4-PS4-3 | 50 |
| `sci-4-engineering-design`: criteria, constraints, comparing designs and fair tests | 3-5-ETS1-1, -2, -3 | 50 |

- **Official limits kept:** no measured energy in 4-PS3-3, no interference
  or number models of waves in 4-PS4-1, and no colors or eye anatomy in
  4-PS4-2.
- **The 3–5 engineering band** sits in grade 4, one skill for its three
  steps; each item carries its own standard.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 4 science goes from 7 to 14 of 14 expectations, and
  the 3–5 engineering band from 0 to 3 of 3. With V65–V69, science goes from
  71 to 106 of 137, and every NGSS expectation from kindergarten to grade 4
  has a skill.
- **Production:** needs a deploy (V69) and then a reseed.

## 2026-11-30 — Dependabot's minor and patch updates, with a lockfile the API image can use (v1.97.1)

- **Why not merge #85:** its CI failed. Dependabot's lockfile put the bumped
  API dependencies (mongodb, ioredis, express-rate-limit, nodemailer) under
  `apps/api/node_modules` instead of the root. The API image copies only the
  root `node_modules`, so it stopped at startup with "Cannot find package
  'mongodb'". The images job caught it before anything merged.
- **Applied here instead,** with `npm install`, which hoists them:
  - API: mongodb 7.9.1, ioredis 6.1.0, express-rate-limit 8.7.5,
    nodemailer 10.6.2;
  - tools: turbo 2.11.13, vitest and its coverage packages 5.1.2, eslint
    10.16.0, typescript-eslint 8.74.0, eslint-config-prettier 10.1.9;
  - web: postcss 8.5.34, autoprefixer 10.7.1, `@axe-core/playwright`
    4.14.1;
  - types: `@types/node` 26.6.11 and `@types/react` 19.3.3.
- **typescript-eslint 8.74.0** goes into the lockfile too, so there's one
  copy of its packages, not 8.73 at the root and 8.74 under
  `packages/config`. `@types/node` is likewise one copy.
- The API image built from this lockfile loads all four packages.
- The lockfile's copy of the web package's version catches up from 1.83.0
  to 1.97.1.

## 2026-12-01 — Grade 5 science: Earth's systems and water, protecting Earth, gravity, energy from food (v1.98.0)

Grade 5's five NGSS expectations without a skill get four skills (migration
V70), built to `content/specs/science/5/ESS.md` and `PS.md`:

| Skill | Standards | Items |
|---|---|---|
| `sci-5-earth-systems`: how the geosphere, biosphere, hydrosphere and atmosphere interact, two at a time, and where Earth's water is | 5-ESS2-1, 5-ESS2-2 | 66 |
| `sci-5-protecting-earth`: how farming, industry and daily life affect land, water, air and living things, and how communities protect them | 5-ESS3-1 | 53 |
| `sci-5-gravity-down`: down means toward Earth's center, wherever you stand | 5-PS2-1 | 42 |
| `sci-5-energy-from-food`: the energy animals use, traced through their food back to sunlight | 5-PS3-1 | 50 |

- **`sci-5-gravity-down` stops at 42,** the real ceiling for a standard that
  makes one claim; its spec says so rather than padding to 50.
- **5-ESS2-2 shares a skill** with 5-ESS2-1 (20 of its 66 items), since on
  its own it is too narrow for one.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** grade 5 science goes from 8 to 13 of 13 expectations.
- **Production:** needs a deploy (V70) and then a reseed.

## 2026-12-01 — Grade 6 science: design, energy, heat, signals, resources and hazards (v1.99.0)

Nine middle-school NGSS expectations get seven grade 6 skills (migration
V71), placed beside grade 6's related skills and built to
`content/specs/science/6/` (`ETS.md`, `PS.md`, `ESS.md`):

| Skill | Standards | Items |
|---|---|---|
| `sci-6-design-problems`: precise criteria and constraints, and comparing competing designs | MS-ETS1-1, MS-ETS1-2 | 50 |
| `sci-6-design-testing`: models and prototypes, then testing, changing and retesting | MS-ETS1-4 | 50 |
| `sci-6-potential-kinetic-energy`: energy stored by position, and energy moving when objects speed up or slow down | MS-PS3-2, MS-PS3-5 | 50 |
| `sci-6-thermal-design`: conductors, insulators and devices that speed up or slow down heat flow | MS-PS3-3 | 50 |
| `sci-6-digital-signals`: analog and digital signals, and why digital ones are more reliable | MS-PS4-3 | 41 |
| `sci-6-earth-resources`: why oil, coal, ores, groundwater and soil are found where they are | MS-ESS3-1 | 50 |
| `sci-6-natural-hazards`: forecasting hazards and choosing ways to reduce their harm | MS-ESS3-2 | 50 |

- **`sci-6-digital-signals` stops at 41,** the real ceiling once binary
  counting and device workings are left out; its spec explains why.
- **Middle-school placement:** the 26 middle-school expectations without a
  skill are split across grades 6, 7 and 8 (V71–V73), each next to its
  grade's skills on related topics.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** the middle-school band goes from 33 to 42 of 59
  expectations.
- **Production:** needs a deploy (V71) and then a reseed.

## 2026-12-01 — Grade 7 science: Earth's surface, the water cycle, photosynthesis, reproduction and ecosystems (v1.100.0)

Nine middle-school NGSS expectations get six grade 7 skills (migration V72),
built to `content/specs/science/7/ESS.md` and `LS.md`:

| Skill | Standards | Items |
|---|---|---|
| `sci-7-earth-surface-processes`: weathering, erosion, deposition, plate motion and eruptions, over seconds to millions of years | MS-ESS2-2 | 50 |
| `sci-7-water-cycle`: water moving and changing state, driven by sunlight and gravity | MS-ESS2-4 | 50 |
| `sci-7-photosynthesis-respiration`: how photosynthesis brings in matter and energy, and how food is rebuilt or used | MS-LS1-6, MS-LS1-7 | 50 |
| `sci-7-reproduction-growth`: behaviors and plant structures that help reproduction, and how genes and surroundings affect growth | MS-LS1-4, MS-LS1-5 | 50 |
| `sci-7-ecosystem-interactions`: competition, predation and mutualism, repeated across ecosystems | MS-LS2-2 | 50 |
| `sci-7-ecosystem-change`: how changes affect populations, and solutions that protect biodiversity | MS-LS2-4, MS-LS2-5 | 50 |

- **Pairs share a skill** where they tell one story: photosynthesis and
  using food, reproduction and growth, ecosystem change and its solutions.
  Each item carries its own standard.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** the middle-school band goes from 42 to 51 of 59
  expectations.
- **Production:** needs a deploy (V72) and then a reseed.

## 2026-12-01 — Grade 8 science: solar system scale, gravity, fossils and embryos, inheritance, selection math, synthetic materials, hot and cold packs (v1.101.0)

The last eight NGSS expectations without a skill get seven grade 8 skills
(migration V73), built to `content/specs/science/8/ESS.md`, `PS.md` and
`LS.md`:

| Skill | Standards | Items |
|---|---|---|
| `sci-8-solar-system-scale`: sizes, distances, orbits, layers and surface features, compared from data | MS-ESS1-3 | 52 |
| `sci-8-gravity-mass`: gravity attracts, grows with mass and weakens with distance | MS-PS2-4 | 52 |
| `sci-8-fossil-embryo-patterns`: change, extinction and in-between forms in the fossil record, and what embryos reveal | MS-LS4-1, MS-LS4-3 | 51 |
| `sci-8-shaping-inheritance`: selective breeding, genetic engineering, cloning and gene editing, and their effects on society | MS-LS4-5 | 50 |
| `sci-8-selection-math`: percents, ratios and probabilities that show selection at work | MS-LS4-6 | 50 |
| `sci-8-synthetic-materials`: materials made from natural resources by chemical processes, and their effects on society | MS-PS1-3 | 50 |
| `sci-8-thermal-chemistry-design`: designing, testing and improving hot and cold packs from data | MS-PS1-6 | 51 |

- **Official limits kept:** data in the prompt instead of recalled facts
  about planets (MS-ESS1-3), no law of gravitation or Kepler's laws
  (MS-PS2-4), no species or era names (MS-LS4-1), no Hardy-Weinberg
  (MS-LS4-6), qualitative information (MS-PS1-3), and amount, time and
  temperature for the hot and cold packs (MS-PS1-6).
- **Calculations are fill-in** where they can be: 16 of the 50 selection
  items, each worked by hand.
- **Checks:** `db:verify` passes with no errors, no answer cues and no
  warnings other than reading levels. Answers are spread evenly across A–D.
- **Coverage:** the middle-school band goes from 51 to 59 of 59
  expectations. With V65–V73, every NGSS expectation from kindergarten to
  grade 8 has a skill: science goes from 71 to 137 of 137.
- **Production:** needs a deploy (V73) and then a reseed.

## 2026-12-02 — Reading passages, piloted with grade 3 reading literature and informational text (v1.102.0)

Reading comprehension gets real passages. The grade 3 reading items used to
describe a text in one line ("The text says a character grabs an umbrella…")
instead of giving one. Following the owner's decisions of 2026-12-02:

- public-domain literature for RL, and original passages for RI;
- two skills per grade, one per strand;
- grade 3 first, to try out before other grades.

**Passage model:**

- **Content:** `content/passages/<subject>/<grade>/<id>.json` holds one passage with
  its 4 to 6 questions (`content-passages.ts`). Every question carries a copy of
  its passage and its place in it, so serving, resuming, reseeding and archiving
  work unchanged.
- **Checks in the loader:**
  - for public domain, published 96 or more years ago, with an attribution;
  - every cited paragraph or stanza exists;
  - standards belong to the passage's strand and grade;
  - at least half the questions are DOK 2 or above.
- **Serving:** a session serves a passage's questions in order, and starts a
  new passage only if it fits in the 20 questions left (`passageCandidates`,
  with a partial index on `skillId` and `passage.id`). The engine picks which
  passage comes next, from each passage's mean IRT and median tier.
- **Page:**
  - from 1024px the passage sits beside the question; below that, a
    Passage / Question switch;
  - numbered paragraphs, headings and a Read passage button that speaks each
    paragraph after its heading;
  - "Question 3 of 5 about this passage";
  - a new passage is announced to screen readers;
  - after answering, the passage marks the paragraphs the explanation cites
    as evidence, and the dialog quotes them when there are one or two;
  - the dialog scrolls when it's taller than the screen. A four-paragraph
    quote had pushed Next Question out of reach, and the full suite caught
    it.
- **db:verify:**
  - words per grade;
  - Flesch-Kincaid against the CCSS band (Supplemental Information for
    Appendix A), as a warning;
  - questions on different passages aren't compared as near-duplicates.

  text-readability misses a sentence that ends inside quotation marks, which
  put dialogue at grade 10 to 16, so passages count sentences themselves
  (`sentenceCount`).

**Grade 3** (migration V74), built to `content/specs/ela/3/reading.md`:

| Skill | Standards | Passages | Items |
|---|---|---|---|
| `ela-3-reading-literature`: fables, Jataka tales, a tale from India, a Scottish legend and two Stevenson poems | RL.3.1–6, RL.3.9–10 | 12 | 68 |
| `ela-3-reading-informational`: bees, frogs, sea turtles, bats, the Moon landing, beavers, volcanoes, penguins, paper, recycling, fall leaves and owls | RI.3.1–6, RI.3.8–10 | 12 | 72 |

- **Literature sources:**
  - *The Aesop for Children* (1919);
  - Ellen C. Babbitt's *Jataka Tales* (1912);
  - James Baldwin's *Fifty Famous Stories Retold* (1896);
  - *A Child's Garden of Verses* (1885).

  Each was copied from Project Gutenberg by a recorded rule, and any change
  beyond formatting is in the passage's `source.note`.
- **Paired texts** cover RL.3.9 and RI.3.9: two fables about a fox, two turtle
  tales and two texts about owls.
- **Reading level:** 21 of 24 passages are within the 2–3 band. Three fables
  score 6.1 to 6.4, inside the 4–5 band, and stay as written.
- **Checks:** `db:verify` passes with no errors and no answer cues.
- **Tests:**
  - new loader, repository and session tests;
  - `18-reading-passages` covers the order, the switch, the evidence and Read
    passage;
  - `09-accessibility` scans and reflows a passage, its question and the
    answer dialog.
- **Coverage:** grade 3 ELA goes from 12 to 27 of 42, and ELA from 111 to
  126 of 373.
- **Not yet:** RL.3.7 and RI.3.7 need pictures in passages.
- **Production:** needs a deploy (V74) and then a reseed.

## 2026-12-02 — The correct-answer card stays open only when the pointer really moves, and cross-spawn 7.1.2 (v1.102.1)

**Correct-answer card.** The card closes itself after 3 seconds, unless a
student holds it open by moving the pointer over it. When the page scrolled
under a pointer that wasn't moving, Chrome sent a `pointermove` with no
movement. If the card had opened under the pointer, as it does on a phone,
where it sits over Submit, that event held the card open.

- **Effect:** with a mouse, the card waited for a click on Next instead of
  moving on.
- **Tests:** it failed the family tests twice in three full runs, on desktop
  and on phone.
- **Reproduced:** a probe forcing correct answers saw the card stay open on
  about 1 in 12 answers on the phone layout, both before and after v1.102.0.
  The probe showed a document scroll, then a `pointermove` at movement 0 on
  the card.
- **Fix:** the card is held only by a move with movement. With the fix it
  stayed open 0 times in 72.

**cross-spawn** goes from 7.0.6 to 7.1.2, which fixes command injection when
spawning batch files on Windows (Dependabot alert #149, critical). Only
development tools use it (eslint, Stryker, patch-package), and nothing here
runs on Windows. Applied with `npm update` instead of merging Dependabot's #86,
whose lockfile also marked esbuild's platform packages as peers.

CLAUDE.md's "Production access" now records the billing outage of 2026-12-01
to 2026-12-02:

- the project's billing account closed, which stopped the database VM and
  Cloud Run for about 24 hours;
- the owner re-linked the project to the "Firebase Payment" account;
- after a billing change, wait for `/health` to stop flapping before
  deploying.

## 2026-12-04 — Grade 4 reading passages: myths, plays, tales and poems, and science and history articles (v1.103.0)

Grade 4 gets the passage model the grade 3 pilot introduced in v1.102.0, as the
owner asked next. Migration V75 adds two skills:

- **`ela-4-reading-literature`:** 68 questions on 12 public-domain passages.
  - Two Greek myths: Baldwin's Arachne and Peabody's Icarus.
  - Three plays from a 1908 reader written for the fourth grade, one paired
    with Aesop's prose fable of the same story.
  - Golden-goose tales from Greece and India, side by side.
  - A West African Anansi tale.
  - A first-person horse story (*Black Beauty*) beside a third-person one.
  - "King Alfred and the Cakes".
  - Poems by Lear, Field and Longfellow.
- **`ela-4-reading-informational`:** 72 questions on 12 passages.
  - Eleven are original, on fossils, the Grand Canyon, wind power, sight,
    earthquake-safe buildings, alligators and crocodiles, city trees, the
    bald eagle, monarchs, the railroad, and the Pony Express beside the
    telegraph.
  - The twelfth sets Helen Keller's own account of learning "water" beside a
    secondhand one.
  - Every figure was checked against NPS, USFWS, EPA, USPS, USGS or EIA
    pages. The spec lists the sources.

Together they cover RL.4.1–6 and 4.9, and RI.4.1–6, 4.8 and 4.9, which takes
grade 4 ELA coverage from 15 to 26 of 43 standards (`COVERAGE.md`). RL.4.7 and
RI.4.7 need pictures in passages. Spec: `content/specs/ela/4/reading.md`.

**What's new for grade 4:**

- **Plays** (`kind: "drama"`) keep the printed speeches and bracketed stage
  directions. The cast list, one name to a line in the book, becomes one
  paragraph headed CHARACTERS.
- **`db:verify`:**
  - Plays get no Flesch-Kincaid band, as poems already don't. The CCSS
    supplement says quantitative measures don't apply to drama or poetry, and
    short spoken lines scored these plays below grade 2.
  - Grades 4–5 passages may run to 1,200 words, up from 900, so a whole myth
    fits (Arachne is 1,102). Grades 6–8 rise from 1,100 to 1,500 to stay above
    them.
- **A slur left out:** Chapter 1 of *Black Beauty* calls the colt "Darkie",
  a racial slur in American English. The excerpt comes from Chapter 3
  instead, following the rule the owner set for the book Library on
  2026-12-04.

**Reading level:** every grade 4 prose passage is within the 4–5 band except
"Two Horse Stories" (8.4). Sewell's semicolon-chained sentences inflate its
score, so it stays as a stretch text.

**Production:** needs a deploy (V75), then a reseed (+140).

## 2026-12-05 — The Library: real books, a page at a time, for premium students (v1.104.0)

Phase 1 of the owner's design from 2026-12-04
(`claude-agent/analysis/2026-12-04-mindmesh-book-library-design.md`): a shelf
of real books for every grade, read like a book rather than scrolled.

**The reader** (`/library/<book>`):

- **Pages, not scrolling.** Each chapter flows into CSS columns the size of a
  page, and the page frame shows one column at a time.
- **On screens 1024px and wider, a two-page spread.** One page is lit, on
  bright paper; the facing page recedes onto darker paper, its text still 6:1.
  Next lights the facing page first, then turns the leaf. Tapping a page
  lights it. A One page switch shows just one, and is remembered.
- **Phones and tablets show one page,** sized so the page-turn buttons stay on
  screen. The reading tools fit one row above it.
- **Turning:** Next and Previous buttons, the arrow keys, or a swipe. A paper
  leaf turns over unless the system asks for less motion. Chapters follow on
  from each other, both ways.
- **Tools:** a chapter list, bigger or smaller text (remembered), and Read
  this page (the browser's speech, for the blocks that start on the lit page).
- **The place is saved** two seconds after the student stops turning, and on
  leaving the page. It's a chapter and a block, never a page number, so it
  survives a different screen or text size. "The end!" offers the Library or
  reading it again.

**The Library** (`/library`) opens on the student's own grade, with a shelf
for every grade from Pre-K to 8, "Want something easier?" and "Ready for
more?", and a Keep reading row. Home has a Library card, and Subjects a link.

**Premium only** (owner's decision). Free students see the Library and every
book locked, on Home and Subjects too. `GET /books/progress` and
`PUT /books/:id/progress` refuse them, and staff can read but keep no place.

**18 books,** two per shelf except grades 6 and 8:

| Shelf | Books |
|---|---|
| Pre-K | *The Story of a Fierce Bad Rabbit*, *The Story of Miss Moppet* (Potter) |
| K | *The Tale of Peter Rabbit*, *The Tale of Benjamin Bunny* (Potter) |
| 1 | *The Tale of Tom Kitten*, *The Tale of Jemima Puddle-Duck* (Potter) |
| 2 | *The Velveteen Rabbit*, *Jataka Tales* (Babbitt; 17 of its 18 stories) |
| 3 | *Winnie-the-Pooh*, *Bambi* |
| 4 | *Alice's Adventures in Wonderland*, *The Wonderful Wizard of Oz* |
| 5 | *The Adventures of Pinocchio*, *Dorothy and the Wizard in Oz* |
| 6 | *The Marvelous Land of Oz* |
| 7 | *A Christmas Carol*, *The Prisoner of Zenda* |
| 8 | *The Strange Case of Dr. Jekyll and Mr. Hyde* |

- **Sources:** US public domain only, published in 1930 or earlier. The
  picture books, *Jataka Tales* and *The Velveteen Rabbit* come from Project
  Gutenberg's transcriptions, with the original pictures, and the chapter
  books from Standard Ebooks (CC0). Gutenberg's name appears nowhere a reader
  sees, as its licence asks of reworked texts.
- **Pictures:** 217. *Alice*'s 41 keep Standard Ebooks' alt text. The other
  176 have alt text written after viewing each picture, because Gutenberg's
  were empty or repeated the words on the page.
- **Grades** follow Flesch-Kincaid where it applies. Picture books are read
  aloud, so they have no band.

**Left out under the owner's rule** (any slur or demeaning portrayal, however
innocent it seems): *Anne of Green Gables*, *Heidi*, *Little Women*, *The
Wind in the Willows*, *The Railway Children*, *Pollyanna*, *The Princess and
the Goblin*, *The Jungle Book*, *Treasure Island*, *Kidnapped*, *The Hound of
the Baskervilles*, *The Time Machine*, *The War of the Worlds*, *The Invisible
Man*, *The First Men in the Moon*, *The Prince and the Pauper*, *Little Lord
Fauntleroy*, *Pride and Prejudice*, *The Enchanted Castle*, *Understood
Betsy*, *At the Back of the North Wind*, *The Wonderful Adventures of Nils*,
Helen Keller's *The Story of My Life*, and Burgess's *Green Forest* and
*Green Meadow* (a raccoon named "Bobby Coon"). *Jataka Tales* leaves out one
story, "Granny's Blackie": the elephant's name is also a slur. The builder
drops a chapter like that, and both slur lists now include the word.

**How the books were reviewed:** every word was scanned for slurs, which
leave a book out, and for group labels ("savage", "gypsy", "Indian",
"slave" and the like). Each label was read in context. A book with one keeps
it only with a reason recorded per word (`review.allowedTerms`), for example
"Indian corn means maize". The picture books, *The Velveteen Rabbit* and
*Jataka Tales* were read in full, with every picture viewed. The chapter books
from grade 3 up were not read in full; that's still to do.

**The checker** (`npm run books:verify`, `content-books.ts`) fails a book
that:

- breaks the schema, or sits in the wrong folder;
- was published after 1930;
- has CC BY without saying so;
- mentions Gutenberg;
- uses a slur, or a group label without a recorded reason (or keeps a reason
  it no longer needs);
- has a missing, unused or undescribed picture, or unpaired italics.

It also writes the API's chapter counts (`book-catalog.ts`); a unit test fails
when they're stale.

**How it's served:** each chapter and picture is a static file
(`/books/<id>/<n>.json`), built from `content/books/` into the web export. The
API only keeps places (V76 `book_progress`). Firebase no longer caches
`/library` pages.

**Tests:**

- `19-library` covers the lock, the shelves, every way to turn, spreads,
  phones, chapters, saving, the end and the API's refusals.
- `09-accessibility` scans the Library and a book on all six themes, plus
  each reader state, with the layout checks.
- `a11y-layout.ts`'s text-spacing check now lets a book page's other columns
  sit beside it, but still fails text cut at its edges.

**Production:** needs a deploy (V76). There's nothing to reseed: the books
ship with the web build.

## 2026-10-15 — Architecture review, implementing enhancements one by one

- **[Critical] Closed the zero-backup gap.** An architecture review
  found the `mindmesh-backend` disk (hosting both production Postgres
  and MongoDB — every user account and the entire question bank) had
  no snapshots, no resource policy, nothing — confirmed via
  `gcloud compute snapshots list` / `resource-policies list`, both
  empty. Created `mindmesh-daily-backup`: a daily snapshot schedule,
  7-day retention, snapshots preserved even if the disk is deleted.
  Documented the restore path (untested — should be exercised once) in
  CLAUDE.md.
- **[High] Removed Kafka, which had never worked in production (v1.35.1).**
  `KAFKA_BROKERS` was never set on Cloud Run, so the producer fell back
  to `localhost:9092`, failed to connect at startup, and `publishEvent`
  silently dropped every event since launch. Nothing ever consumed those
  events: the codebase has zero consumers. Removed `lib/kafka.ts`, both
  `publishEvent` call sites in `session.service.ts`, the startup and
  shutdown hooks in `server.ts`, the `KAFKA_*` env vars, the `kafkajs`
  dependency, the unused `SessionEvent` contracts in `shared-types`, the
  Kafka/Kafka-UI containers in `docker-compose.yml`, and the 3 tests that
  only exercised publishing. Also removed the leftover
  `KAFKA_EVENT_SECRET` env var from the live `api` Cloud Run service and
  deleted the `mindmesh-kafka-event-secret` Secret Manager secret.
  Updated GCP_DEPLOYMENT.md, CLAUDE_README.md, DEVELOPMENT.md and both
  `.env` examples. On direction from the owner, any future event consumer
  should use GCP Pub/Sub, not Kafka; this is recorded in CLAUDE.md's new
  "Infrastructure choices" section. Pub/Sub was not built now because
  nothing would consume it yet. Also fixed a stale `.env.example`
  comment that said JWTs use RS256 with AWS Secrets Manager (they use
  HS256, with the secret in GCP Secret Manager). Verified: `tsc` clean
  for api, web and shared-types; 231/231 API unit tests pass; lint
  clean; local stack boots with no Kafka and `/health` reports all
  dependencies ok.
- **[Security] Sign out now actually signs you out (v1.35.2).** The
  profile page's Sign out button only cleared client-side state
  (`clearAuth()`). Nothing in the UI ever called `POST /auth/logout`, so
  the httpOnly session cookie stayed valid for up to 15 minutes and the
  30-day refresh token was never revoked. Since 2026-10-09 (`ff80c47`)
  the login page's `getMe()` check also bounced the user straight back
  to the dashboard. Production cookies are `SameSite=None; Secure`,
  which Chrome sends cross-site, so on Chrome (school Chromebooks
  included) the next person on a shared device could open the previous
  student's account. Sign out now calls `api.auth.logout()`, which now
  also sends the Bearer token because the endpoint requires auth and
  Safari never sends the cross-site cookie. It then does a full page
  load, so the in-memory identity cache can't survive. Found by the
  first full e2e run in days. The 2026-10-14 security audit missed it.
  Added a Playwright regression check that `/auth/me` returns 401 after
  sign out. That check fails on the old code (`Expected: 401, Received:
  200`) and passes now. **Not live yet:** production still runs the
  2026-10-09 build until `deploy-prod.yml` can run (see CLAUDE.md,
  "Deploying code").
- **[Content] Fixed 25 fill-in questions that graded wrong (v1.35.3).**
  `fill_blank` grading is a case-insensitive exact match, which broke
  three groups:
  - **Capitalization auto-passed (7).** The 7 advanced
    `ela-1-capitalization` items answered "Fix the capitalization:
    'it was a sunny day.'" with the uncapitalized sentence itself, so
    retyping it unchanged was marked correct.
  - **Only a paraphrase was accepted (12).** In `ela-4-literary-elements`
    (6), `ela-7-character-development` (2) and `ela-7-citing-evidence` (4),
    only a paraphrased sentence counted, often worded differently from the
    passage, so "the pool" was wrong for a swim-meet setting.
  - **Parenthetical glosses (6).** Answers like "mechanical (motion)
    energy" or "federation (federal system)" had to be typed with the
    gloss.

  The first two groups, plus 3 short-answer literary-elements items for
  consistency (22 in total), are now multiple choice. The
  character-development and citing-evidence items use distractors taken
  from the same passage (background details, side findings), which is
  the skill being tested. Literary-elements options are now capitalized
  consistently, so the correct one no longer stands out. `fb()` now
  expands a gloss into every variant: "mechanical energy", "motion
  energy" and the original. `db:verify` now fails on sentence-length
  answers, gloss-only answers and fill-in capitalization questions. Run
  against the old content, the new checks report 30 errors; now they
  report 0. Question count is unchanged at 23,930, and fill-in questions
  went from 289 to 267. Also re-pointed `06-session.spec.ts`'s
  `SCARCE_SKILL_ID` to `ela-6-summarizing` (3 multiple-choice questions),
  because the old skill's fill-in questions stalled the tile-clicking
  helper and failed 8 tests. Full e2e: 145/146 pass. The one failure is
  the known mobile session-start race. Seeded to production.
- **[High] Rate limiting now actually works in production (v1.35.4).**
  Three compounding bugs left every limiter effectively global:
  - **No `trust proxy`.** Measured with a throwaway private echo service
    (deleted afterwards): Cloud Run's socket peer is always
    `169.254.169.126`, so `req.ip` was identical for every client.
    Production logs show the consequence. On 2026-10-09 one client made
    10 logins, then a different client got a 429 on its very first login
    attempt. Any 10 logins in 15 minutes locked out every user; SSO, demo
    and registration had the same problem at 5.
  - **The global limiter ran before `cookieParser()`**, so its per-user key
    never saw a cookie. The whole user base shared 600 requests per minute.
  - **That per-user key base64-decoded the JWT without verifying it**, so a
    forged `sub` could mint a fresh bucket per request or drain a
    specific student's.

  Fixes:
  - `trust proxy` is now `1`. Google appends the real client IP as the
    last `X-Forwarded-For` entry, and spoofed entries before it are
    ignored.
  - Cookies are parsed before the limiter runs.
  - Keys come from a verified token, cookie or Bearer, so Safari and iPad
    users get per-user buckets too. Otherwise the key is the client IP,
    with IPv6 grouped by /56, which closes the bypass express-rate-limit
    had been warning about at every startup.
  - Login is keyed per IP + account. A classroom behind one school NAT no
    longer locks itself out, while brute force against one account is
    still capped.
  - In production, counts live in the VM's existing Redis, shared across
    Cloud Run instances. That adds no new infrastructure and fits the
    stay-in-GCP and no-idle-billing rules; Cloud Armor would need a load
    balancer that bills while idle. If Redis is down, requests are allowed
    rather than failing.

  Also made `.dockerignore`'s `node_modules`/`dist`/`.next`/`.turbo`
  patterns recursive. Before, a stale local `apps/api/dist`, such as an
  old compiled `kafka.js`, could leak into an image built from a dev
  machine; the build context also shrank from 622 MB to 238 MB.

  Verified:
  - 8 new unit tests, 239/239 total, and integration tests 17/17.
  - Two local production-mode instances sharing one Redis: counts shared
    across instances, per-account login keys, spoofed `X-Forwarded-For`
    ignored, forged tokens kept in the IP bucket, IPv6 /56 grouping, fail
    open while Redis was stopped, and shared counting again after a Redis
    restart.
  - Full e2e: 146/146.
  - The production Docker image builds with no `kafkajs` and no stale
    `kafka.js`.

  **Open decision:** the SSO, demo and registration limits stay at 5 per
  15 minutes per IP. Now that they're really per-IP, one school's NAT
  address could still hit them, e.g. 30 students using Google sign-in at
  once. **Not live** until `deploy-prod.yml` can run.
- **[High] Monitoring, alerting and error tracking (v1.35.5).** All $0 and
  all GCP-native.
  - An uptime check on the API's `/health` runs every 5 minutes from 3 US
    regions, about 27,000 executions a month against 1,000,000 free.
  - An alert policy emails the project-owner account when 2 or more
    regions fail. Alerts on uptime metrics are exempt from Cloud
    Monitoring's planned alerting charges.
  - The API's logs now include a Cloud Logging `severity`. Before, every
    line had none, so errors were indistinguishable from info.
    Error-level entries also carry a top-level `stack_trace` for Error
    Reporting, which is now enabled.
  - Verified Error Reporting end to end with one clearly labeled synthetic
    entry under a fake `error-format-check` service. It was grouped
    within about 10 seconds, then muted.
  - Emails for new error types need a one-time console toggle; there's no
    API for it.
  - Production had real errors nobody saw: MongoDB connections refused on
    2026-10-11, which failed session answers with 500s, and a check
    constraint error on classroom creation on 2026-10-09.
- **[Incident, caused by me] The API couldn't start new instances from
  14:47 to 19:26 UTC.** The Kafka entry above says the `KAFKA_EVENT_SECRET`
  variable was removed from Cloud Run. It wasn't. It was secret-backed,
  and `--remove-env-vars` leaves those in place. Deleting the secret at
  14:47 then made every new instance fail at startup ("Could not fetch
  secret"). The instance that was already running hid it, which is why
  the post-change `/health` check passed. No real traffic arrived during
  the window. The new uptime check caught it on its first run (19:24),
  and `--remove-secrets` fixed it at 19:26, verified by a fresh cold
  start returning 200. The lesson is in CLAUDE.md, "Production access".
- **[High] CI on every push, and a deploy-pipeline bug fixed before it
  ever ran (v1.35.6).**
  - New `.github/workflows/ci.yml` runs on every push to `main` and every
    pull request: build, typecheck, lint, API unit tests, the adaptive
    engine's pytest suite, and `db:verify`. Before this, nothing ran
    automatically, and the deploy gate had never run in CI either, since
    that workflow was dormant. Node 26 and Python 3.11 match the
    production images; `deploy-prod.yml` also moved from Node 20, which
    reached end of life in April, to 26.
  - Ran every step locally first. The adaptive-engine tests ran in a
    `python:3.11-slim` container (74 passed), because this Mac can't load
    SciPy 1.15's macOS wheel.
  - **Fixed a bug in the rewritten `deploy-prod.yml`:** its web build never
    set `STATIC_EXPORT=1`, so it would have produced an SSR `.next` build
    while `firebase.json` serves `apps/web/out`. The first pipeline run
    would have failed at the last step, after already updating Cloud Run.
    Verified that the exact build now produces `out/` with the production
    API URL baked in.
  - Removed the dead Vercel/Railway/Neon/Upstash leftovers:
    `deploy-dev.yml`, `deploy-prod.sh` and its six `npm run deploy*`
    scripts (`npm run deploy` would have tried to ship to those
    platforms), `vercel.json` twice, and `railway.toml` twice.
    `firebase.json` already sets the security headers `vercel.json` had.
  - Rewrote `.env.production.example` to document the real Cloud Run
    variables and Secret Manager names.
  - Noticed while checking: Google sign-in isn't configured in production
    (no client ID on the API or in the web build). `/login` and
    `/register` show a disabled "Google SSO not configured" button.

## 2026-10-14 (4)

- **Grade 8 non-math toward the 1500 target: science 40 → 58, social
  studies 32 → 48, ELA 31 → 43.** Expanded all 8 science skills
  (Newton's laws, chemical reactions, DNA/genetics, evolution, earth
  history, space systems, electricity/magnetism, human impact/climate),
  all 8 social studies skills (colonial America, road to revolution,
  Constitutional Convention, civics/branches, westward expansion,
  slavery/abolition, Civil War/Reconstruction, industrialization), and
  all 8 ELA skills (theme development, character analysis, author
  craft, argument evaluation, comparing genres, advanced figurative
  language, vocabulary nuance, research synthesis) — each with 2-3 new
  genuine facts/examples per skill.
  - Verified: 0 pre-merge collisions, 0 structural/arithmetic errors, 0
    exact-duplicate prompts across 23,930 questions in the full seeded
    set.
  - Seeded to production.

**This completes the full K-8 non-math push** (entries 29-35,
2026-10-11 through 2026-10-14). Final non-math totals per grade (up
from the pre-push baseline in parentheses):

| Grade | Science | Social Studies | ELA |
|---|---|---|---|
| K | 542 (168) | 198 (89) | 438 (298) |
| 1 | 189 (90) | 81 (54) | 309 (199) |
| 2 | 191 (118) | 71 (46) | 245 (164) |
| 3 | 128 (85) | 40 (27) | 108 (76) |
| 4 | 94 (75) | 60 (50) | 102 (72) |
| 5 | 90 (73) | 52 (38) | 77 (54) |
| 6 | 76 (56) | 53 (35) | 58 (41) |
| 7 | 88 (70) | 73 (59) | 52 (40) |
| 8 | 58 (40) | 48 (32) | 43 (31) |

None reached the 1500/subject/grade target — every grade and subject
hit its real content ceiling well below that number, consistently,
from Kindergarten through grade 8. That finding was established early
(K science's real ceiling of ~530, confirmed rather than assumed) and
held the whole way through: genuine, curriculum-accurate content for a
single grade/subject combination tops out in the hundreds, not the
thousands, without resorting to padding or near-duplicates — which was
the explicit, hard constraint for this entire effort. Math (already
widened earlier in this session, not re-touched here) remains the only
subject with per-grade banks in the thousands, since arithmetic scales
combinatorially in a way hand-authored fact banks cannot.

## 2026-10-14 (3)

- **Grade 7 non-math toward the 1500 target: science 70 → 88, social
  studies 59 → 73, ELA 40 → 52.** Expanded cell structure (+3
  organelles: ER, Golgi apparatus, lysosome), genetics (+3 terms:
  genotype, phenotype, Punnett square), ecosystems-energy (+2 facts),
  plate tectonics (+2 evidence facts), weather/climate (+2 facts),
  chemical/physical changes (+3 examples), and periodic table basics
  (+3 terms: isotope, ion, valence electron) in science. World
  geography (+2 regions), climate/vegetation (+1 zone: tundra),
  cultural diffusion (+2), ancient civilizations (+2: Indus Valley,
  Persia), government systems (+1: federation), human rights (+2),
  global economics (+2), and media literacy (+2) in social studies.
  Theme analysis, character development, text structure analysis,
  citing evidence, argument/claims/evidence, and narrative writing
  elements (+2 each, the six smallest ELA skills) in ELA.
  - Verified: 0 pre-merge collisions, 0 structural/arithmetic errors, 0
    exact-duplicate prompts across 23,884 questions in the full seeded
    set.
  - Seeded to production.

Grade 7 non-math total: 169 → 213. Only grade 8 remains.

## 2026-10-14 (2)

- **Grade 6 non-math toward the 1500 target: science 56 → 76, social
  studies 35 → 53, ELA 41 → 58.** Expanded all 8 science skills
  (scientific method +3 terms, matter structure +4 facts, energy
  transfer +3 facts, waves properties +3 terms, cell theory +4
  organisms, human impact +3 facts), all 8 social studies skills
  (early humans +3, river valley civilizations +2 facts, early writing
  systems +1 real system: the Phoenician alphabet, ancient Greece +3,
  ancient Rome +3, world religions +2 facts, trade routes +2, geography
  tools +2), and all 8 ELA skills (theme +2 passages, point of view +2,
  figurative language +5, argument writing +2, word relationships +3
  pairs, citing evidence +2 passages). `sci-6-classification-living-
  things` and `sci-6-rock-cycle` were left untouched — both rest on a
  fixed, complete real-world set (the taxonomic kingdoms; the three
  rock types) that can't be widened without inventing a false one.
  - Verified with the pre-merge collision scanner (built after the
    grade-5 incident, entry 2026-10-12) as well as the usual checks: 0
    pre-merge collisions, 0 structural/arithmetic errors, 0
    exact-duplicate prompts across 23,840 questions in the full seeded
    set.
  - Seeded to production.

Grade 6 non-math total: 132 → 187. Grades 1-6 are now all pushed;
grades 7-8 remain.

## 2026-10-14 — Security & production-readiness audit

- **Fixed a real broken-access-control bug**: `requireSelfOrTeacher`
  (the middleware guarding `/curriculum/tree/:studentId`,
  `/curriculum/recommendations/:studentId`, and all three
  `/gamification/students/:studentId/*` routes — progress, badges, XP)
  granted access to **any** authenticated teacher account for **any**
  student's data, checking role alone with no verification that the
  student was actually enrolled in one of that teacher's classrooms.
  The `classroom` module itself has always scoped this correctly
  (`classroom.teacherId !== teacherId` checks throughout
  `classroom.service.ts`); this one shared middleware never got the
  same treatment. Fixed by querying `class_enrollments` for the
  requesting teacher, mirroring the existing parent-ownership check
  right below it in the same function. Added `middleware/auth.test.ts`
  (11 tests, previously zero coverage for this middleware) including a
  named regression test for exactly this case.
- **Added rate limiting to `/auth/register/teacher` and
  `/auth/register/parent`** — both ran bcrypt at 12 rounds and wrote a
  real DB row per call with no throttling at all, unlike every other
  auth endpoint in the file (login, Google SSO, demo sessions all
  already had limiters). 5 attempts per 15 minutes, matching the
  existing SSO/demo limiters.
- **Pinned JWT algorithm explicitly** (`algorithms: ['HS256']` on
  verify, `algorithm: 'HS256'` on sign) — defense in depth against
  algorithm-confusion attacks, independent of `jsonwebtoken`'s own
  version-specific defaults.
- **Wired up `/health` to actually check its dependencies.**
  `checkDatabaseHealth()` (pings Postgres, MongoDB, and Redis) existed
  in `lib/db.ts` but was never called from anywhere — `/health`
  returned a hardcoded `{status: 'ok'}` regardless of whether any
  backend was reachable, meaning Cloud Run health checks and uptime
  monitoring couldn't actually detect a total datastore outage. Now
  returns 503 with a per-dependency breakdown when anything's down.
- **Cleared all production-dependency vulnerabilities** (was 2
  critical + 2 high via `npm audit --omit=dev`: Next.js RCE/cache-
  poisoning/SSRF CVEs, `proxy-addr` IP-spoofing, `sharp`'s librsvg CVE,
  `source-map-js` DoS). `npm audit fix`'s default choice (Next.js
  16.3.5 → 16.4.0) broke the production build entirely — a Turbopack
  regression in `next/font/google` resolution, reproduced and confirmed
  by reverting the lockfile and rebuilding both ways. The vulnerable
  range was actually "16.0.0 - 16.3.7", so **16.3.8** (a stable patch
  release already covering the fix) was available and builds clean;
  used that instead of jumping to `latest`. Verified with a full
  `STATIC_EXPORT=1 next build` both before and after.
  - 7 vulnerabilities remain, all in one devDependency chain
    (`braces` → `micromatch` → `fast-glob` → `eslint-config-next` /
    `patch-package`) that only `npm audit fix --force` touches — a
    breaking change to lint tooling, not anything shipped to
    production. Left for a deliberate choice, not applied blindly.
- **Audited and found solid, no changes needed**: SQL injection (100%
  parameterized queries, no string-built SQL anywhere), NoSQL injection
  (Mongo filter values are always route-param strings, never raw
  request bodies), password hashing (bcrypt, 12 rounds, constant-time
  dummy-hash comparison against user enumeration), refresh tokens
  (cryptographically random, SHA-256-hashed before storage, revocable),
  secrets (GCP Secret Manager via `secretKeyRef`, nothing hardcoded,
  `.env*` properly gitignored), CORS (explicit production allowlist,
  correctly set to the real `mindmesh-edu.web.app` origin), security
  headers (helmet + strict CSP), structured logging (pino redaction
  already covers `Authorization`, `password`, `passwordHash`), error
  responses (generic message + requestId to clients, full detail only
  server-side), session/answer submission (ownership verified against
  the JWT's own studentId, not a trusted URL param), and the
  adaptive-engine Cloud Run service (no app-level auth on `/estimate`
  or `/next-question`, but confirmed **not** a gap: its Cloud Run IAM
  policy has no `allUsers` binding — direct public requests get a 403
  from GCP's own layer before reaching the FastAPI app at all — while
  the main `api` service is correctly the opposite, public via
  `allUsers`).
- **Flagged, not changed** (judgment calls, not bugs): the global and
  per-route `express-rate-limit` instances all use the default
  in-memory store, so limits are enforced per-instance, not globally —
  on Cloud Run's `maxScale: 2` this means the real ceiling can be up to
  2x the documented number, and resets on any new instance/cold start.
  `ioredis` is already a dependency and already connected for other
  purposes, so swapping to a Redis-backed store (`rate-limit-redis`) is
  a contained follow-up, not done here since it's a new dependency +
  infra-behavior change the project owner should sign off on, not
  something to add silently during a hardening pass.

## 2026-10-12 (4)

- **Fixed 3 silent content-loss bugs from the grade-5 push (entry 3),
  found by auditing raw pre-merge content instead of trusting the
  post-merge dup-check.** After seeding grade 5, a routine production
  seed-run's printed per-grade counts showed `social_studies Grade 8`
  had dropped from 32 to 31 — a grade I hadn't touched. Root cause: a
  new grade-5 `ss-5-us-constitution` fact ("The Constitutional
  Convention of 1787 was held to:") used the exact same prompt text as
  an existing grade-8 fact; `seed.ts`'s merge-dedup keeps whichever
  side it reaches first and silently drops the rest, and since grade 8
  appears earlier in `seed-expansion.ts`, the grade-5 addition should
  have been the one dropped — instead the *existing* grade-8 question
  vanished, because `seed-expansion.ts`'s grade-8 section is actually
  interleaved earlier in file-write order than it looks from the
  section comments. Reworded the grade-5 prompt to be distinguishable.
  - Built a proper pre-merge collision scanner (importing
    `generatedQuestions`/`expansionQuestions` directly, not the
    post-merge `questions` export) and found two more real drops from
    the same push: a grade-5 world-geography question that collided
    with a hand-written grade-5 question in `seed.ts` (so my new
    question silently never got added at all), and two grade-3
    `sci-3-life-cycles-adv` ordering questions (ladybug, dragonfly)
    that collided with identically-worded grade-2 ones — fixed by
    making the grade-3 prompt reference "complete metamorphosis"
    instead of the generic "life cycle" phrasing grade 2 uses.
  - **This documents a real gap**: the dup-check script used all
    session (`import { questions } from seed.js`) checks the
    *already-merged, already-deduplicated* array, so it reports 0
    duplicates by construction even when real content is being
    silently dropped — it was never actually capable of catching this
    bug class, despite having been run before every single commit this
    session. Documented the correct pre-merge scanning approach in
    CLAUDE.md and added it to the standard checkpoint procedure.
  - Verified with the new scanner: 0 remaining pre-merge collisions.
    Re-seeded production with the restored content (grade 8 social
    studies back to 32, grade 5 social studies now 52 instead of 51).

## 2026-10-12 (3)

- **Grade 5 non-math toward the 1500 target: science 73 → 90, social
  studies 38 → 51, ELA 54 → 77.** Expanded `sci-5-matter-properties`
  (+4 physical/chemical change examples), `sci-5-mixtures-solutions`
  (+3 facts), `sci-5-solar-system` (+3 facts: asteroid belt, moons,
  ring planets), `sci-5-human-body-systems` (+2 real systems:
  excretory, immune), `sci-5-ecosystems-adv` (+3 symbiosis examples).
  `ss-5-american-revolution` (+3), `ss-5-us-constitution` (+3),
  `ss-5-civil-war-basics` (+3), `ss-5-world-geography` (+3),
  `ss-5-immigration` (+2). `ela-5-theme` (+2 stories), `ela-5-inference`
  (+2), `ela-5-compare-contrast` (+2 pairs), `ela-5-author-purpose`
  (+3), `ela-5-vocabulary-advanced` (+4), `ela-5-evidence-claims` (+2
  claims, 4 questions each).
  - Caught and fixed a real bug introduced mid-edit: adding 2 new claims
    to `ela-5-evidence-claims` pushed its "which claim does this
    evidence support" question from 4 options to 6, since the distractor
    list was every *other* claim in the array rather than a capped
    sample — `db:verify`'s ajv schema check caught it immediately
    (`multiple_choice has 6 options, expected 4`). Fixed by switching to
    the same `distractorsExcl(items, item, 2, idx)` pattern used
    elsewhere in this file, which stays correct regardless of how many
    claims the array grows to.
  - Verified: 0 structural/arithmetic errors, 0 exact-duplicate prompts
    across 23,781 questions in the full seeded set.
  - Seeded to production.

Grade 5 non-math total: 165 → 218. Moving to grade 6 next.

## 2026-10-12 (2)

- **Grade 4 non-math toward the 1500 target: science 75 → 94, social
  studies 50 → 60, ELA 72 → 102.** Expanded `sci-4-animal-adaptations`
  (+7 animals: eagle, beaver, pufferfish, dolphin, kangaroo, mole,
  panda), `sci-4-electricity-basics` (+4 materials, +3 circuit terms:
  series/parallel circuit, fuse), `sci-4-energy-forms` (+4
  transformations), `sci-4-rocks-minerals` (+1 property: magnetism).
  `ss-4-colonial-america` (+2 events: Boston Tea Party, Constitution
  signed — inserted in correct chronological position, not just
  appended, since this skill's ordering question depends on it; +2
  causes), `ss-4-supply-demand` (+4 terms, +2 scenarios).
  `ela-4-vocabulary-roots` (+4 affixes), `ela-4-literary-elements` (+2
  stories, 4 questions each), `ela-4-point-of-view` (+4 passages),
  `ela-4-informational-text` (+2 passages), `ela-4-compare-texts` (+3
  comparisons — the smallest skill, so proportionally the biggest gain).
  `ss-4-us-regions` and `ela-4-text-structure` were left untouched —
  both are built on a fixed, complete real-world category set (the 5
  U.S. census regions; the 5 standard informational text structures)
  that can't be widened without inventing a 6th thing that isn't real.
  - Verified: 0 structural/arithmetic errors, 0 exact-duplicate prompts
    across 23,729 questions in the full seeded set.
  - Seeded to production.

Grade 4 non-math total: 197 → 256. Moving to grade 5 next.

## 2026-10-12

- **Grade 3 non-math toward the 1500 target: science 85 → 128, social
  studies 27 → 40, ELA 76 → 108.** Expanded `sci-3-ecosystems` (more
  producer/consumer/decomposer organisms, more abiotic/biotic
  examples), `sci-3-food-chains` (+3 chains: desert, Arctic, grassland),
  `sci-3-forces-motion` (+4 facts), `sci-3-earth-changes` (+3 changes:
  flood, sinkhole, glacier movement), `sci-3-life-cycles-adv` (+4
  insects: cricket, cockroach, beetle, moth). `ss-3-economics-basics`
  (+4: goods vs. services, saving, opportunity cost),
  `ss-3-state-geography` (+3: Alaska/Hawaii, Florida, the Midwest),
  `ss-3-native-americans` (+3), `ss-3-communities-change` (+3: primary
  sources, oral history). `ela-3-context-clues-adv` (+5 words),
  `ela-3-figurative-language` (+5 examples), `ela-3-main-idea-details`
  (+2 passages: octopus intelligence, volunteering),
  `ela-3-parts-of-speech-adv` (+4 words per category),
  `ela-3-writing-paragraphs` (+2 topic examples), `ela-3-text-connections`
  (+3 items).
  - Caught and fixed a pre-existing subject-verb agreement bug in
    `sci-3-ecosystems` found via `db:verify`'s near-dup scan: "Rocks is
    an example of..." — renamed the item to "A rock" (singular, like
    every other item in that list) rather than special-casing the verb.
  - Verified: 0 structural/arithmetic errors, 0 exact-duplicate prompts
    across 23,670 questions in the full seeded set.
  - Seeded to production.

Grade 3 non-math total: 188 → 276. Moving to grade 4 next.

## 2026-10-11 (37)

- **Rewrote `deploy-prod.yml` to actually target production.** Triggering
  it to ship the multi_select/ordering/matching fix (entry 35) failed
  immediately on a "Check Vercel secrets" step — the workflow still
  targeted Vercel (web) + Railway (API/adaptive-engine), a hosting plan
  abandoned back on 2026-09-07 in favor of the real infra (Cloud Run for
  API/adaptive-engine, Firebase Hosting for web, both in GCP project
  `mindmesh-edu`) that this session has been using via IAP tunnel all
  along — nobody had ever come back and updated the workflow to match.
  - Corrected the record too: CLAUDE.md previously said the API ran on
    the `mindmesh-backend` Compute Engine VM — it doesn't; that VM hosts
    only the Postgres/MongoDB databases, the API itself runs on Cloud Run.
  - New workflow: same build/typecheck/lint/test gate as before, then
    authenticates to GCP with the `mindmesh-deploy` service account key
    already sitting in the `FIREBASE_SERVICE_ACCOUNT` secret (unused
    since the 2026-09-07 pivot), builds+pushes Docker images to Artifact
    Registry, deploys both to Cloud Run by commit SHA (traceable/
    rollback-able), then builds the web static export against the live
    Cloud Run API URL and deploys it to Firebase Hosting.
  - That service account needs 3 new IAM grants beyond its existing
    `roles/firebasehosting.admin` (`run.admin`,
    `artifactregistry.writer`, and `iam.serviceAccountUser` scoped to the
    Cloud Run services' runtime SA) — a permission grant isn't something
    to run unprompted, so these are documented with exact commands in
    CLAUDE.md "Deploying code" for the project owner to run by hand.
    `deploy-prod.yml` cannot succeed until they're granted.
  - `deploy-dev.yml` has the identical Vercel/Railway staleness and was
    left alone — nothing currently depends on it; noted in CLAUDE.md for
    whoever needs a working dev pipeline next.

## 2026-10-11 (36)

- **Grade 2 non-math toward the 1500 target: science 118 → 191, social
  studies 46 → 71, ELA 164 → 245.** Expanded `sci-2-habitats` with 6
  more real biomes (rainforest, mountain, cave, coral reef, savanna),
  `sci-2-states-of-matter`'s everyday-object examples, `sci-2-landforms`
  with 6 more landform types (plain, delta, cliff, bay, glacier,
  strait), `sci-2-life-cycles` with 4 more animals (ladybug, dragonfly,
  sea turtle, dog), and `sci-2-light-sound` with 7 more real facts
  (translucent materials, sound-speed-through-solids, reflection vs.
  refraction, echoes, pitch). `ss-2-government-basics` (+6 facts:
  citizenship, taxes, the Constitution), `ss-2-historical-figures` (+6:
  Armstrong, Earhart, Columbus, Keller, Chavez, Sacagawea),
  `ss-2-world-cultures` (+3 examples), `ss-2-map-skills` (+4: equator,
  compass intercardinal directions, globes, latitude).
  `ela-2-compound-words` (+8 words), `ela-2-prefixes-suffixes` (+3
  prefixes: mis-/over-/under-, +3 suffixes: -able/-ness/-ous),
  `ela-2-reading-details` (+2 passages), `ela-2-parts-of-speech` (+4
  words per category, +2 sentence sets), `ela-2-punctuation` (+3
  items), `ela-2-context-clues` (+4 items).
  - Verified: 0 structural/arithmetic errors, 0 exact-duplicate prompts
    across 23,580 questions in the full seeded set.
  - Seeded to production.

Grade 2 non-math total: 328 → 507. Moving to grade 3 next.

## 2026-10-11 (35)

- **Fixed: multi_select, ordering, and matching questions showed no
  options at all** ("some questions in math with some options to
  choose is not appearing properly"). `apps/web/src/app/session/page.tsx`'s
  `isMultiChoice` check only recognized `multiple_choice`/`true_false`,
  so the other three question types fell through to the free-response
  text input with zero visible choices — the student had nothing to
  click and no way to answer correctly. Affects 90 math questions (59
  multi_select, 17 ordering, 14 matching) plus the same three types
  across science/social_studies/ela.
  - Added dedicated UI for each type: multi_select renders as
    checkbox-style toggle tiles (several can be correct); ordering
    renders a click-to-place palette plus a "your order" list; matching
    renders two columns (click a left item, then its match on the
    right). All three were previously untested by e2e — the session
    spec only ever clicked `.answer-tile` and asserted the first one
    existed, which still passed with zero real options rendered.
  - **Found and fixed a second, independent bug while reading the
    surrounding code**: `question.repository.ts`'s `toDTO()` (which
    strips correct-answer info before a question reaches the client)
    had no case for `multi_select` — it fell through to the generic
    "matching: no answer to strip" default, which sent `isCorrect`
    straight to the browser for every multi_select question. A student
    could've read the correct answers directly from the network
    response before answering. Added an explicit case (shared with
    multiple_choice/true_false) and a regression test. Also added the
    missing `MultiSelectQuestion` variant to the `QuestionDTO` type in
    `packages/shared-types` — the type union didn't even have a shape
    for it, which is how this went unnoticed.
  - ordering/matching items arrive from the API in their already-correct
    order (positions/pairing are stripped, but array order isn't) — the
    frontend now shuffles them for display with a stable per-question-id
    hash, otherwise the correct order/pairing would just be visually
    obvious.
  - Added an e2e test (`06-session.spec.ts`) that drives a real session
    through a skill with one of each type (`math-1-shapes-2d-3d`) and
    asserts the free-text input never appears for them — this is the
    regression test that would have caught the original bug.
  - **Also fixed, found via the same test**: `SCARCE_SKILL_ID` in
    `06-session.spec.ts` (`math-2-subtract-within-20`, used by 4 other
    tests to exercise the pool-exhaustion completion path) had silently
    grown from 3 to 85 questions during this session's earlier grade-2
    math widening — breaking those 4 tests' premise without anyone
    noticing until the full suite was run. Repointed to
    `ela-7-character-development` (still 3 questions); left a comment
    explaining the fragility so the next widening pass doesn't repeat it.
  - **Found, not fixed (pre-existing, out of scope)**: the
    "reloading a session page twice quickly does not crash" test fails
    consistently (3/3 runs) on the `mobile` (iPhone-14-viewport) project
    only — passes consistently on desktop chromium. Reproduced with the
    *original* SCARCE_SKILL_ID too, so it predates today's changes
    entirely; it's a real, narrow, viewport-specific race somewhere in
    session start/reload handling that needs its own investigation.
  - Verified: full `apps/api` test suite (223 tests) and the full
    `06-session.spec.ts` e2e suite (minus the pre-existing mobile flake
    above) pass on a fresh local stack; screenshots confirm clean MC
    layout and correct version-string injection (`v1.28.0`).



- **Grade 1 ELA toward the 1500 target: 199 → 309**, completing grade
  1's non-math push. Expanded `ela-1-sight-words` with ~45 more
  first-grade-appropriate high-frequency words and in-context
  sentences (about, after, always, around, before, carry, every,
  found, know, open, read, think, write, etc.) — caught and removed
  two accidental duplicates ("again", "goes") that would have
  collided with words already in the list. Added 12 new short reading
  passages to `ela-1-main-idea` (ants working together, a bike-safety
  routine, penguins swimming, bees and pollination, a volcano forming,
  etc.) — genuinely the most scalable of the six skills since each
  passage is simply a new short, true, age-appropriate story. Also
  widened `ela-1-sentence-structure`'s complete/incomplete sentence
  banks (10→19 / 8→12), `ela-1-capitalization`'s proper-noun and
  sentence-start examples (8→16 / 6→10), and rounded out
  `ela-1-phonics-long-vowels`'s sparser e/u word lists with more real
  silent-e words (scene; dune, June, flute, prune, fuse) alongside
  more a/i/o words.
  - Verified: 0 structural/arithmetic errors, 0 exact-duplicate
    prompts across 23,403 questions in the full seeded set.
  - Seeded to production.

**Grade 1 is now fully pushed**: science 90→189, social studies
54→81, ELA 199→309 (grade 1 non-math total 579, up from 343). None
reached 1500 — consistent with Kindergarten's finding, the real
content ceiling for grade-1-level material sits well below that
target across all three subjects. Math stays at 2447 (already
widened earlier this session). Moving to grade 2 next.

## 2026-10-11 (33)

- **Grade 1 social studies toward the 1500 target: 54 → 81.**
  Expanded `ss-1-community-helpers`'s job bank (12→22: nurse,
  paramedic, pharmacist, electrician, plumber, garbage collector,
  lifeguard, baker, pilot, judge), `ss-1-neighborhoods`'s places
  (8→14: bank, restaurant, community center, gas station, bakery,
  farmers market, animal shelter) and citizenship examples (6→10:
  taking turns, helping a lost pet, recycling, thanking a community
  helper), and `ss-1-basic-geography`'s map vocabulary (5→11: map
  key/legend, mountain, river, lake, island, border).
  - Fixed a grammar bug caught while adding "animal shelter": the
    neighborhood-places true/false template hardcoded the article
    "A" (`A animal shelter is...`); now picks "A"/"An" based on
    whether the place starts with a vowel sound.
  - `continents` (7) and `oceans` (5) were left untouched — these are
    the actual, complete, fixed set of Earth's continents/oceans, not
    a pool that can be widened without becoming factually wrong.
  - Verified: 0 structural/arithmetic errors, 0 exact-duplicate
    prompts across 23,293 questions in the full seeded set.
  - Seeded to production.

Grade 1 social studies' real ceiling (81) is lower than science's
(189) because two of its three skills are built on small, fixed
real-world fact sets (7 continents, 5 oceans) rather than open-ended
example pools — consistent with this session's "report honest
ceilings" approach. Grade 1 ELA (199 across 6 skills) is next.

## 2026-10-11 (32)

- **Grade 1 science toward the 1500 target: 90 → 189.** Expanded
  `sci-1-animal-needs`'s three fact banks (food 17→34 animals, breathing
  8→15 animals, shelter 20→27 animals), `sci-1-plant-growth`'s plant
  examples (6→20, each with a genuine distinct adaptation detail),
  `sci-1-pushes-pulls`'s push/pull actions (12→24) and force-effect
  examples (5→15, reusing the 5 effect categories with new real
  examples since the category set itself is a fixed, complete
  curriculum concept), and `sci-1-weather-patterns`'s weather types
  (6→12: added foggy, humid, frosty, hailing, drizzly, hazy) and
  measuring tools (5→9: added hygrometer, weather satellite, weather
  balloon, snow gauge).
  - Caught and removed a duplicate "rabbit" entry in `animalFoodFacts`
    before verification — the prompt (`What does a ${animal} eat?`)
    doesn't include the `eats` detail text, so reusing an animal name
    would have produced an identical prompt regardless of different
    fact content.
  - `seasons` (4) and plant `needs`/`parts` (5 each) were left
    untouched — these are fixed, complete curriculum concept sets for
    grade 1 (the 4 actual seasons; the 5 plant parts taught at this
    grade), not pools that can be widened without going off-grade.
  - Verified: 0 structural/arithmetic errors, 0 exact-duplicate prompts
    across all 23,266 questions in the full seeded set.
  - Also added a "Production access" and "Question-bank content
    generation" section to this repo's `CLAUDE.md`, capturing the IAP
    tunnel pattern, the missing-migration-runner fact, field-name
    gotchas (`gradeLevel`/`prompt.text`), every recurring content bug
    class hit so far this session, and the standard checkpoint
    procedure — so this doesn't have to be rediscovered next session.
  - Seeded to production.

Grade 1 science is next up for social studies (54 total across 3
skills) and ELA (199 total across 6 skills), continuing the same
grade-by-grade push with honest ceiling reporting.

## 2026-10-11 (31)

- **K ELA toward the 1500 target: 298 → 431**, completing the K push.
  Added ~30 more sight words with sentence contexts (he/she/they, here/
  there/where/what/who/when, help/find/make/know, etc.), 10 more rhyming
  word families (-ake, -ail, -ay, -ick, -ock, -ing, -ink, -ore, -ice,
  -ow) and widened the per-family base-word sampling, and gave
  print-concepts a real second dimension (12 example sentences ×
  capitalization + sentence-order questions, instead of one fixed
  example of each).
  - Caught the same static-prompt bug shape one more time while adding
    the new print-concepts questions ("Which sentence starts with a
    capital letter correctly?" repeated identically across all 12
    example sentences) — fixed by quoting the specific sentence
    variant being asked about directly in the prompt.
  - Verified: 0 structural errors, 0 duplicate prompts (2,660 questions
    in the full file).
  - Seeded to production.

**Kindergarten is now fully pushed**: science 168→542, social studies
89→198, ELA 298→431 (K total 1,171, up from 555). None reached 1500 —
the real ceiling for K-level content is well below that, consistent
across all three subjects and confirmed rather than assumed. Math stays
untouched at 411 (K's math ceiling was already established earlier this
session). Moving to grade 1 next.

## 2026-10-11 (30)

- **K social studies toward the 1500 target: 89 → 195.** Expanded
  family roles (9 → 18: great-grandparents, step-parents, twins,
  niece/nephew, guardian), classroom rules (7 → 17) and responsibilities
  (5 → 12), added a map-symbol-recognition angle (12 real map symbols
  and what they represent), and expanded holidays from 7 to 21 (added
  Mother's/Father's Day, Memorial Day, Veterans Day, Labor Day,
  Presidents' Day, St. Patrick's Day, Groundhog Day, Cinco de Mayo,
  Diwali, Hanukkah, Kwanzaa, Lunar New Year, Arbor Day, Flag Day).
  - Same real-ceiling finding as K science: K social studies' topics are
    inherently narrow (there just aren't 1500 genuine K-level facts
    about classroom rules or map symbols), so 195 reflects honest
    effort against real content limits, not an undersized push.
  - Verified: 0 structural errors, 0 duplicate prompts (2,527 questions
    in the full file).
  - Seeded to production.

## 2026-10-11 (29)

- **Begin pushing non-math subjects (ELA/science/social studies) toward a
  new 1500/subject/grade target**, a significant escalation from the
  ~150-250 realistic target negotiated earlier in the K-8 build-out.
  First round: K science 168 → 530, using the item/scenario-bank-
  enumeration technique (many real, true, distinct examples feeding the
  same question-angle patterns) rather than padding.
  - `sci-K-living-nonliving` scaled best (68 → 304) by expanding from
    16+16 hand-picked examples to ~95 living things and ~54 non-living
    things across clear categories (mammals, birds, reptiles/amphibians,
    fish, insects, plants; furniture, kitchenware, school supplies,
    toys, nature objects, tools) — genuinely distinct real instances,
    not reworded repeats.
  - `sci-K-seasons`, `sci-K-weather-basic`, and `sci-K-five-senses` grew
    via large scenario banks ("imagine you see X — which season/
    weather/sense is this?"), and `sci-K-plant-parts` via applying its
    4 real functions to 15 specific named plants (same transferable
    fact, genuinely different instance each time).
  - Caught a real bug via `verify-content.ts`: a new weather-scenario
    question built its wrong-answer list from all 4 other weather
    types instead of picking 3, producing 5-option questions.
  - **Real finding, as anticipated**: K science's genuine ceiling is
    ~500-600, not 1500 — of its 5 skills, only the "enumerate real
    instances" type (living/nonliving) had enough true distinct content
    to approach four digits; the other 4 are conceptually narrow
    (4 seasons, 5 senses, 4 plant parts, ~6 weather types) and topped
    out at 37-73 each despite genuine effort. Reported to the user
    rather than padding to hit the number; confirmed to continue the
    same honest-ceiling approach across all remaining grades/subjects.
  - Verified: 0 structural errors, 0 duplicate prompts (2,418 questions
    in the full file).
  - Seeded to production.

## 2026-10-10 (28)

- **Grade 8 math content, completing grade 8 — and with it, every grade
  in the "widen all subjects, all grades" build-out.** 8 skills, 2261
  questions, up from 48: exponent rules (product/quotient/power rules,
  zero and negative exponents), evaluating and identifying functions,
  rational vs. irrational number classification, multi-step linear
  equations (including variables on both sides), the Pythagorean
  theorem, scatter-plot correlation, slope from two points, and systems
  of linear equations.
  - Caught a real bug via `verify-content.ts`: the exponent product-rule
    and power-rule distractors used `m*n` and `m+n` as alternate
    exponents, which coincide whenever `m*n === m+n` (true at m=n=2,
    giving 4=4) — so the "wrong" answer was sometimes textually
    identical to the correct one. Fixed with offset-based distractors
    (correct exponent ± 1) that can never coincide with the correct
    value by construction, rather than another formula that might
    collide under different inputs.
  - Also rewrote a fragile slope-distractor implementation that used a
    `.replace()` string trick unlikely to work as intended, replacing
    it with a candidate-list-plus-dedup approach that provably can't
    emit a distractor equal to the correct answer or to another
    distractor.
  - Caught real scale problem on manual review, not from an error:
    `math-8-slope`'s 4-variable nested loop (x1,y1,x2,y2 each -10..10)
    produced 12,404 questions from one skill alone — about 30x any
    other skill in the file, serving no purpose once the 2000+ target
    was already clearly achievable. Capped it to 400, bringing the
    skill in line with the rest.
  - This round's prompt formats (exponent notation, "solve for x",
    slope between two points, Pythagorean word problems) don't match
    `verify-content.ts`'s simple regex checker, so wrote another
    independent re-verification with its own per-skill parser and
    expected-value logic. Zero mismatches across all 2,261 questions.
  - Verified: 0 structural errors, 0 duplicate prompts (2261/2261
    unique).
  - Seeded to production. **Grade 8 is now complete across all 4
    subjects** (math 2261 + science 40 + social_studies 32 + ela 31 ≈
    2360 total, up from ~48).

**This closes out the grade-by-grade "widen all subjects, all grades"
build-out that began with the Kindergarten round, and with it the
original "2000+ questions for grades 1, 4, and 7" request from the start
of this session.** Immediately after finishing grade 8, went back and
finished the one piece that request never got: grades 1 and 4 math had
been sitting at 945 and 630 generated questions since before the scope
expanded to all grades, both well under 2000. Widened the skills with
real combinatorial room (grade 1: comparing 2-digit numbers, add-within-
100, word problems, equal-sign equations, measuring length; grade 4:
multi-digit multiplication/division, add/subtract, area/perimeter,
fraction addition/subtraction, rounding/comparison) to 2,394 and 2,729
respectively — both over the literal target, using the same real-
combinatorics-or-explicit-lower-target principle applied throughout this
build-out, not padding.
- First attempt badly overshot (several grade-1 skills ballooned past
  1,200 each, the same "modulo filter too permissive relative to loop
  size" mistake caught and fixed in grade 8's slope skill) — recapped to
  stay proportionate with the rest.
- Caught one more real, previously-undetected bug while widening grade
  4's `fractions-equivalent`: every base fraction generated 3 variants
  (multiplying by 2, 3, or 4) sharing the exact same prompt text,
  differing only in hidden options — the by-now-familiar static-prompt
  shape, except this one predates this session's content work entirely
  and was invisible until now because `seed.ts`'s merge-time dedup had
  been silently discarding 2 of every 3 variants in production the whole
  time (not a correctness bug — the one survivor was always right — but
  real wasted authoring and silently undercounted volume). Fixed by
  naming the target denominator in the prompt.
- Wrote a further independent re-verification (fraction addition/
  subtraction, equivalent fractions, rounding, number comparison, length
  comparison) since none of those prompt formats match the simple regex
  checker either. Zero mismatches.
- Verified: 0 structural errors, 0 duplicate prompts in both grades
  after fixes.
- Seeded to production.

Every grade K-8 now has real content in all 4 subjects, with math
hitting the literal 2000+/subject target in every grade except
Kindergarten, where the combinatorial space (numbers to 20, 4-7 skills)
is genuinely too small for that target to mean anything — K's math was
built to be comprehensive within its real scope instead, the same
principle applied to every non-math subject all session.

## 2026-10-10 (27)

- **Grade 8 science, social studies, and ELA content — built from zero**
  against the skill catalog added in V10. Science 40 (Newton's laws,
  chemical reactions, DNA/heredity, evolution and natural selection,
  Earth's geologic history, stars/galaxies, electricity and magnetism,
  human impact on climate), social studies 32 (colonial America, the
  road to revolution, the Constitutional Convention, civics and the
  branches of government, westward expansion, slavery and abolition,
  the Civil War and Reconstruction, industrialization), ELA 31 (theme
  development, character analysis, author's craft and text structure,
  evaluating arguments, comparing genres/mediums, advanced figurative
  language, vocabulary nuance and connotation, research and source
  synthesis).
  - Caught two real bugs via TypeScript before they ever reached the
    content-verification step: a tuple-size cast mistake
    (`as [string, string, string]` on a 4-element array) and an array-
    literal type-inference failure from mixing tuple and object shapes
    in one `.map()` call, rewritten as a plain typed array of objects.
  - Verified: 0 structural errors, 0 duplicate prompts across the
    entire file (2,056 questions).
  - Seeded to production.

## 2026-10-10 (26)

- **Grade 6 math content, completing grade 6 across all 4 subjects** and
  reaching the 2000+/subject target for a fifth grade (after 7, 2, 3,
  and 5). 2762 questions across the 8 existing math-6 skills (absolute
  value, triangle/parallelogram/trapezoid area, fraction division,
  exponents, integer addition/subtraction, one-step equations, percent
  problems, ratio simplification and unit rates), up from 48.
  - None of this round's prompt formats match `verify-content.ts`'s
    simple "A op B = ?" regex (absolute value uses `|n|`, negative-
    number prompts use parentheses, equations ask to "solve for x,"
    area problems are word problems, exponents use `^`), so wrote
    another independent re-verification with its own parser and
    expected-value calculation for all 8 skills. Zero mismatches
    across all 2762 questions.
  - Caught one real bug via the normal structural checker: the
    exponents "what does {base}^3 mean" question had a hardcoded
    "3 × 3 × 3" distractor meant to represent a generic wrong pattern,
    which became identical to the correct answer whenever the actual
    base was 3. Fixed with a distractor that can't coincidentally match
    the correct answer at any base.
  - Verified: 0 structural errors, 0 duplicate prompts (2762/2762
    unique).
  - Seeded to production. **Grade 6 is now complete across all 4
    subjects** (math 2762 + science 56 + social_studies 35 + ela 41
    ≈ 2900 total, up from ~48) — only grade 8 remains.

## 2026-10-10 (25)

- **Grade 6 science, social studies, and ELA content — built from zero**
  against the skill catalog added in V10. Science 56 (scientific method,
  matter structure, energy transfer, wave properties, classification of
  living things, basic cell theory, the rock cycle, human impact on the
  environment), social studies 35 (early humans, river valley
  civilizations, early writing systems, ancient Greece and Rome, world
  religions, trade routes, geography tools), ELA 41 (theme, plot
  structure, point of view, figurative language, objective summarizing,
  argument writing, word relationships/connotation, citing evidence).
  - Caught one more cross-grade collision via `verify-content.ts`: a new
    `sci-6-rock-cycle` question ("How does igneous rock form?") had
    identical prompt text to an existing grade-4 question from earlier
    this session. Reworded to be distinct.
  - Verified: 0 structural errors, 0 duplicate prompts across the
    entire file (1,953 questions).
  - Seeded to production.

## 2026-10-10 (24)

- **Added V10 migration: ELA, science, and social studies skill catalogs
  for grades 6 and 8** — the last structural gap in the grade-by-grade
  build-out. Both grades previously had math skills only (from V7); no
  curriculum existed for the other three subjects at all. Adds 8
  standards-aligned skills per subject per grade (NGSS for science,
  NCSS for social studies, CCSS for ELA), matching the density used for
  grade 7 in V9, and sequenced to avoid topic overlap with grade 7's
  existing curriculum: grade 6 covers early-civilizations social
  studies (river valleys, ancient Greece/Rome, early writing) and
  foundational middle-school science (scientific method, matter
  structure, energy transfer, waves, classification); grade 8 covers
  US History from the colonial era through Reconstruction and
  higher-level science (Newton's laws, DNA/evolution, Earth's geologic
  history, electricity & magnetism).
  - Applied directly to production Postgres (no migration-runner script
    exists in the codebase — `db:migrate`'s `package.json` entry
    references a `runMigrations()` function that isn't actually defined
    anywhere; V7/V8/V9 were applied the same way, via a one-off script
    over the IAP tunnel). Verified: 8 skills landed in each of the 8
    new subject/grade combinations.
  - This unblocks content generation for the two remaining grades in
    the "widen all subjects, all grades" build-out — next up: building
    actual question content against these new skills for grades 6 and
    8, the last two grades.

## 2026-10-10 (23)

- **Grade 5 math content, completing grade 5 across all 4 subjects** and
  reaching the 2000+/subject target for a fourth grade (after 7, 2, and
  3). 2362 questions across 7 skills (fraction multiply/divide with real
  GCD-based simplification, decimal operations, rectangular-prism
  volume, coordinate-plane quadrants and point-reading, arithmetic/
  geometric/decreasing number patterns, order of operations), up from
  25. First pass landed at 1384; widened the sampling filters across
  all 7 skills (they were artificially conservative, not real limits)
  to reach 2362.
  - This round's arithmetic is genuinely harder to get wrong-but-
    plausible than prior grades: fraction simplification, decimal
    rounding, and 3-operand order-of-operations expressions all have
    more failure modes than simple two-number addition. The existing
    `verify-content.ts` arithmetic check only parses simple "A op B = ?"
    prompts, so it doesn't cover any of this round's math — wrote a
    separate one-off independent re-verification (its own GCD
    implementation, its own PEMDAS evaluator, its own sequence-rule
    detector) against all 2362 questions. Zero mismatches both before
    and after the widening pass.
  - Caught one structural bug via the normal structural checker: the
    coordinate-plane "what are its coordinates" distractor swapped x
    and y as a wrong answer, which equals the correct answer whenever
    x = y (e.g. point (4, 4) → swapped is also (4, 4)) — fixed with a
    fallback distractor for that case.
  - Verified: 0 structural errors from `verify-content.ts`, 0 errors
    from the independent arithmetic re-check, 2360/2362 unique prompts
    (2 are incidental decimal-subtraction collisions across different
    input pairs landing on the same displayed numbers — harmless, the
    merge step dedupes them same as always).
  - Seeded to production. **Grade 5 is now complete across all 4
    subjects** (math 2362 + science 73 + social_studies 38 + ela 46
    ≈ 2500 total, up from ~80) — next up: grades 6 and 8, which still
    need new skill-catalog migrations (zero ELA/science/social_studies
    skills exist for either) before content work can even start.

## 2026-10-10 (22)

- **Grade 5 science, social studies, and ELA content**, continuing the
  grade-by-grade build-out after K, 2, and 3. Science 12->62 (matter
  properties and physical/chemical change, mixtures & solutions, solar
  system, human body systems, advanced ecosystems with symbiosis/food
  webs/energy pyramids), social studies 12->29 (American Revolution, US
  Constitution, Civil War, world geography, immigration — the last one
  entirely new, no prior content existed), ELA 8->46 (theme, inference,
  compare & contrast, author's purpose, advanced vocabulary, evidence &
  claims — all six skills built from zero).
  - Caught and fixed three more instances of the "fewer than 4 real
    options" shape (physical vs. chemical change is genuinely binary so
    it became `tf()` instead of a padded `mc()`; a 3-type symbiosis
    classification and a 3-type author's-purpose classification both
    needed a 4th clearly-wrong filler).
  - Caught a real design flaw on manual review before it ever reached
    the structural checker: the first draft of `ela-5-evidence-claims`
    asked "does this evidence support the claim?" using only genuine
    supporting evidence, so every question's answer was trivially
    "yes" — not an actual assessment. Redesigned to "which of these
    three claims does this evidence support?", a real discrimination
    task.
  - Caught one cross-grade collision: a new `sci-5-human-body-systems`
    matching question had identical prompt text to an existing grade-7
    question, which would have been silently merged away. Reworded to
    be distinct.
  - Verified: 0 structural errors, 0 duplicate prompts across the
    entire file (1,821 questions).
  - Seeded to production.

## 2026-10-10 (21)

- **Grade 3 math content, completing grade 3 across all 4 subjects** and
  reaching the 2000+/subject target for a third grade (after 7 and 2).
  2419 questions across 9 skills (multiplication/division facts to
  12×12, unit fractions, fraction comparison, rectangle area/perimeter,
  rounding, multiples of 10, minute-precision time), up from 30.
  - First pass landed at 1417 — short of the target, since grade 3's
    catalog has fewer skills (9) than grade 2's (22). Rather than force
    it with padding, widened the skills that had real untapped
    combinatorial room: area and perimeter were sampling roughly 1/3-1/5
    of their 20×20 dimension grid (artificial caps, not a real
    limit) — removed the sampling and used the full 400-combo grid for
    both; tell-time-minute stepped by 3 minutes — switched to every
    single minute (12 × 60 = 720, genuinely how an analog clock
    actually works, not an arbitrary expansion). That brought the total
    to 2419.
  - Caught and fixed two more bugs via `verify-content.ts`: the
    by-now-familiar static-prompt pattern recurred in `fractions-unit`
    ("As a whole gets split into MORE equal parts..." repeated
    identically 8 times) — fixed by rewriting it to compare two specific
    named denominators instead of describing the concept generically;
    and `multiply-multiples-10` overlapped with `multiply-facts` at
    b=10 (both already covered that case via the full 1–12 times
    table) — skipped the redundant value.
  - Verified: 0 structural errors, 0 duplicate prompts (2419/2419
    unique).
  - Seeded to production. **Grade 3 is now complete across all 4
    subjects** (math 2419 + science 85 + social_studies 27 + ela 67 ≈
    2600 total, up from ~55) — next up: grade 5 (6 and 8 still need new
    skill-catalog migrations before content work can start there).

## 2026-10-10 (20)

- **Grade 3 science, social studies, and ELA content**, continuing the
  grade-by-grade build-out after K and 2. Science 9->76 (ecosystems,
  food chains, forces & motion, earth changes, advanced life cycles
  with complete/incomplete metamorphosis), social studies 7->25
  (economics, state geography, Native Americans, how communities
  change over time), ELA 9->67 (advanced context clues, figurative
  language, main idea & supporting details, advanced parts of speech,
  paragraph writing, text connections).
  - Caught and fixed a new bug shape via `verify-content.ts`: several
    genuinely binary facts (abiotic vs. biotic, fast vs. slow Earth
    changes, complete vs. incomplete metamorphosis) were written as
    `mc()` 4-option questions but only had 2 real values, so the option
    array came up short and TypeScript's own tuple-length check caught
    it at compile time before the content ever ran. Fixed by switching
    those to `tf()` (true/false) questions, which is the question type
    that actually fits binary content, rather than padding fake extra
    options onto something with only two real answers.
  - Also fixed the by-now-familiar too-few-real-options shape twice
    more (an ecosystem-role classification needing a 4th filler
    category, a food-chain "what comes next" question only using 2 of
    its 3 available distractors due to a stray `.slice(0, 2)`).
  - Verified: 0 structural errors, 0 duplicate prompts across the
    entire file (1,684 questions).
  - Seeded to production.

## 2026-10-10 (19)

- **Grade 2 math content, completing grade 2 across all 4 subjects** and
  reaching the literal 2000+/subject target for a second grade (after
  grade 7) — grade 2's math skill catalog is the richest of any grade
  (22 skills, numbers up to 1000), which gives it the same combinatorial
  headroom that made the target achievable for grade 7. 2334 questions
  generated (2076 after merging with existing hand-written content),
  up from 79, across all 22 skills: full exhaustive coverage for
  add/subtract-within-20 (231 pairs each, every valid combination),
  sampled-but-substantial coverage for the larger ranges (add/subtract
  within 100 and 1000, compare-3-digit, place value, read/write number
  words), and genuinely exhaustive small-domain coverage for arrays
  (10×10), tell-time (12 hours × 12 five-minute positions = 144),
  money (coin/bill combinations), and shapes/fractions.
  - Caught and fixed five real bugs via `verify-content.ts`, three of
    them genuinely new shapes (not just repeats of the K/grade-2-ELA
    patterns):
    - **Algebraically guaranteed degenerate formula**: the subtract-
      within-100 and subtract-within-1000 distractor-range formulas
      were `(k×a + c) % min(a, N)` — for any integer k, `k×a mod a`
      is always 0, so this collapses to a constant offset for the
      entire a ≤ N portion of the range (verified: subtract-within-100
      was generating "a - 4" for nearly every a from 4 to 50). Fixed
      with a two-step modulo: reduce mod a fixed prime unrelated to `a`
      first, so the value is already scrambled before the range-clamp
      step, which no longer has anything to cancel against.
    - **12-hour clock wraparound bug**: the "next hour" distractor for
      tell-time computed `h + 1` at h=12 instead of wrapping to 1,
      producing a nonsensical "13:00" as a multiple-choice option.
    - **Colliding distractor formula**: tell-time's two time-shift
      distractors both computed "5 minutes away" (once via +5, once via
      an absolute-value -5) which are the same clock position, so at
      the top of the hour (0 minutes) both produced "1:05" — an exact
      duplicate option.
    - The by-now-familiar **static-prompt** (parts-of-speech-style,
      caught in `ela-2-parts-of-speech` last round) and **fewer-than-4-
      real-categories** (`math-2-halves-thirds-fourths` only names 3
      fraction words) shapes also recurred here, same fixes applied.
  - Also fixed two singular/plural grammar slips caught on manual
    spot-check after the structural checks passed clean ("1 rows and 1
    columns", "1 objects") — a reminder that the automated tool catches
    structural and arithmetic defects, not every grammar issue; spot-
    checking sample output is still part of the process.
  - Verified: 0 structural errors, 0 duplicate prompts (2307/2307
    unique) across the full grade-2 math set, and the complete 8,800-
    question production bank still has 0 structural/arithmetic errors
    after the merge.
  - Seeded to production. **Grade 2 is now complete across all 4
    subjects** (math 2076 + science 118 + social_studies 46 + ela 164 =
    2404 total, up from 113) — next up: grade 3.

## 2026-10-09 (18)

- **Grade 2 science, social studies, and ELA content**, continuing the
  grade-by-grade build-out (K done, grade 2 next since it has the
  richest math skill catalog of any grade but was otherwise barely
  seeded). Science 12->108 (habitats, states of matter, landforms, life
  cycles, light & sound), social studies 8->42 (government basics,
  historical figures, world cultures, map skills), ELA 14->151
  (compound words, prefixes/suffixes, reading-details passages, parts of
  speech, punctuation, context clues).
  - Caught and fixed five real bugs via `verify-content.ts` before
    seeding, all variations on two now-familiar shapes:
    - **Fewer than 4 real options available**: `sci-2-states-of-matter`
      only has 3 actual states (solid/liquid/gas), so a 4-option MC
      needed a clearly-wrong 4th filler ("Not a state of matter at
      all") alongside the other two real states — the same shape as the
      square/rectangle bug fixed for grade K. Same fix applied to
      `ela-2-parts-of-speech`'s sentence-based questions (only 3 parts
      of speech covered).
    - **Static prompt text, only hidden options varying**:
      `ela-2-parts-of-speech`'s "Which word is a NOUN/VERB/ADJECTIVE?"
      loops repeated the same literal prompt 21 times — exactly the
      living/non-living and rhyming-pair bug pattern from the K round.
      Fixed the same way: embed the actual 4 options into the prompt
      text.
    - **Copy-paste variable bug**: `ela-2-compound-words`' distractor
      builder used the *correct* word's second half for every
      distractor instead of each distractor's own second half,
      producing duplicate option text whenever two distractor words
      shared a first half (e.g. "raincoat" and "rainbow" both start
      with "rain").
    - **Two categories sharing identical text**: the prefixes "un-" and
      "dis-" were both given the literal meaning "not / the opposite
      of," so whenever both appeared in the same question's options,
      the correct answer and a "wrong" answer read identically. Gave
      each a distinct, still-accurate phrasing.
  - Verified: 0 structural errors, 0 exact-duplicate prompts across the
    entire file (1,516 questions total).
  - Seeded to production.

## 2026-10-09 (17)

- **Kindergarten math content**, completing grade K (all 4 subjects).
  397 questions across all 7 K math skills (count-to-10, count-to-20,
  compare-numbers, add/subtract-within-5, shapes-2d, positional-words),
  up from 28. Combinatorially exhaustive within K's real scope — every
  after/before fact in range, every valid add/subtract-within-5 pair
  (both ways round), every distinct-number comparison pair, every shape
  x question-angle combination — rather than forced toward 2000, which
  isn't a real number for a 5-and-under number range.
  - Caught two real bugs via `verify-content.ts` before seeding: square
    and rectangle both have exactly 4 sides, so "Which shape has
    exactly 4 sides?" was genuinely ambiguous between them — worse, each
    shape's distractor pool included the other as a "wrong" answer that
    was actually also correct. Fixed by asking a disambiguated version
    for that pair specifically ("all sides the same length" for square,
    "not all the same length" for rectangle) instead of the ambiguous
    generic phrasing.
  - Verified: 0 structural errors, 0 duplicate prompts (397/397 unique),
    and every "A op B = ?" arithmetic prompt independently re-evaluated
    against its marked answer with zero mismatches.
  - Seeded to production. **Grade K is now complete across all 4
    subjects** (math 397 + science 168 + social_studies 86 + ela 298 =
    949 total, up from 65) — next up: grade 2.

## 2026-10-09 (16)

- **Kindergarten science, social studies, and ELA content — built from
  near-zero**, the first grade of a new "widen all subjects, all grades"
  build-out (the original grades-1/4/7 request is done; this extends the
  same treatment to K, 2, 3, 5, 6, and 8 one grade at a time, grade-by-
  grade across all 4 subjects per the user's chosen sequencing). K had
  only single-digit question counts per subject before this round (13
  science, 9 social_studies, 15 ela) since it had never been touched.
  Added: science 168 (living/non-living, seasons, plant parts, five
  senses, basic weather), social studies 86 (family, classroom rules and
  responsibilities, maps/globes, holidays and traditions), ELA 298
  (letter recognition across the full alphabet, phonemic awareness over
  46 CVC words, sight-word sentence completion, rhyming word families,
  print concepts). 30/70 standard/advanced split throughout, scaled to
  what's genuinely K-appropriate rather than forcing the literal 2000+
  target — K's concept pools are even smaller than grade 1's (e.g. only
  26 letters, 4 seasons, 5 senses), so the realistic non-math target
  established earlier this session applies here too, more so.
  - Caught and fixed two bugs of the same shape during verification:
    `sci-K-living-nonliving`'s "Which of these is a LIVING thing?" /
    "...NON-LIVING thing?" and `ela-K-rhyming`'s "Which pair of words
    rhymes?" were identical prompt text across 16 and 9 questions
    respectively — only the hidden multiple-choice options varied, so
    seed.ts's exact-text dedup would have silently kept only the first
    of each and dropped the rest. Fixed by embedding the actual item
    names / word pairs into the prompt text itself, which also happens
    to make the questions more legible as a classification/comparison
    task rather than a bare recall question.
  - Also caught a real correctness bug: the seasons "which comes after/
    before" generator excluded both the current season AND the correct
    answer from its distractor pool before checking the pool was still
    big enough, occasionally leaving only 2 distractors instead of 3 (8
    questions shipped with 3 options instead of 4). Fixed by drawing
    distractors from the full 4-season list excluding only the correct
    answer, which is exactly 3 remaining given there are only 4 seasons
    total.
  - Also fixed a grammar bug in the same seasons generator: a single
    generic "In {season}, {text}." explanation template only reads as a
    real sentence for the "nature" field; the "weather" and "clothing"
    fields are noun phrases, producing broken sentences like "In
    Spring, mild weather with some rain." Replaced with a field-aware
    sentence builder.
  - All caught via the `verify-content.ts` tool added this session —
    this is the first content round it actually ran against before
    seeding, rather than being retrofitted afterward.
  - Verified: 0 structural errors, 0 exact-duplicate prompts across the
    entire `seed-expansion.ts` file (1,215 questions total, not just the
    new K content).
  - Seeded to production.

## 2026-10-09 (15)

- **Fixed a serious answer-position bug in grade-1/4/7 ELA/science/social_
  studies content**: every `mc()` call site in `seed-expansion.ts` wrote its
  correct answer as the first array element for readability while authoring
  — 354 of 355 multiple-choice questions there had the correct answer at
  option A. The frontend renders options in stored order with no shuffle,
  so a student could score close to 100% on those skills by always picking
  "A" without reading the question. Found while running the new
  `verify-content.ts` tool's near-duplicate pass and spot-checking its
  output by hand. Math (`seed-generated.ts`) was already fine — it uses a
  position-varying helper (`arrangeFour`).
  - Fixed with a deterministic post-processing reshuffle
    (`rebalanceMultipleChoiceOptionOrder`) run once over the built question
    array, rather than rewriting all ~180 call sites — a pure reordering
    (option position + `a`/`b`/`c`/`d` id), `isCorrect` flags and option
    text untouched. Verified: distribution moved from `{0: 354, 1: 0, 2: 1,
    3: 0}` to `{0: 90, 1: 91, 2: 94, 3: 80}` (out of 355).
  - A milder related skew also exists in the same file's true/false
    questions (91 True-correct vs. 37 False-correct, ~71/29 instead of
    50/50) — this one isn't a pure reorder, fixing it means rewriting
    individual statements, so it's left for a follow-up round rather than
    rushed.
  - Reseeded to production (same total count, 5,625 — this changed option
    order only, not volume).

## 2026-10-09 (14)

- **Added automated content QA tooling** (`apps/api/src/lib/verify-content.ts`,
  run via `npm run db:verify` in apps/api) ahead of the K-8 curriculum
  build-out, so future content rounds get one real repeatable check instead
  of a throwaway script per round. Uses `ajv` for structural validation
  (exactly 4 options for multiple_choice, exactly 1 correct answer, valid
  ordering permutations, etc.), `string-similarity` for near-duplicate
  prompt detection, `text-readability` (Flesch-Kincaid) to flag prompts
  written well above their stated grade's reading level, and `mathjs` to
  independently re-evaluate simple arithmetic prompts against their marked
  answer.
  - First run surfaced that a naive similarity-only duplicate check is the
    wrong tool for templated content: comparing raw prompt-text similarity
    flagged ~59,000 false positives, since templated questions that differ
    by one number ("hand points to 1" vs "...points to 3") score high on
    string similarity despite being legitimately different questions.
    Refined it to only flag near-identical prompts that also share the same
    correct answer — the actual signature of a copy-paste/static-template
    bug — which cut it to ~1,400 real candidates.
  - That run also caught a real, previously-shipped bug: `math-1-partition-
    shapes` singularized "halves" via a blind `.replace(/s$/, '')`,
    producing "...each part is called a halve" in every true/false
    statement about cutting a shape in half. Fixed with an explicit
    singular-form map, and fixed "a octagon" → "an octagon" in the same
    generator while in there.
  - Ran against the full 5,625-question production bank: zero structural
    or arithmetic errors; this is the tool that will gate every content
    round going forward (K and the rest of the grade-by-grade build-out).

## 2026-10-09 (13)

- **Fixed two UI bugs found while dogfood-testing the grade-1 practice
  flow**:
  - **Submit Answer silently doing nothing on failure.** The handler
    (`apps/web/src/app/session/page.tsx`) reverted to the exact same
    "answering" screen on any error (expired token, network blip, 500)
    with only a `console.error` — from the student's seat, clicking
    Submit looked like it just didn't work. Added a visible error banner
    with a "Try again" action, and the selection is preserved so retrying
    is one tap.
  - **App version frozen at "v0.1.0" in the sidebar footer**
    (`SideNav.tsx`), hardcoded and never wired to `package.json` — stale
    since before this session's version-bump convention even started.
    Now read from `apps/web/package.json`'s `version` field at build
    time via a `NEXT_PUBLIC_APP_VERSION` env var set in `next.config.mjs`
    (not a direct `import` of package.json into the client component,
    which would have bundled its scripts/devDependencies into client JS).
    Verified the literal version string actually lands in the compiled
    output rather than staying as an unresolved `process.env` reference.

- **Correct/wrong answer flow redesigned for pace**: the feedback step
  used one blocking modal for both outcomes, which was reported as
  "slow" for the fast arithmetic grind a kid is often doing. Split it:
  - **Correct** now shows a small non-blocking toast (explanation + XP,
    top of screen) and auto-advances to the next question after 1.8s —
    or instantly if the student taps it — so a streak of correct answers
    doesn't require a click per question.
  - **Wrong** keeps the original blocking modal with the explanation and
    an explicit "Next Question" button, so a missed question still has
    to be read before moving on, rather than getting skimmed past at the
    same pace as a correct one.

## 2026-10-09 (12)

- **Grade 7 math content — built from zero, completing the grades 1/4/7
  content push's one subject where the literal "2000+, no duplicates"
  target was achievable.** 8 new generator blocks in
  `apps/api/src/lib/seed-generated.ts` (add/subtract rational numbers,
  multiply/divide rational numbers, two-step equations, linear
  expressions, proportional relationships, percent applications,
  probability, circles), reusing the same `mcNumeric`/`mcChoice`/
  `fractionDistractors`/`arrangeFour` helpers as the rest of the file,
  with the 30/70 standard/advanced split.
  - Caught and fixed two bugs during verification: the circles-area
    generator's formula-based distractors coincidentally collided with
    the correct answer at r=1 and r=2 (switched to delta-based
    distractors), and a dead no-op ternary in the linear-expressions
    prompt template.
  - Verified zero duplicate prompts, zero duplicate options, zero
    malformed multiple-choice questions, and 804 independently
    re-computed arithmetic answers with zero mismatches.
  - Seeded to production: math Grade 7 went from 48 → 2793 questions
    (2745 newly generated). Total question bank: 2880 → 5625.
  - **This confirms math is the one subject of the four where the
    original 2000+/subject target holds as literally stated** — the
    near-infinite space of valid arithmetic/algebra combinations is what
    makes it possible, unlike the fact-bounded content in ELA/science/
    social_studies (whose target was explicitly lowered to ~150-250/
    subject earlier this session). Grades 1 and 4 math still need the
    same widening to reach 2000+/subject — grade 7 was done first since
    it had zero existing math content to extend.

## 2026-10-09 (11)

- **Grade 7 science, social_studies, and ELA content — built from zero**,
  completing the grades 1/4/7 content push for all non-math subjects.
  Unlike grades 1 and 4 (which had existing hand-written content to
  extend), grade 7 had zero questions for these three subjects before
  this round, since the V9 migration just added their skill catalogs.
  Same pattern throughout: hand-curated, fact-accurate content (middle-
  school depth — cell biology, plate tectonics, genetics, government
  systems, figurative language, textual-evidence evaluation, etc.),
  30/70 standard/advanced split, verified zero duplicate prompts/options/
  sequence-items.
  - Caught and fixed one more real bug during verification: the
    figurative-language generator picked wrong-answer distractors by
    indexing into a 10-item example list that had repeating types
    (simile/metaphor/etc. each appeared twice) — occasionally landing on
    two distractors of the same type, producing duplicate option text.
    Fixed by drawing distractors from the 5 canonical type names directly
    instead of indexing into the (duplicated) examples list.
  - Seeded to production from zero: ELA 40, science 70, social_studies
    59 at grade 7. Total bank: 2711→2880.
  - **This completes the grades 1/4/7 content expansion for ELA,
    science, and social_studies.** Math (which can realistically reach
    the original 2000+/subject target via combinatorics, unlike these
    three) is the remaining piece of the original request.

## 2026-10-09 (10)

- **Grade 4 science, social_studies, and ELA content expansion** — same
  pattern as grade 1 (hand-curated fact banks, 30/70 standard/advanced
  split, verified zero duplicate prompts/options/sequence-items before
  seeding). Covers all 10 grade-4 non-math skills: science
  (animal-adaptations, electricity-basics, energy-forms, rocks-minerals),
  social_studies (colonial-america, supply-demand, us-regions), and ELA
  (compare-texts, informational-text, literary-elements, point-of-view,
  text-structure, vocabulary-roots). Seeded to production: science
  10→75, social_studies 7→50, ELA 10→72. Total bank: 2541→2711.

## 2026-10-09 (9)

- **Grade 1 science, social_studies, and ELA content expansion** — second
  phase of the grades 1/4/7 content push. A quick proof-of-pattern on one
  science skill (`sci-1-animal-needs`) surfaced a real feasibility finding
  before committing to the original "2000+ per subject" target for every
  subject: careful, fact-accurate curation for a narrow elementary topic
  tops out around 35-90 genuinely distinct questions per skill, nowhere
  near the ~500/skill needed to reach 2000 for a 4-skill subject — math
  can reach huge volumes because arithmetic has near-infinite true
  combinations, elementary facts don't. Agreed a realistic ~150-250/subject
  target for ELA/science/social_studies instead, keeping 2000+ for math.
  - New `apps/api/src/lib/seed-expansion.ts`: hand-curated fact banks
    (not formula-templated, since each fact must be independently true)
    for all 7 grade-1 non-math skills, each generating MC/TF/fill-blank/
    matching/ordering variants with a real 30/70 standard/above-grade-
    level split (tagged `standard`/`advanced`, not just harder-looking —
    the advanced tier draws on next-grade vocabulary and synthesis, e.g.
    herbivore/carnivore/omnivore terminology for a grade-1 animal-needs
    skill).
  - Found and fixed several of my own bugs during verification (not
    hypothetical — caught by the same duplicate-prompt/duplicate-option
    checks used throughout this project's content work): a handful of
    standard-tier question loops reused one static prompt string across
    every item in the loop (same bug class as earlier seed-generated.ts
    rounds), a nonsensical dead ternary in the sight-words generator where
    both branches produced identical text *and* leaked the answer into
    the question itself, and a weather "hottest season" question whose
    prompt text was wrong for 3 of the 4 seasons it was supposed to ask
    about.
  - Result, verified (zero duplicate prompts, zero duplicate options,
    every `ord` question's items confirmed unique) and seeded to
    production: science Grade 1 12→102, social_studies Grade 1 7→54, ELA
    Grade 1 13→199. Total bank: 2308→2541.

## 2026-10-09 (8)

- **Added grade-7 ELA, science, and social_studies curricula** — first
  step of a larger push to get every subject/skill at grades 1, 4, and 7
  to 2000+ non-duplicate practice questions, with 30% standard / 70%
  above-grade-level enrichment content. Grade 7 had only a math skill
  catalog (8 skills, from an earlier round); ELA/science/social_studies
  had zero skills defined for any middle-school grade anywhere in the
  codebase — not just missing questions, the skill-tree UI had nothing to
  show for those subject/grade pairs at all. Designed and added 8 skills
  each (24 total), standards-aligned: NGSS MS-LS/MS-ESS/MS-PS for science,
  CCSS RL.7/RI.7/W.7/L.7 for ELA, a typical 7th-grade World Geography &
  Cultures scope (NCSS strands) for social studies, matching the existing
  K-5 density pattern. Applied directly to the production database and
  verified: all 4 subjects now show 8 skills each at grade 7.
  - Grades 1 and 4 already had full 4-subject skill catalogs from earlier
    work — confirmed via direct inspection, correcting an initial
    assumption that science/social_studies were missing everywhere (an
    earlier grep used the full subject name as the skill-ID prefix; the
    actual convention is abbreviated, `sci-`/`ss-`, which the grep
    missed). Only grade 7 needed new curriculum design; all three grades
    need the actual content-generation push next.

## 2026-10-09 (7)

- **Found the actual reason "not working" reports kept recurring after
  three separate, each individually-correct fixes: my own deploy
  tooling, not the app.** `scripts/deploy-hosting.py` (the workaround for
  `firebase deploy` reliably getting SIGKILLed in this environment — see
  **Deploying the frontend** in `GCP_DEPLOYMENT.md`) had its Hosting
  config *hardcoded*, copy-pasted from `firebase.json` once, and never
  updated again. Every subsequent edit to `firebase.json` — including the
  SameSite cookie fix's supporting changes and two different attempts at
  fixing Cache-Control — was silently deployed with zero effect on the
  live site's actual headers, because the script never read the file it
  was supposedly deploying from. `/login` and every other page kept
  serving Firebase Hosting's default `max-age=3600`, so any browser that
  had loaded the page even once could keep replaying an hour-old, pre-fix
  JavaScript bundle on every retry — while my own verification always
  used a brand-new Playwright browser context with no prior cache, so it
  never once reproduced the problem.
  - Fixed the script to build its config by actually parsing
    `firebase.json`'s `hosting` block, rather than a hand-maintained
    duplicate, and committed it into the repo at `scripts/deploy-hosting.py`
    (previously lived only in an ephemeral scratch location).
  - Also found and fixed a second, real bug while tracking this down:
    Firebase Hosting silently ignores a `Cache-Control` set via a bare
    `**` wildcard rule for extensionless/HTML page routes (its *other*
    headers from the same rule apply fine, just not Cache-Control) and
    falls back to its own default — confirmed empirically against the
    live site, including a direct comparison against `alokasys-website`'s
    already-working deployment, not from documentation. `firebase.json`
    now lists every actual page route by name with its own
    `Cache-Control: public, max-age=0, must-revalidate` rule.
  - Verified via the raw response headers: `/login` and `/dashboard` now
    correctly return `max-age=0, must-revalidate` (always revalidates
    with the server) while `/_next/static/**` and hashed JS/CSS/fonts
    keep their `max-age=31536000, immutable` — and re-ran the full
    Playwright login→dashboard check one more time after this fix to
    confirm nothing regressed.

## 2026-10-09 (6)

- **Switched auth to a Bearer token, since cookies can't be made to work
  reliably cross-site at all.** The previous fix (async `getMe()` instead
  of the unreadable flag cookie) was correct but incomplete: tested with
  a real headless Safari (WebKit via Playwright) against the live site
  and found `context.cookies()` came back completely empty after a
  successful login — Safari's Intelligent Tracking Prevention rejects
  cross-site cookies outright, even `SameSite=None; Secure` ones. No
  cookie attribute fixes that; it's a deliberate privacy feature aimed
  at exactly this pattern (frontend and API on different domains).
  - `authenticate` (`middleware/auth.ts`) already checked for an
    `Authorization: Bearer` header before falling back to the cookie —
    zero backend middleware changes needed. Only had to stop stripping
    `accessToken` out of the login/register/demo/Google-SSO response
    bodies (`setAuthCookies` in `auth.router.ts`) so the frontend can
    actually get it.
  - Frontend: added `getAccessToken`/`setAccessToken`/`clearAccessToken`
    (sessionStorage-backed, not localStorage — doesn't outlive the tab)
    to `lib/auth.ts`. `apiFetch` (`lib/api.ts`), `getMe()`, and every
    login-establishing call site (login page's login + demo, the
    register page, Google SSO) now store the token on success and send
    it as `Authorization: Bearer <token>` — the httpOnly cookie is still
    sent too (`credentials: 'include'`) and still works fine wherever
    cross-site cookies aren't blocked (local dev), but the Bearer header
    is what actually works everywhere, cookies or not.
  - Verified with both Chromium and WebKit via Playwright against the
    live deployment: WebKit still shows zero cookies stored (confirming
    Safari really is blocking them), but every API call now succeeds via
    the Bearer header and both browsers land on `/dashboard`, not
    bounced back to `/login`.

## 2026-10-09 (5)

- **Actually fixed login this time** — verified end-to-end with a real
  headless Chromium session (Playwright) against the live deployment,
  since curl can't reproduce this class of bug at all. The previous
  SameSite fix was necessary but not sufficient: `isLoggedIn()`
  (`lib/auth.ts`) checked for the `logged_in` flag cookie via
  `document.cookie` — but that cookie is set on the *API's* domain
  (Cloud Run), and a cookie set by domain A is never readable via
  `document.cookie` by script running on domain B's page, regardless of
  SameSite/Secure/anything else. That's the browser's cookie storage
  model, not a configurable policy. `getMe()` made it worse by
  short-circuiting on `isLoggedIn()` *before* ever calling `/auth/me` — so
  even asking the server directly was never reached. Net effect: login
  POSTed fine, the browser briefly navigated to `/dashboard`, and
  `AuthGuard`'s synchronous `isLoggedIn()` check bounced it straight back
  to `/login` every time, for every account, on every grade.
  - Removed `isLoggedIn()` entirely (dead code now, no remaining
    callers). `getMe()` no longer short-circuits on it — it just calls
    `/auth/me` directly and lets a 401 be the real signal, which is what
    the httpOnly auth cookies (now correctly sent, per the SameSite fix)
    actually back. Added an optional `{ force: true }` to `getMe()` to
    bypass its cache for periodic re-checks.
  - `AuthGuard`'s mount check and periodic session-liveness poll, and the
    login page's "already signed in" redirect, all switched from the
    synchronous cookie check to the async `getMe()`/`getMe({force:true})`
    call.
  - Confirmed via Playwright against the live site: login → `/auth/me`
    200 → dashboard's curriculum-tree and gamification-stats calls all
    succeed → final URL is `/dashboard`, not bounced back to `/login`.

## 2026-10-09 (4)

- **Fixed the actual "not logging in" bug** — every login silently failed
  for every account on the live deployment, not just the grade-4 one
  reported. Root cause: the frontend (Firebase Hosting,
  `mindmesh-edu.web.app`) and API (Cloud Run, `*.run.app`) are on
  different registrable domains in production — a genuinely cross-SITE
  relationship, not just cross-origin. All three auth cookies
  (`refresh_token`, `access_token`, `logged_in`) were set with
  `SameSite=Lax`, which lets a cookie get *stored* after a cross-site POST
  but then blocks the browser from *sending it back* on the next
  cross-site `fetch()` — so the login call itself always returned 200,
  but the very next request (checking `/auth/me`, loading any page) went
  out with no cookie at all. Every curl-based test this session "passed"
  because curl doesn't enforce SameSite the way a real browser does; this
  needed an actual browser (or reading the raw `Set-Cookie` header) to
  catch, not an API-level smoke test.
  - Fixed in `setAuthCookies` (`auth.router.ts`): `SameSite=None; Secure`
    in production, keeping `SameSite=Lax` for local dev, where
    frontend/API share the same site (same host, different port) and Lax
    already worked — forcing `None` there would make the cookie invalid
    outright (`None` requires `Secure`, which is false locally).
  - Verified via the raw response headers post-deploy: all three cookies
    now carry `SameSite=None; Secure`.

## 2026-10-09 (3)

- **Fixed: "not signing in" reports for every non-grade-2 test student** —
  login itself always worked; the actual problem was
  `assertSubjectAccess` in `curriculum.router.ts`, which 403s any
  non-premium student browsing anything except Math Grade 2 (`"Free tier
  is limited to Math Grade 2"`). A student's grade-appropriate practice
  *session* (`POST /sessions`) was never gated by this at all and worked
  the whole time — only the Subjects/curriculum-browse UI was blocked, so
  it looked broken rather than paywalled. Marked all 9 K-8 roster test
  accounts `is_premium = true` in production so they can browse their own
  grade, same as a paying student would — left the free-tier gate itself
  untouched, since it's a deliberate product decision, not a bug.
  - Separately, while tracing this, found and fixed a real bug this
    surfaced: `/auth/me` never returned a student's `gradeLevel` at all,
    so the Dashboard page's "Continue Learning" section hardcoded Math
    Grade 2 for every student regardless of role or premium status — a
    premium 4th grader's dashboard would silently show an empty/wrong
    section — and the Subjects page's grade selector always opened on
    Grade 2 by default for the same reason. Added `gradeLevel` to the JWT
    payload (`issueTokens`, alongside the existing `studentId`/
    `isPremium`) and to `JwtPayload`'s shared type, and had both pages
    read the student's real grade from it instead of a hardcoded default.

## 2026-10-09 (2)

- **Fixed: teachers could never create a 6th/7th/8th grade classroom.**
  `V7__extend_grade_levels_6_to_8.sql` widened the `skills` and `students`
  tables' grade-level check constraints from K-5 to K-8, but missed the
  `classrooms` table — it kept its original K-5-only constraint, so
  `POST /classrooms` with `gradeLevel: "6"` (or 7/8) always 500'd on the
  DB constraint violation, for every teacher, everywhere, since the table
  was first created. Found while provisioning test student logins across
  every grade on the live deployment. Added
  `V8__extend_classrooms_grade_level_to_8.sql` (same widening, applied to
  `classrooms`) and ran it against the production database.
- Provisioned 9 real teacher-created test student accounts (one per grade
  K-8) against the live deployment for manual QA — not seeded fixtures,
  actual accounts created through the real teacher-provisioning flow.

## 2026-10-09

- **Deployed the full stack to GCP/Firebase (`mindmesh-edu`)** — the first
  time this app has actually run end-to-end outside local dev, after the
  Vercel+Railway pipeline sat blocked for weeks on missing account secrets.
  Architecture, chosen to avoid any managed service with a non-zero cost
  floor (ruled out Cloud SQL and Memorystore for Redis, neither of which
  has a free tier): a single free-tier `e2-micro` Compute Engine VM runs
  Postgres/MongoDB/Redis via the same Docker images as local dev; Cloud Run
  (scale-to-zero) runs the API and the Python adaptive-engine; the Next.js
  frontend is a static export on Firebase Hosting. Kafka was dropped
  entirely rather than replaced — `kafka.ts` already fails soft on a
  missing broker, so this costs zero functionality. Full writeup, including
  a per-service cost breakdown, in `GCP_DEPLOYMENT.md`.
  - Fixed several real bugs this surfaced, none of which code review or
    the existing test suite had ever caught, because nothing had ever
    actually run the built API container or called the adaptive-engine
    over a real network boundary before:
    - Root `postinstall: patch-package` crashed any production install
      (`npm ci --omit=dev`, exactly what both Dockerfiles run) —
      `patch-package` is a devDependency, so the binary doesn't exist once
      dev deps are omitted. Its one patch target (`@stryker-mutator/vitest-runner`)
      is itself dev-only, so this is a safe no-op in production. Fixed:
      `"postinstall": "patch-package || true"`.
    - `apps/api/Dockerfile` copied a per-package `node_modules` that npm
      workspaces hoisting never actually creates (`COPY --from=deps
      /app/apps/api/node_modules ...` — nothing is ever there; everything
      lives in the root `node_modules`, already copied the line above).
    - `apps/api/tsconfig.json` included `packages/shared-types/src`
      directly (for live cross-package type-checking in the editor), which
      widened TypeScript's inferred `rootDir` to the monorepo root and
      nested the compiled output at `dist/apps/api/src/server.js` instead
      of `dist/server.js` — silently breaking `node dist/server.js`/the
      Dockerfile's `CMD`, since `shared-types` already builds cleanly to
      its own `dist/index.js` and resolves via normal workspace package
      resolution. Removed the source-level include/path override entirely.
    - `services/adaptive-engine/Dockerfile` pinned `python:3.14-slim`,
      which predates numpy 2.2.1's published wheels, forcing a from-source
      build that fails outright. CI's own workflow already proves Python
      3.11 works; pinned the Dockerfile to match.
    - `AdaptiveEngineClient.fetch`'s new ID-token auth code (added so
      adaptive-engine could stay IAM-locked instead of public) called
      `Object.assign(headers, authHeaders)` where `authHeaders` is a
      WHATWG `Headers` instance, not a plain object — `Object.assign`
      silently copies nothing from it, so every call went out with no
      Authorization header at all. Fixed with
      `Object.fromEntries(authHeaders)`.
    - The adaptive-engine's Pydantic request/response models were all
      snake_case (`skill_id`, `current_theta`, ...) while
      `packages/shared-types/src/adaptive.ts` — the documented source of
      truth for this HTTP contract — is camelCase throughout. No test ever
      called the actual FastAPI routes (the Python unit tests only
      exercise the pure IRT math modules), so this had silently never
      worked; every real call 422'd and fell back to rule-based question
      selection, which the client treated as a quiet degraded mode rather
      than an error. Fixed with a shared `CamelModel` base
      (`alias_generator=to_camel, populate_by_name=True`) so both JSON
      parsing and FastAPI's response serialization now match the contract.
  - Verified with real traffic against the live deployment, not just
    tests: demo login, full practice-session start, answer submission, and
    a genuine adaptive-engine `next-question` round trip (confirmed via
    Cloud Run logs — `POST /next-question HTTP/1.1 200 OK`, not the
    rule-based fallback path).
  - `firebase deploy` reliably died (SIGKILL, no output, even with the
    sandbox override and a bare pseudo-TTY) for reasons not fully
    diagnosed — isolated to the mutating `deploy` subcommand specifically
    (`firebase login:list`/`projects:list`/`hosting:sites:list` all work
    fine). Deployed Hosting directly via its REST API instead
    (create version → populateFiles → upload → finalize → release),
    bypassing the CLI entirely.

## 2026-10-05

- **Added `ENABLE_TEACHER_LOGIN` kill-switch for teacher accounts**, default
  `true`. When set to `false`:
  - `AuthService.registerTeacher`, `login` (for an existing teacher user),
    `googleLoginWithCode` (both the new-teacher-account branch and an
    existing teacher logging in via Google), and `refreshTokens` (for a
    teacher's refresh token — revokes it rather than leaving it refreshable,
    so an already-issued session can't just keep extending itself past the
    flag flip) all reject with 403. Student/parent accounts are completely
    unaffected on every one of those paths.
  - Frontend gets a parallel `NEXT_PUBLIC_ENABLE_TEACHER_LOGIN` build-time
    flag (same default-true-unless-'false' convention as the existing
    `NEXT_PUBLIC_GOOGLE_CLIENT_ID`/`NEXT_PUBLIC_API_URL`, since there's no
    runtime way for a pre-login page to ask the API for flag state): hides
    the login page's teacher/student role toggle (forces student), the
    teacher Google SSO button, and the "Create a teacher account" links on
    both `/login` and `/register/student`; `/register` shows a "temporarily
    unavailable" message instead of the form; `/classroom` shows the same
    instead of the roster UI; `SideNav` drops the Classroom link even for an
    already-logged-in teacher session.
  - Added 11 new unit tests covering both the flag-on (unaffected) and
    flag-off (blocked) case for every one of the five backend enforcement
    points; all 221 API unit tests pass, typecheck and lint clean on both
    `apps/api` and `apps/web`, and `next build` succeeds.
  - Deliberately did not add flag-checks to the already-role-gated classroom
    API routes themselves (`requireRole('teacher')` on those is unaffected
    by this flag) — the login/registration/refresh blocks are the real
    kill-switch; a teacher whose access token is still live when the flag
    flips keeps that one short-lived (15 min default) session, same as any
    other `JWT_EXPIRY` window, and can't renew it afterward.

## 2026-10-04

- **Added 1,230 more Grade 1/4 Math questions** (requested: 600 — the
  underlying combinatorial space for most skills turned out to have far
  more headroom than the previous pass used). Widened `seed-generated.ts`'s
  existing generators rather than writing new ones: raised per-skill caps,
  widened numeric ranges and step sizes (e.g. `add-within-20` went from one
  fixed `b` per `a` to every valid `(a,b)` pair; `place-value-tens` now
  covers every two-digit number instead of a stride sample), and extended
  several fixed lists (names/items for word problems, degree values for
  angle classification, conversion facts, geometry true/false statements,
  symmetry shapes) that were previously the binding constraint rather than
  the loop's `cap`.
  - Fixed one real correctness bug caught while widening
    `partition-shapes`: "fourths" and "quarters" both name 4 equal
    parts, so a wrong-answer pool built by excluding only the literal
    current name (not every name sharing the same part-count) could pick
    the *other* correct synonym as a "wrong" answer — making some
    generated false statements actually true. Fixed by excluding on
    part-count, not name.
  - Verified identically to the two prior generated-content passes:
    structural checks, zero duplicate option/distractor text, zero
    duplicate prompts, and this time 582 independently recomputed
    `a op b = ?` arithmetic facts (0 mismatches) — nearly double the
    previous pass's 347, simply from there being more such questions to
    check.
  - Total question bank: 988 → 2,218. Grade 1 skills now have 24-104
    questions each; Grade 4 skills have 19-92 each (the two outliers,
    `math-1-shapes-2d-3d` and `math-4-fractions-equivalent`, are capped by
    a genuinely small combinatorial space, not under-generation). Still
    not seeded into any database.

## 2026-10-01 (3)

- **Added 299 programmatically generated Grade 1/4 Math questions** (requested:
  "300+", net 299 after dedup against everything hand-written). Hand-authoring
  at this volume isn't how correctness should be guaranteed, so this is a
  different kind of change from the prior three passes: split the question-
  builder helpers (`mc`/`tf`/`fb`/`ms`/`ord`/`match`) out of `seed.ts` into a
  new `seed-helpers.ts`, and added `seed-generated.ts`, which deterministically
  enumerates fact families per skill (addition/subtraction/multiplication/
  division pairs, fraction equivalents, rounding targets, unit conversions,
  etc.) and computes every answer in code rather than by typing it — the
  generator's own arithmetic is the source of truth, not manual review.
  `seed.ts` merges the generated set in and drops any question whose prompt
  text exactly matches one that already exists (hand-written or earlier in
  the generated batch), per explicit instruction: no repeated or duplicate
  questions.
  - Verified with a stricter throwaway script than the previous three passes:
    structural checks (as before) **plus** zero duplicate option/distractor
    text within any single question, zero duplicate prompts across all 988
    questions in the bank, and an independent recomputation of 137 simple
    `a op b = ?` arithmetic facts against their marked-correct answer (0
    mismatches). That stricter pass caught and fixed:
    - **A genuine pre-existing bug**, unrelated to this session's additions:
      two hand-written Grade 1 questions ("8 + 7 = ?" and "7 + 8 = ?") had
      the wrong option marked correct (14 instead of 15) — the explanation
      text said 15 but `correctIndex` pointed at 14. Fixed both.
      One hand-written Grade 2 ELA question had the same wrong answer
      ("notebook") listed twice as an option instead of a real 4th
      distractor.
    - Two bugs in the new generator itself: the tell-time-hour generator's
      distractors collided into the same string at the 12 o'clock case, and
      the fractions-equivalent generator's two distractor formulas could
      coincide for certain numerator/denominator pairs. Both fixed at the
      generator level so the whole fact family is correct, not just the one
      instance that happened to be caught.
    - Six generic ordering/matching prompts (e.g. two different skills both
      literally titled "Match each term to its definition.") reused
      word-for-word across unrelated skills — gave each a skill-specific
      qualifier so prompt text is unique bank-wide, as requested.
  - Grade 1 skills now have 12-19 questions each (up from 6-8); Grade 4
    skills now have 11-18 each. Still not seeded into any database.

## 2026-10-01 (2)

- **Added 8 more Grade 1/4 Math skills, closing the remaining CCSS gaps from
  the previous pass.** New Grade 1 skills (6 questions each):
  `math-1-count-to-120` (1.NBT.A.1), `math-1-add-within-100` (1.NBT.C.4),
  `math-1-word-problems` (1.OA.A.1, unknowns in all positions),
  `math-1-equal-sign` (1.OA.D.7). New Grade 4 skills (6 each):
  `math-4-add-subtract-multidigit` (4.NBT.B.4 — a surprising gap: Grade 4
  had multiply/divide but no add/subtract-multidigit skill at all),
  `math-4-multiplicative-comparison` (4.OA.A.1/A.2, explicitly contrasting
  multiplicative vs. additive comparison per the standard's own wording),
  `math-4-fractions-multiply-whole` (4.NF.B.4), `math-4-symmetry` (4.G.A.3).
  Grade 1 is now 17 skills / 102 questions; Grade 4 is 16 skills / 96
  questions. Verified the same way as the prior two passes: 0 structural
  errors across all 701 questions, arithmetic hand-checked. Still not
  seeded into any database.

## 2026-10-01

- **Added 8 new Grade 1 and Grade 4 Math skills to close real CCSS curriculum
  gaps**, per explicit request after reviewing the gap list: Grade 1 had no
  shapes/geometry, length measurement, half-hour time, or halves/quarters
  partitioning; Grade 4 had no rounding, area/perimeter, patterns, or unit
  conversion.
  - New Grade 1 skills (added to `infra/postgres/seeds/S2__expanded_curriculum.sql`
    and seeded in `apps/api/src/lib/seed.ts`, 6 questions each):
    `math-1-shapes-2d-3d` (CCSS 1.G.A.1), `math-1-partition-shapes` (1.G.A.3),
    `math-1-measure-length` (1.MD.A.1/A.2), `math-1-represent-data` (1.MD.C.4).
  - New Grade 4 skills (6 questions each): `math-4-round-compare` (4.NBT.A.2/A.3),
    `math-4-area-perimeter` (4.MD.A.3), `math-4-patterns` (4.OA.C.5),
    `math-4-measurement-units` (4.MD.A.1/A.2).
  - Also closed a gap on an *existing* skill: `math-1-tell-time-hour`'s own
    name/description already promised half-hour coverage (CCSS 1.MD.B.3
    explicitly includes it) but every seeded question was hour-only. Added
    2 half-hour questions.
  - Grade 1 is now 13 skills / ~86 questions; Grade 4 is now 12 skills /
    ~76 questions. Verified the same way as 2026-09-30 (2): structural
    checks via a throwaway script (0 errors across 653 total questions) and
    hand-checked arithmetic. New skill rows use `ON CONFLICT (id) DO
    NOTHING`, matching the file's existing idempotent pattern. Not yet
    applied to any database — still no local Postgres/MongoDB reachable in
    this session.

## 2026-09-30 (2)

- **Expanded the Grade 1 and Grade 4 Math question bank and added the three
  missing interactive question types.** `seed.ts` only had helper functions
  for `mc`/`tf`/`fb` (multiple_choice/true_false/fill_blank) — `ordering`,
  `matching`, and `multi_select` were fully supported by the app
  (session.service.ts's `evaluateAnswer`, the shared Question types) but had
  zero questions using them anywhere in the seed file. Added `ord()`,
  `match()`, and `ms()` helpers matching the existing pattern, then used them
  across both grades alongside new `mc`/`tf`/`fb` questions:
  - Grade 1 Math: 9 skills, 3-4 questions each (~30 total) → 6-7 each (58
    total). Every skill now has at least one non-multiple-choice question —
    e.g. `math-1-compare-2digit` gets an `ordering` question (put numbers
    least-to-greatest), `math-1-coins-values` gets a coin-to-value `matching`
    question plus a `multi_select` on which coin combinations make 25¢.
  - Grade 4 Math: 8 skills, 3-6 each (~32 total) → 6-8 each (52 total).
    `math-4-factors-multiples` gets two `multi_select` questions (select all
    factors of 18 / all multiples of 4) and a prime-vs-composite `matching`
    question; `math-4-angles` gets `multi_select` (select all acute angles)
    and `matching` (angle measure → type).
  - Verified structurally (not just typechecked): every multiple_choice/
    true_false has exactly one correct option, every multi_select's
    `minCorrect` matches its actual correct-option count, every ordering
    question's `correctPosition` values form a valid permutation, every
    matching question's left/right ids are unique — via a throwaway script,
    not by inspection. All arithmetic (sums, products, fraction/decimal
    comparisons) hand-verified while writing.
  - Not yet seeded into any database — no local MongoDB was reachable in
    this session (`nc -z localhost 27017` failed). Run `npm run db:seed`
    from `apps/api` once a dev Mongo is up; the seed script is idempotent
    (clears only `createdBy: 'seed'` docs before reinserting).

## 2026-09-30

- **Closed most of the API's mutation-testing coverage/kill gaps** (continuing
  2026-09-29 (4)'s Stryker setup) by adding targeted unit tests, file by
  file, verified against real scoped Stryker runs after each round:
  - `question.repository.ts`: 0.19%(broken)→**100%** (added `findById`/
    `findCandidates` tests; the file had none before, only `toDTO` was
    tested).
  - `classroom.service.ts`: **100%** (added tests for every previously
    untested method — `createClassroom`, `getTeacherClassrooms`,
    `joinClassroom`, `getClassroomRoster`, `createAssignment`,
    `removeStudent` — plus exact error-message assertions and two
    role-bypass regression tests for `assertClassroomAccess`).
  - `gamification.service.ts`: **98.81%** (added `sessions_completed`/
    `streak_days`/`xp_milestone` badge-trigger tests, boundary tests,
    grantXp idempotency/rollback tests, and all previously-untested read
    methods). One confirmed equivalent mutant left (truncating a 64-char
    hex to 32 chars before further slicing to `[0,32)` has no observable
    effect).
  - `adaptive.client.ts`: **98.41%** (circuit-breaker boundary tests at
    the exact reset threshold, half-open-stays-half-open-on-failure,
    abort-on-timeout, exact fetch call args, exact log calls). One
    confirmed equivalent mutant left (closed-state fast path returns the
    same value as the fallthrough).
  - `auth.service.ts`: 25.56%→**97.78%** (added `registerParent`,
    `createStudentRecord`, `registerStudent`, `updateDisplayName`,
    `logout` tests — previously entirely untested — plus ~15 new
    `googleLoginWithCode` branch tests covering every error path, nonce
    handling, email-linking, and display-name fallback). Two confirmed
    unreachable/equivalent mutants left (a `?? 'User'` fallback that
    `String.split` can never actually trigger, and a nonce-mismatch
    fallback value whose exact content is unobservable — any non-matching
    value produces the identical rejection).
  - `session.service.ts` (the largest and worst-scoring file — 117
    previously-untested mutants, 11.56% baseline): 11.56%→**100%** (0
    survived, 0 uncovered, out of 199 mutants). Added full coverage for
    `startSession`'s resume/close-stale/create-fresh branches, every
    `submitAnswer` validation and orchestration path (adaptive-engine vs
    rule-based fallback, Kafka/gamification failure isolation, both
    completion triggers, exact persisted/published payloads), and all 6
    `evaluateAnswer` question-type branches plus the unhandled-type
    fallback — previously only `multiple_choice` had any test at all.
  All six service files in `apps/api/src/modules` now have real,
  verified-against-mutation-testing unit coverage. See
  `apps/api/stryker.config.mjs` to rerun (`npm run test:mutation` from
  `apps/api`).

## 2026-09-29 (4)

- **Added mutation testing for the API and adaptive-engine, and closed most
  of the resulting coverage/kill gaps.** For the API (Stryker + Vitest),
  hit a confirmed, currently-unreleased upstream bug
  ([stryker-js#6210](https://github.com/stryker-mutator/stryker-js/issues/6210)):
  `@stryker-mutator/vitest-runner@10.0.0`'s per-test name filter is built
  with a space-joined test name, but Vitest 5 matches `testNamePattern`
  against the suite chain joined with `' > '`, so every per-test-filtered
  mutant run silently selected zero tests and scored Survived/NoCoverage
  regardless of what the mutation did — a real, verified (not
  version-pinning) incompatibility, confirmed by three independent
  reporters on the upstream issue. Patched `node_modules` locally (via
  `patch-package`, `patches/@stryker-mutator+vitest-runner+10.0.0.patch`)
  with the fix from the still-open
  [PR #6214](https://github.com/stryker-mutator/stryker-js/pull/6214) —
  raised the API's real mutation score from a broken 0.19% to 28.35%
  (auth/classroom/gamification/session/adaptive-client/question-repository,
  the six modules with unit tests). For the adaptive-engine (mutmut),
  wrote `tests/test_selector.py` (previously zero coverage) and
  `tests/test_mesh_score_delta.py`, and hardened existing IRT model/
  estimator tests with exact-value assertions instead of loose range
  checks — raised its score from 31.6% (103/326, with 168 completely
  untested mutants) to 92.9% (303/326, 0 untested). The 23 remaining
  survivors are genuine equivalent mutants (dead-code reassignment,
  clip bounds a sigmoid/non-negative-sum can never reach, a boundary
  where the formula naturally evaluates to the same value on both sides,
  and scipy solver options that never bind for a well-behaved convex
  objective) — a fundamental mutation-testing limitation, not a test gap.

## 2026-09-29 (3)

- **Fixed Google SSO not working in production, plus a broader CORS bug found
  along the way.** `.env.production.example` documented the Google OAuth
  section as needing only `GOOGLE_CLIENT_ID` ("none needed — we use ID token
  flow"), which was wrong: `auth.service.ts`'s `googleLoginWithCode` uses the
  authorization-code + PKCE flow (`client.getToken({ code, codeVerifier })`),
  which requires `GOOGLE_CLIENT_SECRET` and validates the exact `redirect_uri`
  against Google Cloud Console's registered list. Added the missing
  `GOOGLE_CLIENT_SECRET` and `ALLOWED_REDIRECT_ORIGINS` vars (the latter
  defaults to localhost-only, silently rejecting every real production
  sign-in) with the exact 4 redirect URIs that need registering.
  Investigating further surfaced a more severe, unreported bug: CORS origin
  in `apps/api/src/app.ts` was hardcoded to `app.cognimesh.io`/
  `teacher.cognimesh.io` and never read any env var, so it would silently
  block the entire frontend-to-API surface (not just SSO) if the real
  Vercel deployment isn't on exactly that custom domain. Added a real
  `CORS_ORIGIN` var to `env.ts`'s schema (default matches the old hardcoded
  values, so an already-working deploy doesn't regress) and wired `app.ts`
  to read it in production.

## 2026-09-29 (2)

- **Standards audit of the Math K-5 question bank**, read against the actual
  CCSS Math standards each skill claims to teach (not just typechecked —
  every skill's tagged standard cross-checked against its questions'
  actual content). Found and fixed:
  - `math-1-coins-values` was tagged `1.MD.B.3` — the *time-telling*
    standard, not money (CCSS has no Grade 1 money standard at all; money
    is 2.MD.C.8). Cleared the false tag and noted it as a non-CCSS early
    introduction instead of misrepresenting alignment.
  - `math-4-factors-multiples` (tagged `4.OA.B.4`, which explicitly names
    factor pairs, multiples, *and* prime/composite classification) had a
    question testing greatest common factor — a 6th-grade concept
    (6.NS.B.4) never introduced at this point in the sequence, and not
    part of what this skill claims to teach. Replaced it with 3
    prime/composite questions, which the skill was missing entirely
    despite the standard naming it directly.
  - Two leftover "thinking out loud" artifacts that slipped into shipped
    explanation text — one already existed as a known bug pattern from
    earlier this session (`math-7-two-step-equations`, already fixed);
    found a second, unfixed instance: `ela-K-rhyming`'s explanation read
    "Wait — actually 'run/sun' also rhyme!", live evidence the question
    itself was broken, not just the text — two of its four options
    ("big / pig" and "run / sun") were both genuine rhymes, so the
    question had no single correct answer. Replaced the non-rhyming
    distractor and rewrote the explanation cleanly.
  - A garbled, self-repeating explanation on a `math-3-tell-time-minute`
    elapsed-time question, and a literal `o''clock` (double-apostrophe)
    typo repeated twice in `math-1-tell-time-hour`.
  - Self-caught two arithmetic errors introduced while writing this
    session's own replacement content (a correct-answer index off by one
    on a Grade 2 addition question, and a stray leftover `c => c` token
    from a bad edit) — re-verified all ~65 new/changed questions by hand
    against their stated answers before seeding, not just typecheck.
- **Filled every Math K-5 skill that had zero seeded questions** — 19
  skills total, previously invisible dead ends whenever the adaptive
  engine or a direct link reached them: 15 of Grade 2's 22 skills (the
  gap already flagged in memory — subtract-within-100, arrays,
  count/read/write/compare to 1000, add/subtract within 1000, mental
  math ±10/±100, length measurement/comparison/word-problems, picture
  graphs, 2D shapes, partitioning rectangles, halves/thirds/fourths), plus
  one each in Grades 3-5 (multiply-by-multiples-of-10, lines/angles/
  shapes, dividing fractions, numerical patterns). ~65 new questions,
  each written and checked against that skill's own CCSS standard text,
  not just its topic area. Math K-8 question coverage is now complete:
  every one of the 86 Math skills has at least one question, and every
  question resolves to a real skill (verified via a direct DB diff — 86
  distinct skillIds in Mongo's `questions` collection, 86 rows in
  Postgres' `skills` table for subject=math).
  - Re-seeded and verified live: started a real session on
    `math-2-subtract-within-100` (previously a dead end with zero
    questions) and confirmed it now serves real adaptive content end to
    end.
  - Regenerated the local curriculum backup at
    `~/Documents/CogniMesh-Curriculum-Backup/` (not tracked by git) to
    match — also fixed a latent bug in that export script itself along
    the way: `true_false` questions were falling through
    `simplify_question` with no handling, silently exporting with no
    options.
  - ELA/Science/Social Studies were spot-checked for the same "leftover
    artifact" pattern (none found beyond the one fixed above) but not
    given the same full standards audit as Math — that stayed the
    priority per the 2026-09-23 COPPA decision to go deep on one subject
    rather than shallow across four.

## 2026-09-29

- **Closed the COPPA gap flagged on 2026-09-10**: `POST /auth/register/student`
  let anyone create a student account directly — no age gate, no parent or
  school in the loop — which satisfies neither of COPPA's two legitimate
  bases for collecting a child's personal info (verifiable parental
  consent, or a school acting as the parent's agent). That endpoint now
  returns 403 `SCHOOL_ENROLLMENT_REQUIRED` instead of creating an account,
  and the Google SSO student path (`googleLoginWithCode`) is blocked the
  same way for a brand-new account (an *existing* student's Google login
  is unaffected). The only way to create a new student account now is
  through a teacher: new `POST /classrooms/:id/students` (`ClassroomService
  .provisionStudent`) creates the account under the classroom's own grade
  level, enrolls it immediately, and returns a synthetic login (
  `roster-<hex>@cognimesh.local` + a random password) for the teacher to
  relay — the "school official" consent basis, deliberately not the parent
  one (that would need real verifiable-consent infrastructure — signed
  forms, identity verification — which is a materially bigger lift and
  wasn't the path chosen).
  - New teacher-facing `/classroom` page: create a classroom, add a
    student (shows the generated login once, with a clear "won't be shown
    again" warning), and see the live roster. This is the *only* UI now
    that can put a new student account into the system — previously there
    was no classroom UI at all, API-only.
  - Rewrote `register/student/page.tsx` (previously a self-serve signup
    form that would now always 403) into a plain "ask your teacher"
    explainer, and updated the login page to match (hid the now-always-
    broken Google button for the student role, reworded the "Create a
    student account" link).
  - `e2e/helpers.ts`'s `registerAndLoginStudent`/`registerAndLoginPremiumStudent`
    now go through the real flow (register a throwaway teacher → create a
    classroom → provision a student → log in) instead of the blocked
    direct-registration call — the correct thing to exercise anyway, since
    that's the only real path now. This roughly quadrupled requests per
    test, which was enough to trip both `loginLimiter` and the global rate
    limiter against a suite this size; both now skip themselves when
    `NODE_ENV` is the local-dev default (never in `test` or `production`).
  - New `e2e/08-classroom.spec.ts`: the self-registration block, the full
    create-classroom → provision-student → roster-updates flow, and an
    end-to-end check that the issued credentials actually log in as a
    real student. Verified the whole thing live (curl + Playwright) end to
    end, not just typecheck/lint — a fresh teacher registering, creating a
    classroom, provisioning "Priya," and Priya's issued credentials
    actually reaching `/dashboard` as role: student.
  - Found and fixed a real lint issue while finishing this
    (`react-hooks/set-state-in-effect` on the roster-loading effect) by
    deferring the loading-flag setState into a microtask, matching the
    same idiom `subjects/page.tsx` already uses (its own `setLoading(true)`
    lives inside a `.then()`, not synchronously in the effect body).
  - Bumped `apps/web` 1.1.1 → 1.2.0.

## 2026-09-24

- **Merged 8 of 10 open Dependabot PRs** after local verification (build,
  typecheck, lint, unit tests — no CI runs automatically on PRs in this
  portfolio; every workflow here is `workflow_dispatch`-only, so a clean
  `mergeStateStatus` only means "no merge conflicts," not "tested"):
  `express-rate-limit` 7.5.1→8.7.0 (#27), `@types/uuid` 10.0.0→11.0.0 (#33),
  `@types/supertest` 6.0.3→7.2.1 (#34), `nanoid` 5.1.16→6.0.1 (#40),
  `@types/node` 20.19.43→26.6.2 (#41), the minor-and-patch group — `turbo`
  2.10.12→2.11.2, `prettier` 3.9.6→3.9.8, `google-auth-library`
  11.0.2→11.1.0, `tsx` 4.23.13→4.23.15, `vitest` 5.0.0→5.0.1, `autoprefixer`
  10.6.0→10.6.1 (#42, which Dependabot auto-closed #37 and replaced with
  mid-session after picking up `tsx` as a 6th update), `ioredis` 5.11.1→6.0.0
  (#38), and `mongodb` 6.21.0→7.6.0 (#39). Each PR needed re-merging main and
  regenerating `package-lock.json` since the previous merge in the batch had
  already changed it. For the two DB-driver majors (#38/#39) also grepped
  actual usage (`apps/api/src/lib/db.ts`, `question.repository.ts`,
  `session.repository.ts`, `seed.ts`) for deprecated/removed APIs — none
  found, only standard promise-based `MongoClient`/`collection().find/
  findOne/insertOne/insertMany/deleteMany` and `ioredis`'s `new Redis()`/
  `.ping()`/`.connect()`/`.quit()` — and for #39 additionally ran a live,
  read-only smoke test (`ping`, `findOne`, `countDocuments`,
  `find().toArray()`) against the local `mongo:7.0` dev container with the
  new driver, rather than trusting a green typecheck alone. No
  `package.json` version field was bumped for this batch: `apps/web`'s
  version has only ever tracked changes to its own app code (see the
  2026-09-21 entries above), and `apps/api`/`packages/*`'s version fields
  have stayed static through many prior dependency-only merges — there's no
  established convention of versioning pure dependency bumps here, and the
  workspace root has no version field at all.
- **Deliberately left open, not merged:** #28 (`eslint` 9.39.5→10.10.0) —
  this repo's own 2026-09-14 entry above already found ESLint 10
  incompatible: "pinned to the 9.x line, not the just-released 10.x — its
  bundled `typescript-eslint`/`eslint-plugin-react` aren't compatible with
  10 yet, confirmed by two different internal-API crashes when tried." That
  is a direct, already-tested finding in this exact repo, not a
  hypothetical risk. #30 (`typescript` 5.9.3→7.0.2) — sibling repo
  chess-master already tried this exact bump and had to revert it
  (`064f6009 Revert TypeScript 7.0.2 — breaks npm ci, incompatible with
  typescript-eslint`); this repo uses the same typescript-eslint-based
  toolchain, so the same incompatibility risk applies. Commented on both
  PRs citing these reasons instead of merging blind.
- **Found, did not fix:** `services/adaptive-engine/requirements.txt` pins
  `pytest==9.0.3` and `pytest-asyncio==0.25.2`, but `pytest-asyncio` 0.25.2
  requires `pytest<9` — `pip install -r requirements.txt` fails outright
  with a dependency-resolution conflict. Predates this batch (`pytest` was
  bumped to 9.0.3 in the already-merged #20 dependency PR back on
  2026-09-06) and none of this session's 8 PRs touch Python deps.
  `deploy-dev.yml`'s `python -m pytest services/adaptive-engine/tests -v`
  step also only resolves the `app` module when run from
  `services/adaptive-engine/` itself — running it from the repo root, as
  the workflow does (no `working-directory` or `PYTHONPATH` set), raises
  `ModuleNotFoundError: No module named 'app'`. With both worked around
  locally (an unpinned `pytest-asyncio`, run from the right directory), all
  19 adaptive-engine tests pass — the model code itself is healthy; it's
  the CI wiring and the lockfile pin that are broken, and likely have been
  since #20 merged, since this workflow never runs automatically.

## 2026-09-21 (2)

- **Fixed the static-export build blocker noted below.** Added
  `generateStaticParams()` to `subjects/[subject]/page.tsx`, returning the
  four real subject slugs (`math`, `ela`, `science`, `social_studies` — the
  same list `subjects/page.tsx`'s `Subject` union and the existing
  `05-subjects.spec.ts` e2e test already use, so this is the complete,
  correct set, not a guess). `STATIC_EXPORT=1 next build` now succeeds,
  pre-rendering all four as static redirect pages to `/subjects`; verified
  in a real browser that `/subjects/math` actually lands on `/subjects`
  (which itself then correctly bounces to `/login` when signed out — that
  part is unrelated, pre-existing auth-gating behavior, not a bug). Bumped
  `apps/web` 1.1.0 → 1.1.1.

## 2026-09-21

- **SEO pass on `apps/web`**, modeled on mortgage-calculator's setup. The root
  layout's `metadata` export only had a title and description; added
  `keywords`, `robots`, `alternates.canonical`, and full `openGraph`/`twitter`
  blocks. Copy is grounded in the login page's own real feature list (adaptive
  IRT engine, gamified XP/streaks, teacher/parent dashboards) — no invented
  claims, and no OG/Twitter image (there's no static logo asset to point at;
  a broken image reference is worse than none). Added `app/robots.ts` and
  `app/sitemap.ts` (neither existed before), listing the real public routes
  (`/login` — the actual landing content, since `/` is a client redirect;
  `/register`, `/register/student`, `/privacy`, `/terms`). Verified via a
  standard `next build` (not the static-export one — see below) that both
  routes render correctly and the login page's `<head>` carries the new tags.
  Bumped `apps/web` 1.0.0 → 1.1.0.
- **Found, did not fix:** `STATIC_EXPORT=1 next build` (the Firebase Hosting
  deploy path) fails outright — `/subjects/[subject]` has no
  `generateStaticParams()`, which `output: export` requires. Confirmed
  pre-existing (reproduces identically with this session's changes fully
  reverted), unrelated to the SEO change above, and blocks
  `deploy-firebase-hosting.yml`/`deploy-prod.yml` from ever producing a
  working static export. Needs a `generateStaticParams()` returning every
  valid subject slug (or converting the route to fetch client-side) before
  the Firebase deploy path can work at all.

## 2026-09-14

- Cleared all 74 GitHub-flagged Dependabot vulnerabilities (10 distinct
  vulnerable packages across the monorepo's one shared lockfile) — `npm
  audit` now reports 0. In order of increasing risk:
  - `@humanfs/node`, `form-data` — safe patch bumps within their existing
    semver ranges via `npm audit fix` (lockfile-only, no code changes).
  - `vitest` 2→5 (major, pulling `vite`/`esbuild`/`vite-node`/
    `@vitest/mocker` with it) — all dev/test tooling only, never shipped;
    all 37 API unit tests pass unchanged.
  - `nodemailer` 8→10 (major) in the API — usage was a handful of plain
    `createTransport`/`sendMail` calls, verified by actually sending a
    test email through the local Mailpit. Dropped `@types/nodemailer`:
    nodemailer 10 ships its own types, and the old `@types` package only
    ever tracked nodemailer 8's shape.
  - **Next.js 14→16 + React 18→19** (major x2, the one with an
    unauthenticated-RCE CVE among others): fixed the one server component
    still destructuring `params` synchronously (Next 15+ requires
    `await`ing it); migrated `next.config.mjs`'s deprecated
    `images.domains` to `images.remotePatterns`; migrated ESLint 8 +
    `.eslintrc.json` to ESLint 9 + flat config, since `eslint-config-next`
    16 requires it (pinned to the 9.x line, not the just-released 10.x —
    its bundled `typescript-eslint`/`eslint-plugin-react` aren't
    compatible with 10 yet, confirmed by two different internal-API
    crashes when tried); `next lint` was removed in Next 16, so the
    `lint` script now calls `eslint .` directly.
  - Lint was already broken *before* this — a pre-existing
    `eslint-config-next`/`eslint` version mismatch crashing on every
    run — so fixing it here surfaced 22 real, previously-invisible
    issues from the newer bundled `eslint-plugin-react-hooks`. Fixed for
    real rather than blanket-suppressed: a `RoleBadge` component that was
    defined *inside* `ProfilePage`'s render body (a new component
    identity — and a full remount — on every parent re-render, moved to
    module scope); a ref mutated during render instead of in an effect
    in the Google SSO hook; one `<a>` that should have been `<Link>`.
    Left a documented, deliberate exception for the several places that
    call `setState` synchronously inside a mount effect to read
    client-only data (cookies/localStorage/`useSearchParams`) — for most
    of those, a lazy `useState` initializer would read that data during
    the client's first render and produce different output than the
    server ever could, a real hydration mismatch traded for a lint nit;
    one genuinely fixable case (`session/page.tsx`'s initial phase,
    derived from `useSearchParams()`, which is already stable before this
    component ever mounts thanks to its Suspense boundary) was fixed
    properly instead. Turned off `@next/next/no-location-assign-relative-destination`
    project-wide rather than suppressing it at each of the ~10 call
    sites: this app deliberately uses a hard `window.location.href`
    navigation at every auth-state transition (login, register, demo,
    Google SSO callback, session-expiry sign-out) specifically so no
    stale in-memory client state crosses the boundary.
  - Verified thoroughly given the size of this jump: clean typecheck and
    lint, a successful production build, a full live smoke test
    (register → dashboard → subjects → session → answer → feedback →
    theme picker, zero console errors), and the full Playwright suite on
    both Chromium and WebKit (WebKit newly installed on this machine
    during the prior click-bug investigation). Along the way, caught and
    fixed one real hydration-mismatch warning the upgrade's stricter
    logging surfaced: the theme no-flash inline script in the root
    layout intentionally mutates `<html>`'s `data-theme` attribute and
    inline style before hydration, which is exactly the documented,
    correct use case for `suppressHydrationWarning` — added it there
    with a comment explaining why, rather than chasing a mismatch that
    can't actually be avoided.

## 2026-09-11 (6)

- Handled expired-session TTLs properly instead of leaving a student
  stuck looking at a stale, dead-inside home/dashboard page:
  - `AuthGuard` now polls every 30s (plus an immediate check whenever the
    tab regains focus) for whether the `logged_in` cookie — whose maxAge
    mirrors the access token's own 15-minute TTL, so the browser clears
    it right on schedule — has quietly expired while the page sat open.
  - `apiFetch` (`lib/api.ts`) now treats a 401 from any in-use endpoint
    the same way: previously every page that hit one showed whatever raw
    message the API happened to return (e.g. "Missing authentication
    token" on the session page), which read like an app bug rather than
    what it actually was.
  - Both paths funnel through one `handleSessionExpired()` in
    `lib/auth.ts`, clear auth state, and redirect to `/login?expired=1`.
    `AuthGuard` shows an actual message during both phases instead of a
    bare spinner — "Checking your session…" on first load, "Your session
    has ended — signing you out…" for ~700ms before the redirect so it's
    readable rather than an instant jarring flash — and the login page
    shows a matching "You were signed out after a period of inactivity"
    notice instead of silently landing back at a blank form.
  - The login page also prefills the email (and preselects the correct
    Teacher/Student tab) via a short-lived cookie (`mindmesh_last_login`,
    5 min, single-use) set only by an involuntary TTL sign-out — never on
    a manual "Sign out" click. Deliberately email/role only: a password
    is a credential and must never be persisted client-side under any
    circumstances, cookie or otherwise, even briefly and even for
    convenience — the request to also retain it was not implemented.
  - Caught and fixed a real false-positive this introduced before it
    shipped: `ProfilePage` (and potentially other pages) calls an
    apiFetch-backed endpoint from its own effect regardless of
    `AuthGuard`, since a page component's hooks run the moment its route
    renders it, independent of what `AuthGuard` nested inside its JSX
    return value decides to show — so a plain, never-logged-in visit to
    `/profile` also 401'd and got misreported as "your session expired,"
    which is a materially different (and wrong) claim. Fixed by only
    escalating a 401 to the expired-session flow when `lib/auth.ts`'s
    `cachedMe` is already populated — positive evidence this tab really
    was authenticated at some point (only `AuthGuard`'s true children,
    SideNav/TopNav, populate it) — rather than treating every 401 as
    proof of a prior valid session. Verified via three scripted
    scenarios: idle-tab expiry, an active click hitting a dead token
    mid-use, and a plain unauthenticated visit — each now lands on the
    correct message (or none at all for the third).

## 2026-09-11 (5)

- Found and fixed a real mobile bug behind a user report of unresponsive
  button clicks: on a phone-width viewport, the session feedback modal's
  "Next Question" button could be silently un-clickable. Root cause was a
  CSS stacking-context trap, not a simple z-index mis-ordering — the modal
  (`position: fixed`) lives inside `AppLayout`'s `<main>`, which itself has
  `position: relative; z-index: 10` and therefore establishes its own
  stacking context; a fixed descendant's z-index only competes *within*
  that context, so no z-index value on the modal could ever outrank
  `BottomNav` (a sibling of `<main>`, `fixed z-50` at the true root level).
  Confirmed via `document.elementFromPoint()` at the button's own screen
  coordinates: it resolved to the bottom nav's "Awards" link, not the
  button, even after bumping the modal's z-index. Fixed by portaling the
  feedback modal to `document.body` with `createPortal`, which escapes
  `<main>`'s stacking context entirely — verified the same hit-test now
  resolves to the actual button.
- Installed the Playwright WebKit browser binary, which had never been
  present on this machine — the e2e suite's "mobile" project uses
  Playwright's `iPhone 14` device preset, which defaults to WebKit, so
  every mobile-viewport test had been erroring out at the browser-launch
  step instead of actually running, completely undetected. Running it for
  the first time immediately surfaced both the button-click bug above and
  five stale/imprecise tests that happened to work by accident under
  desktop Chrome but not on a real mobile-shaped viewport:
  - `02-navigation.spec.ts`: an active-nav-link assertion checked for the
    literal old hex class `bg-[#EDE9FE]`, which the student theme picker
    work earlier today intentionally replaced with a dynamic `color-mix()`
    class — switched to checking for the `shadow-sm` / non-muted-text
    signal instead of a specific color, so it stays valid across all 6
    themes.
  - `helpers.ts`: `registerAndLoginStudent`/`Teacher` navigated to
    `/dashboard` waiting only for the `load` event, not full hydration —
    a caller that cleared cookies right after (as the login-form test
    does) could race `AuthGuard`'s own post-hydration redirect effect
    against an explicit navigation to the same URL, intermittently
    throwing "Navigation ... interrupted by another navigation." Fixed by
    waiting for `networkidle` instead.
  - `01-auth.spec.ts`: a "CogniMesh" text assertion used `.first()`,
    which matched the desktop sidebar's copy of that text — legitimately
    hidden (`hidden md:flex`) on a mobile viewport, unlike the `.first()`
    match on desktop Chrome where it's the mobile top-nav copy that's
    hidden instead. Scoped the check to whichever container the viewport
    width says should be visible.
  - `03-dashboard.spec.ts`: `a[href*="/subjects"]` matched the sidebar
    nav's own Subjects link before any actual dashboard content link,
    same hidden-on-mobile problem — scoped the locator to `main`.
- Added e2e coverage for interactive elements that had none: the grade
  button row and theme picker built earlier today (all 6 themes, premium
  vs. free-tier gating of the grade buttons, persistence across reload
  with no color flash), locked-skill click prevention on the subjects
  page, the session Hint button's actual show/hide behavior, and
  "Practice Again" actually resetting session state even though it links
  to the same URL it's already on (a scenario worth its own test since
  Next.js's App Router doesn't remount a page just because a same-route
  Link was clicked — only passes because the click handler resets
  in-memory state directly rather than relying on navigation to do it).
  Added a `registerAndLoginPremiumStudent` e2e helper (register + flip
  `is_premium` in Postgres + `/auth/refresh` for a token that reflects
  it) since premium-gated UI had no way to be exercised in the suite
  before now.

## 2026-09-11 (4)

- UX pass across the student pages, found while screenshotting every page
  at desktop and mobile widths:
  - **Color-semantics bug**: the progress page's "Mastered" stat card and
    the awards page's `skill_mastered` badge type were both violet, while
    every other "mastered" indicator in the app (the subjects page's
    status pill, the progress page's own mastery-map legend directly
    below the stat card) uses green — so a student could see a violet
    "Mastered" card sitting right above a legend that says violet means
    "In progress." Swapped so "Mastered" is green everywhere and the
    swapped-out violet went to "Sessions" (progress page) and
    `sessions_completed` (awards page), two metrics with no pre-existing
    color meaning to conflict with.
  - **Misleading feedback bug**: the session-complete screen's Accuracy
    tile always rendered as a green box with a ✅, even at 0% accuracy —
    verified by driving a real session to completion and answering every
    question wrong. Tiered it instead (≥80% green ✅, ≥50% amber 💪,
    below that a violet 🌱 "still growing") and kept the low tier
    encouraging rather than a red "failure" treatment, since this is a
    kids' learning app.
  - **Stale marketing copy**: the login page and root metadata still
    said "K-5" in the title, description, and hero copy from before this
    session's Grade 6-8 expansion. Updated to "K-8". Also removed a
    "MeshPet companion" feature bullet on the login page — grepped the
    whole frontend and confirmed there's no MeshPet UI anywhere in the
    app (the `meshpet` field exists in the database but nothing renders
    it), so the claim was simply false; replaced with "achievement
    streaks," a real, shipped feature.
  - Confirmed via a `fullPage` mobile screenshot that looked like the
    bottom nav was overlaying mid-page content — reproduced with a
    plain viewport screenshot at the same scroll position and found the
    nav behaves correctly; the overlap was Playwright's full-page
    stitching redrawing the `position: fixed` nav at each scroll
    segment, not a real rendering bug. No code change.

## 2026-09-11 (3)

- Redesigned the subjects page grade picker from a `<select>` dropdown to a
  row of buttons with the current grade clearly highlighted, and added a
  "Grade" label. While reviewing it as a UX pass, found and fixed two real
  issues: the hero banner also showed a redundant subject-name chip
  duplicating info already in the H1 and the subject tabs directly below
  it (removed), and the badges row had no `flex-wrap`, so on a narrow
  phone the grade buttons plus that chip could overflow instead of
  wrapping (fixed, verified at a 390px viewport). Also bumped the grade
  buttons' padding to keep them near the 44px minimum touch target.
- Added a student theme picker (Profile → Appearance): 6 palettes —
  Galaxy Quest (default), Ocean Wave, Sunset Blaze, Jungle Trail, Candy
  Pop, Dino Roar — each checked to keep at least 4.5:1 contrast against
  white text for both gradient stops before being finalized. Selecting
  one re-colors the whole student UI (hero gradients, primary buttons,
  progress bars, nav active states, the logo mark, session assistant
  badge) live and persists via localStorage; a small inline script in
  the root layout applies the stored theme before first paint so
  navigating or reloading doesn't flash the default colors first.
  Architecturally: `--s-primary`/`--s-primary-2` CSS custom properties
  now back every brand-color declaration that used to be a literal hex
  (`globals.css`, `tailwind.config.ts`'s `student-gradient` background
  and `brand-glow` shadow, and ~35 scattered `text-/bg-/border-[#6D28D9]`
  Tailwind arbitrary values across dashboard/subjects/session/progress/
  profile/nav), using `color-mix()` for the lighter/darker tints so any
  theme's two colors alone determine the whole palette. Left untouched,
  deliberately: the per-category skill colors on the subjects page and
  the per-trigger-type badge colors on the awards page, since those
  differentiate *between* categories/trigger-types and would lose their
  meaning if they all changed together with the theme.

## 2026-09-11

- Expanded the curriculum to Grades 6-8 Math (24 CCSS-aligned skills, 144
  new questions — `V7__extend_grade_levels_6_to_8.sql`,
  `S3__grade6_8_math_skills.sql`, and additions to `apps/api/src/lib/seed.ts`).
  `GradeLevel` extended from `K`-`5` to `K`-`8` everywhere it was
  hardcoded (`shared-types`, curriculum/classroom/auth routers, the
  student-registration and subjects grade pickers).
  - Found and fixed a curriculum-design bug while verifying the new
    content live: the first draft chained Grade 7/8 skill prerequisites
    back into earlier grades (e.g. `math-8-irrational-numbers` required
    mastering a Grade 7 skill first), which left every Grade 8 skill and
    most of Grade 7 permanently `unlocked: false` for any student who
    joins directly at that grade with no earlier-grade mastery history —
    there was no way to ever start. The existing K-5 curriculum only
    ever chains prerequisites *within* a grade; changed all Grade 6-8
    skills to match that pattern (intra-grade only), so each grade now
    has real entry points. Verified via a live premium test account:
    Grade 7 and Grade 8 trees each now show 6 of 8 skills unlocked from
    a cold start, and a full practice session on a Grade 8 skill
    (start → answer → complete) returns real adaptive questions and
    finalStats.
- Fixed a second, unrelated bug found during that same live
  verification, present since the XP-persistence fix on 2026-09-10:
  `GamificationService.processSessionAnswer` granted `correct_answer`
  XP using the session's own id as the `xp_ledger` idempotency
  `reference_id` — since that id is identical for every answer in a
  session, only the *first* correct answer in any session ever actually
  granted XP; every subsequent correct answer in the same session hit
  the unique-index collision and was silently swallowed by the
  idempotency catch (`err.code === '23505'`). This undercounted XP on
  every session with more than one correct answer, app-wide, not just
  for the new Grade 6-8 content. Fixed by deriving the reference_id
  from a hash of `(sessionId, questionId)` instead of `sessionId` alone
  — still idempotent against a genuine retry of the same answer
  submission, but now distinct per question. Verified live: a 6/6
  session now produces 6 separate `correct_answer` ledger rows and the
  student's `xp_total` matches `finalStats.xpEarned` exactly.

## 2026-09-11 (2)

- Found and fixed a third pre-existing bug while building a local backup
  export of all curriculum content: `apps/api/src/lib/seed.ts` authored 54
  questions across 18 skills (ELA, Math, Science, and Social Studies,
  grades K-5) under stale `skillId` strings that don't match any row in
  the `skills` table (e.g. `sci-2-matter-states` vs the real
  `sci-2-states-of-matter`, `ss-5-civil-war` vs the real
  `ss-5-civil-war-basics`). Confirmed via direct DB inspection that each
  target skill had exactly zero linked questions and each orphaned
  question's content was an obvious semantic match for that skill (by
  subject, grade, and topic) before remapping — these were real,
  currently-unreachable content: a student could never see this content
  because the session/curriculum code selects questions by the skill's
  actual id. Corrected all 18 `skillId` literals in `seed.ts` and
  re-seeded; verified with a direct DB diff that all 473 questions now
  resolve to a real skill and none are orphaned (38 skills still have no
  authored questions yet — a separate, known content-coverage gap, not a
  linkage bug).
- Built a local JSON export of the full curriculum (176 skills, 473
  questions, all subjects/grades) outside the git repo, for easy human
  review — see `~/Documents/CogniMesh-Curriculum-Backup/` (not tracked by
  git; regeneration steps are in its own README). One file per
  subject+grade with each skill's full question bank (including the
  answer key, since it's a private reference copy) nested underneath.

## 2026-09-10 (4)

- Made the e2e Playwright suite (`apps/web/e2e/`) actually runnable and
  passing (55/55) — it was previously dead code: excluded from the web
  app's tsconfig, never wired to an npm script, never run in CI, and
  written against an earlier version of the app that no longer matches
  reality (a `/session/start/{id}` route that doesn't exist, "MindMesh"
  branding text that's actually "CogniMesh", a `mindmesh_token`
  localStorage check when auth has been httpOnly-cookie-only for a while,
  seeded test accounts that don't exist in a fresh database). Added
  `test:e2e` to `apps/web/package.json`.
  - New `helpers.ts`: registers a fresh account per test via
    `page.request` (not the standalone `request` fixture, which is an
    *isolated* API context — its cookies never reach `page`, silently
    leaving every "logged in" test actually logged out) instead of
    depending on seeded accounts, and instead of a real `/auth/login`
    round trip per test (register already sets the same auth cookies,
    and sidesteps `/auth/login`'s rate limiter, which a login-per-test
    suite of this size exhausts partway through).
  - New `06-session.spec.ts`: real regression coverage for the session/
    XP bugs fixed above — pool exhaustion completing cleanly, XP
    actually persisting, the Next Skill CTA and a rapid page reload
    never hitting Next's global crash boundary.
  - Fixed selectors throughout to match the real DOM (`getByLabel(/password/i)`
    ambiguously matched the "Show password" toggle button too; a `PrefRow`'s
    toggle button is a sibling two levels up, not one; the profile inputs
    have no explicit `type="text"` attribute; "Profile" matched both the
    sidebar nav link and the "View Profile →" button).
  - Found two more real product bugs while fixing the tests, both since
    fixed: `/login` never redirected an already-authenticated visitor
    away (added the check); and `/subjects/[subject]` — a shim that's
    supposed to redirect old bookmarks to `/subjects` — actually 404'd
    for every real subject value, because `generateStaticParams`/
    `dynamicParams: false` (needed only for the abandoned Firebase
    static-export pipeline, see 2026-09-07's entries) made Next.js
    reject any path besides the one placeholder segment it pre-rendered.
    Removed both now-dead directives.

## 2026-09-10 (3)

- **XP was never actually being recorded, for any student, ever.**
  `xp_ledger` is append-only (`ON UPDATE`/`ON DELETE ... DO INSTEAD
  NOTHING` rules), but Postgres refuses `INSERT ... ON CONFLICT` on any
  table that has rules defined on it — so every XP grant since those
  rules were added has thrown, been caught by the surrounding
  "non-critical, log and continue" handler, and silently done nothing.
  Rewrote `grantXp` to insert + update `students.xp_total` in an explicit
  transaction and catch the unique-violation (23505) for idempotency
  instead of relying on `ON CONFLICT`. Verified live: a correct answer now
  actually moves `xp_total` and writes a matching `xp_ledger` row.
- Found and fixed the actual concurrency bug behind the "Could not start
  session — An unexpected error occurred" crash: `sessions` allows only
  one *active* session per student (not per skill), and `createSession`'s
  "abandon the old one, then insert the new one" was two separate
  non-transactional queries — a double-fired request (React Strict Mode
  re-invoking the session-start effect, or a fast double-click) could let
  both slip past the abandon step and collide on the unique index,
  producing an uncaught 500 that crashed the whole page via Next.js's
  global error boundary. Fixed with `pg_advisory_xact_lock` to serialize
  concurrent session-starts per student, and deduped the frontend's
  request itself so Strict Mode doesn't fire it twice in the first place.
- Added a "Next: `<skill>` →" primary CTA to the session-complete screen,
  sourced from the (previously unused, and mistyped) recommendations
  endpoint — was just "Practice Again" / "Subjects" before. Also fixed
  `getRecommendedSkills` to filter out skills with zero seeded questions
  (e.g. it was recommending "Recognize and draw 2D shapes," which has no
  content and immediately dead-ends into a "Could not start session"
  error) — same root cause as the earlier "practice sessions getting
  stuck" fix: only 7 of 22 Math Grade 2 skills have any questions seeded.

## 2026-09-10 (2)

- Fixed two related bugs in the practice-session state machine that could
  strand a session mid-skill: (1) `submitAnswer` could return
  `sessionComplete: false` with `nextQuestion: null` whenever a skill's
  question pool ran out before the normal 5-20 question/mastery thresholds
  — the session was left `active` in the DB forever with no `finalStats`
  ever recorded, and the frontend's defensive fallback papered over it with
  a "Session Complete!" screen showing 0% stats. Now exhausting the pool
  forces proper completion, so `finalStats` and the DB `sessions` row are
  always consistent. (2) Resuming an existing active session passed an
  empty exclusion list and the session's *starting* theta/meshScore instead
  of the current ones, and any pre-existing session — from bug (1) or a
  browser refresh — meant every future visit repeated the same first
  question. Resuming now reconstructs the real exclusion list and current
  ability, and auto-closes a session that truly has no questions left
  instead of getting stuck on it forever.
- Root cause underneath both: the Math Grade 2 question bank is severely
  underpopulated — only 7 of 22 skills have any seeded questions at all,
  and those have just 2-4 each (vs. the session design's 5-20). The 15
  skills with zero questions still fail immediately at session start with
  a clear error, which these fixes don't address — the question bank needs
  real content before the adaptive session mechanic can work as designed.

## 2026-09-10

- Added a guest demo mode: `POST /auth/demo` creates a throwaway Grade 2
  Math student account (reusing `registerStudent` internally, no schema
  change) and a "Try a demo lesson — no signup required" button on the
  login page's Student tab, so a prospective parent/teacher can try a real
  practice session before registering.
- Reworked the Subjects page's locked-subject treatment: premium-gated
  tabs now show an amber "✨ Premium" badge and, when selected, an inviting
  upsell panel explaining Math Kingdom is free and pointing back to it —
  replacing the grayed-out "🔒 Locked" tabs that read as a dead-end paywall
  rather than a demo.
- Added real `/privacy` and `/terms` pages (previously dead `<button>`/
  plain-text footer links on login/register/register-student) — the
  login page's COPPA/FERPA/SOC2 marketing copy had no backing page at all.
  Content is grounded in what the codebase actually does (no student email
  required, no last name stored, parent-consent and school-official COPPA
  bases, soft-delete retention).
- Investigated the 59 open Dependabot alerts: two are safe transitive
  patch bumps (`postcss`, `form-data`) but `npm overrides` isn't taking
  effect in this workspace even after a full lockfile regen (verbose logs
  show npm never considers the override) — left unresolved rather than
  force a fix that doesn't work. The other four (`next` 14→15, `nodemailer`
  8→9, `vitest` 2→3, `vite` 5→6) are all major-version bumps with real
  breaking-change risk — `next` 15 requires React 19, which conflicts with
  the React 18 pin from 2026-09-07's build fix — and need a dedicated
  upgrade pass, not a blind bump.

## 2026-09-07

- Removed the redundant `ci.yml`, `deploy-preview.yml`, and the two
  `deploy-firebase-hosting*.yml` workflows. `deploy-dev.yml`/`deploy-prod.yml`
  (Vercel + Railway) already run the same build/typecheck/lint/test checks
  `ci.yml` did, and are the intended full-stack pipeline per their own
  comments — the Firebase Hosting pair was a web-only, one-day-old stand-in
  for it. Also removed the now-unused `firebase.json`/`.firebaserc` that only
  that pair consumed. Down to two workflows: dev and prod.

## 2026-10-24

- **Four skills had no questions; practice on them failed to start.**
  Checked against the `skills` table, 4 of 264 skills had zero questions:
  `sci-1-sun-moon`, `ss-1-past-present`, `sci-4-earth-moon-sun` and
  `ss-4-state-history`. They now have 100 hand-written questions between
  them, 23–26 each, across multiple choice, true/false, fill-in, ordering
  and matching. The state-government skill only uses facts that hold in
  every state; for example, it never assumes a "supreme court" name or a
  two-house legislature.
  - The `/code-review` gate found real content problems in the first
    draft, all fixed:
    - an ambiguous "go to school" item;
    - wrong history ("paper and pencils came later"; trains keyed as
      not existing long ago);
    - true/false prompts phrased as questions;
    - state-symbol prompts that contained their own answer;
    - "advanced" items that were easier than "standard" ones;
    - "orbit" accepted as "revolution" while the matching item treated
      them as different.
  - A pre-merge collision scan caught one new prompt identical to a
    grade-5 question. The merge would have silently dropped it.
- **Fixed feedback that contradicted the result in 166 existing
  questions.** The session UI shows its own "Correct!" or "Not quite!".
  132 explanations began with "Correct…" and 34 with "Not quite…", so a
  wrong answer could read "Not quite! … Correct! …".
  - `seed-helpers` now strips a leading verdict from every explanation.
    "Yes"/"No" openings state facts and are kept.
  - `db:verify`, which also runs in CI, now errors on an explanation that
    opens with a verdict and on a true/false prompt written as a
    question.
  - 24,030 questions pass.
  - No app version bump: this is seed data and seed tooling, and it
    reaches production by reseeding MongoDB, not by a deploy.
