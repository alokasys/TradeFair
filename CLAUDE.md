# CogniMesh (MindMesh)

## Running locally

Use the provided launcher script — it handles `.env` setup, Docker infra
(Postgres/MongoDB/Redis), migrations, seed data, and starts the API,
web, and adaptive-engine processes:

```bash
./start-local.sh          # start everything
./start-local.sh --stop   # stop everything
./start-local.sh --reset  # stop, wipe DB volumes, restart fresh
```

Services once up:
- Web: http://localhost:3000
- API: http://localhost:3001
- Adaptive Engine: http://localhost:8000 (docs at /docs)
- Mailpit: http://localhost:8025

Do not hand-roll a manual `docker compose up` + `npm run dev` sequence or an
auth bypass to inspect authenticated pages — use the script and register/log
in through the real flow.

## UX reference

- Student-facing UI changes follow the owner's reference design,
  `docs/design/ux-reference-student-home.html` (2026-11-02).
- `docs/design/README.md` lists what to take from it and what not to copy:
  IXL's names, zoom blocking, hotlinked images, and features the app
  doesn't have.

## Before and after every change

These apply to every agent (Claude, Qwen) and every person committing
here. From 2026-11-05 to 2026-11-10, four pushes of tests that didn't
typecheck left `main` red, and nobody noticed. That also blocked
Dependabot's security PRs.

- **Before starting**, run `npm run preflight` (`scripts/dev-preflight.sh`).
  It shows:
  - whether `main` is green on GitHub;
  - whether the git hooks are installed;
  - uncommitted work, which may be another agent's, mid-task, so don't
    commit it as yours;
  - the latest commits.

  If `main` is red, fix CI before anything else. Pull if you're behind.
  Claude sessions run it automatically: a `SessionStart` hook in
  `.claude/settings.json` puts its output in the session's context.
- **Git hooks** (`.githooks/`). Install them with
  `git config core.hooksPath .githooks`; `npm install` does it through
  `prepare`.
  - `pre-commit`:
    - refuses a staged line that contains the local username;
    - requires a `CHANGES.md` entry and an `apps/web/package.json` version
      bump for any change except Markdown, `docs/`, `.qwen/` and
      `.claude/`;
    - runs typecheck, lint and unit tests, plus `db:verify` when content
      changed;
    - last, for any change except those same docs and agent config, runs
      the whole Playwright suite (`scripts/e2e-full.sh`, about 45 minutes)
      against the local stack. It skips the run when a pass is already
      recorded for this exact working tree, so several commits made from
      one tested tree pass straight through.
  - `commit-msg` refuses Conventional Commit prefixes (`feat:`,
    `test(x):` and the like).
  - `pre-push` refuses while tracked files have uncommitted changes,
    except Markdown, `docs/`, `.qwen/` and `.claude/`. Then it runs
    `scripts/ci-local.sh`, the same steps as the `checks` job in
    `.github/workflows/ci.yml`; keep the two in step.
  - Don't bypass them with `--no-verify`. If a hook is wrong, fix the hook.
- **After pushing**, check that the CI run went green
  (`gh run list --workflow ci.yml --limit 1`).
- **e2e runs locally, in pre-commit, not in CI** (owner's request,
  2026-11-16). CI stays light: checks and images on every push, and e2e
  only when run by hand.

## Testing

- **Run the whole Playwright suite before committing.**
  - Use `scripts/e2e-full.sh` against a stack started with
    `./start-local.sh`. It covers the `chromium`, `mobile` and `tablet`
    projects: about 530 tests, about 45 minutes.
  - pre-commit enforces it. Running the script yourself first records the
    pass for the current working tree, so the commit doesn't rerun it.
  - **Recorded pass:** the fingerprint covers every file except Markdown,
    `docs/`, `.qwen/` and `.claude/`, tracked or not. It's stored in the
    git dir's `e2e-passed`, and an edit during the run records nothing.
  - **Worktrees:** the stack serves the main checkout, so run the suite
    there. A worktree whose files match can commit on that pass.
  - **Don't settle for the one spec you touched.** Single-spec runs let a
    sign-out security bug ship unnoticed from 2026-10-09 to 2026-10-15.
- `06-session.spec.ts` pins `SCARCE_SKILL_ID` and `SHAPES_SKILL_ID` to
  skills with a specific question mix. Content edits to those skills can
  silently break 8+ tests: one `fill_blank` stalls the tile-clicking
  helper. If you touch them, re-check their counts, as the file header
  explains.

- `e2e/09-accessibility.spec.ts` runs axe-core (WCAG 2.0/2.1/2.2 A+AA
  and Section 508) on public, student and teacher pages and on all 6
  student themes, and fails on any violation. When styling text:
  - on light cards, use `text-student-muted` (#4B5563), not gray-500;
  - on the dark auth and legal pages, use at least `text-white/50`, and
    `/60` over the gradient;
  - for themed text on a tint of the same color, mix the text toward
    black;
  - never fade a whole card with `opacity` to mean "locked".

  axe can't measure text over gradients. `e2e/a11y-layout.ts` covers
  that: it checks contrast against every gradient stop, as well as reflow
  at 320px and text spacing. Images still need a human eye. On the
  purple page headers, keep body text solid white; WebKit measured
  `white/90` at 4.49:1. Material Symbols icons must be `aria-hidden`;
  give an icon-only button an `aria-label`.
- New pages need two things:
  - A `layout.tsx` exporting `metadata.title`, because client pages can't
    export metadata. The root template appends "— CogniMesh".
  - If logged in, to sit inside `AppLayout`, which provides the skip link
    and `#main-content`.

  Announce new results through a status region that's always mounted,
  like the session page's, not one created at the same moment as its
  text.

## Auth invariants

- Sign out must go through `api.auth.logout()`, which revokes the refresh
  token server-side and clears the httpOnly cookies, followed by a full
  page load. `clearAuth()` only clears client-side state. Before
  2026-10-15 Sign out used `clearAuth()` alone, and the account stayed
  signed in.
- Rate-limit keys may only come from a **verified** token
  (`verifiedUserId()` in `middleware/auth.ts`), never from a decoded but
  unverified JWT. Until 2026-10-15 the global limiter did the latter, so a
  forged `sub` could mint unlimited buckets or drain a specific student's.
- Build limiters with `createLimiter()` (`lib/rate-limit.ts`) inside
  `createApp()` or a router factory, never at module load. In production
  the Redis store loads its scripts when created, and the Redis client has
  no offline queue, so it must already be connected.
- **"Authenticated" is not a privacy boundary.** When the demo lesson is
  on, `POST /auth/demo` gives any visitor a real student token. It's off
  by default and in production (`ENABLE_DEMO` and
  `NEXT_PUBLIC_ENABLE_DEMO`, since v1.53.0), and the route doesn't exist
  while it's off. The rule below still holds either way. So any endpoint that returns other
  students' data must scope it to the requester's own classrooms, like
  `requireSelfOrTeacher` and the leaderboard do. Until 2026-10-28 the
  leaderboard ranked every student in every school, by name, for anyone.
- **Questions reach the client only through
  `QuestionRepository.toDTO(question, sessionId)`.**
  - Bank ids follow the answer: ordering items are `a, b, c…` in order, and
    matching pairs `l0`↔`r0`. So every choice gets a per-session HMAC id,
    and choices are sent shuffled.
  - Matching goes out as separate `leftItems` and `rightItems`, never
    `pairs`.
  - Grading goes through `unmaskAnswer`, which grades raw bank ids as
    wrong.
  - Until 2026-10-28, ordering and matching answers could be read straight
    from the payload.
- **Each question a session serves is graded once.**
  - `sessions.current_question_id` (V12) holds the question being asked.
  - `answered_question_ids` (V13) records every question claimed.
  - Serving is a compare-and-set (`serveQuestion`). Concurrent requests
    all get whichever question was served first, and it never serves a
    question that was already answered.
  - `submitAnswer` claims the question just before its first write.
    Anything else gets a 409, and the page reloads into the waiting
    question. If recording fails, `releaseClaim` undoes the claim.
  - Resume re-serves the waiting question unless it's gone or retired.
  - Before v1.37.4 a student could answer wrong, read the explanation that
    comes back, and resubmit the same question for credit.
- **A student account comes only from a parent's consent or a teacher's
  class (COPPA).**
  - **Parent:** `POST /auth/register/child` (since v1.43.0), the
    `/register/student` page.
    - It requires `consent: true`.
    - One transaction writes the student, a parent record (V18: no login of
      its own, so `parents.user_id` may be null) and a `consent_given`
      entry in `coppa_consent_log`.
    - The child signs in with the parent's email and password.
  - **Teacher:** classroom provisioning.
  - Direct student sign-up (`/auth/register/student`) stays a 403. Never add
    a path that creates a student without one of these two.
  - **Teacher accounts are off in production.** `deploy-prod.yml`'s
    `TEACHER_LOGIN_ENABLED` feeds the API's `ENABLE_TEACHER_LOGIN` and the
    web's `NEXT_PUBLIC_ENABLE_TEACHER_LOGIN`. Local runs and CI keep them
    on, because the e2e helpers create students through a teacher.
- **Only the teacher who created a student's login may reset its password
  or pictures, or offer it on picture sign-in.**
  - `students.provisioned_by_teacher_id` (V17) records that teacher, and
    `loginCreatedBy` (`auth.repository.ts`) is the one SQL rule for it.
  - Enrollment isn't enough: any student can join another class with its
    join code.
  - Until v1.42.0, any teacher with the student in a class could reset the
    pictures and sign in as the child, including a self-registered teacher
    who got a child to enter their join code.
- **Only a 401 from `/auth/me` means "signed out".**
  - `getMe()` retries a failed request or any other status with backoff,
    and its callers wait.
  - `sessionHasEnded()` is true only on a 401.
  - Nothing may redirect to `/login` or call `handleSessionExpired()`
    because a request failed. WebKit cancels a page's pending requests the
    moment a reload starts.
  - Until v1.40.1 a failed check counted as signed out. Reloading
    `/session` on an iPhone or iPad then landed on Home. A Wi-Fi blip during
    the 30-second check signed the student out.

## Grades and the free tier

- **Grades** run `PK` (Pre-K, ages 3–5) to `8`.
  - `PK` was added in v1.55.0. It's in the database checks, the `GradeLevel`
    type, the API validators and the content schemas.
  - Show a grade with `gradeLabel()` from `apps/web/src/lib/grades.ts`:
    "Pre-K", "Kindergarten" or "Grade 3".
  - **Pre-K questions** (`content/specs/prek/README.md`) are tap-only with
    picture choices and no A–D letters, and read themselves aloud without
    their pictures or choices.
  - **Kindergarten questions** (`content/specs/math/K/README.md`, since
    v1.61.0) count pictures as Pre-K's do, at any grade:
    - a prompt's trailing pictures show in rows under the words, split
      only after a "?" or ".";
    - picture choices show bigger pictures, each row of five kept whole;
    - Read aloud skips a choice that is only pictures.

    Kindergarten keeps its A–D letters and doesn't read itself aloud.
    Whether it should is the owner's call.
- **The free tier is Math at the student's own grade** (the owner's
  decision, 2026-11-14). It used to be Grade 2 Math for everyone.
  - The API's `assertSubjectAccess` (`curriculum.router.ts`), the subjects
    page and the terms page must change together.
  - Premium unlocks every subject and grade.

## The Library (books)

Real books, read a page at a time (since v1.104.0). The design is in
`claude-agent/analysis/2026-12-04-mindmesh-book-library-design.md`.

- **Books:** `content/books/<grade>/<bookId>/book.json`, with its pictures in
  `images/`. The JSON is the source of truth, so edit it directly. The books
  were imported from Project Gutenberg and Standard Ebooks by a one-off
  builder that isn't in the repo; the phase 1 note in `claude-agent/analysis/`
  (2026-12-05) describes it.
- **Which books** (owner's decisions, 2026-12-04):
  - US public domain, published 96 or more years ago (the checker computes
    the year), or CC BY 4.0; never NC or ND;
  - no book with a slur or a demeaning portrayal, however innocent it seems.
    A story collection may drop just that story: *Jataka Tales* leaves out
    "Granny's Blackie";
  - every book records its content review (`review`). Each group label the
    checker flags ("savage", "Indian") needs a reason in
    `review.allowedTerms`;
  - Gutenberg's name appears nowhere a reader sees, as its licence asks of
    reworked texts.
- **Checking:** `npm run books:verify` (from `apps/api`). After changing a
  book's chapters, add `-- --write-catalog` to rewrite
  `modules/books/book-catalog.ts`, the API's chapter counts. A unit test
  fails when they're stale.
- **Serving:** the web export writes each chapter and picture as a static
  file (`app/books/[book]/[file]/route.ts`, force-static). So a deploy ships
  the books, and there's nothing to reseed. The API only keeps places (V76
  `book_progress`): a chapter and a block, never a page number.
- **Premium only.** The files are public, so the gate is the API's
  `requirePremiumStudent` (`books.router.ts`) and the UI's lock on the
  Library, the Home card and the Subjects link. Staff can read but keep no
  place.
- **The reader** flows a chapter into CSS columns. JS fits `--page-h` so the
  page-turn buttons stay on screen; from 1024px wide it shows a spread.
  `a11y-layout.ts` lets columns sit beside a `[data-paged]` frame, but fails
  text cut at its edges.
- **Tests:** `19-library` reads `jataka-tales` as its chapter book and pins
  its chapter count, 17. `09-accessibility` scans the Library and the reader
  on every theme and in each state.

## Infrastructure choices

- **Stay inside GCP.** Owner's standing direction (2026-10-15): when adding
  any infrastructure — messaging, monitoring, error tracking, scheduling,
  caching — reach for the GCP-native service (Pub/Sub, Cloud Monitoring,
  Cloud Logging / Error Reporting, Cloud Scheduler, Cloud Tasks) before a
  third-party or self-hosted one. Combine that with `GCP_DEPLOYMENT.md`'s
  existing cost rule: nothing that bills while idle (why Cloud SQL and
  Memorystore were ruled out, and Postgres/MongoDB/Redis self-host on the
  free `e2-micro` VM instead).
- **No event bus exists.** Kafka was removed on 2026-10-15. It never ran in
  production (no broker was ever provisioned, so every event since launch
  was silently dropped) and nothing consumed its events. MongoDB
  `session_responses` is the only event record. If a real consumer is ever
  needed, use Pub/Sub — don't reintroduce Kafka.
- **Redis's only jobs are rate-limit counts (production only) and the
  `/health` ping.** Rate-limit keys look like `rl:<limiter>:<key>`, and the
  counts are shared across Cloud Run instances. Nothing else is cached or
  shared through it, so check before assuming otherwise. Rate limiting
  lives in the app rather than in Cloud Armor, because Cloud Armor needs an
  external load balancer, which bills while idle.
- **Email** goes through `lib/email.ts` (nodemailer). The only email the
  app sends is Help & feedback (`modules/support`, `/help`, since
  v1.54.0); the other templates in `email.ts` are unused.
  - **Locally** it's Mailpit: SMTP on `localhost:1025`, UI and API on
    `:8025`. `17-support.spec.ts` reads the emails back from Mailpit's API.
  - **Production** needs `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
    `SMTP_PASS` and `SMTP_FROM`. Without `SMTP_USER` nothing is sent, and
    `/help` shows only the support address. As of v1.54.0 production has
    no SMTP credentials. The API's egress is `private-ranges-only`, so it
    can reach an outside SMTP server on 465 or 587.
- **Client IPs on Cloud Run** (measured 2026-10-15): the socket peer is
  always `169.254.169.126`, and Google appends the real client IP as the
  **last** `X-Forwarded-For` entry, after anything the client sent. Hence
  `app.set('trust proxy', 1)` in `app.ts`. Without it every client shares
  one IP; `true` would let clients spoof theirs.

## Production access

- Deployed on GCP free tier, project `mindmesh-edu`: **API and adaptive
  engine both run on Cloud Run** (`api`/`adaptive-engine` services,
  `us-central1`, images in Artifact Registry repo `mindmesh`), **web on
  Firebase Hosting** (static Next.js export, site `mindmesh-edu`). The
  `mindmesh-backend` Compute Engine VM (zone `us-central1-a`) hosts
  **only the databases** — Postgres (skills catalog) and MongoDB
  (question bank) — not the API itself; an earlier version of this note
  said the API ran on that VM, which was wrong.
- **Billing** (since 2026-12-02): the project bills to the "Firebase
  Payment" account (`01F827-ABE16D-61AB7B`), a real payment method, so
  usage past the free tier is charged.
  - **The outage:** the original account, `018C80-…`, closed, and GCP
    turned off billing. That stopped the database VM and Cloud Run from
    2026-12-01 21:35 to 2026-12-02 about 21:15 UTC.
  - **Recovery:** the owner chose to re-link the project. Then:
    - start the VM;
    - expect `/health` to flap between 200 and Google's 503 for about 30
      minutes;
    - deploy only after 5 minutes of steady 200s. During the flapping, a
      `db-migrate` job failed with "exit code 0, Unknown error".
  - **Symptom to recognize:** "This API method requires billing to be
    enabled" from any gcloud or Artifact Registry call. Check `gcloud
    billing projects describe mindmesh-edu`.
  - **Approval:** changing billing is the owner's call.
- **Backups**: the `mindmesh-backend` disk has a daily snapshot schedule
  (`mindmesh-daily-backup` resource policy, added 2026-10-15 after an
  architecture review found zero backups existed) — 7-day retention,
  stored in `us-central1`, snapshots kept even if the disk itself is
  deleted (`onSourceDiskDelete: KEEP_AUTO_SNAPSHOTS`). These are
  crash-consistent disk snapshots, not application-consistent
  (`guestFlush: false`) — fine for Postgres/MongoDB, which both recover
  cleanly from an unclean-shutdown state via WAL/journaling, but not a
  substitute for a true `pg_dump`/`mongodump` logical backup if that's
  ever needed (e.g. for restoring into a *different*-version database).
  **Restore was tested on 2026-10-16.** I created a disk from that day's
  snapshot, booted a throwaway e2-micro from it (`--no-address
  --no-service-account`, no startup script), and all three containers came
  up healthy on their own from `/opt/mindmesh/docker-compose.prod.yml`. The
  data matched production: 23,930 questions and 43 session responses in
  MongoDB; 28 users, 25 students, 15 classrooms and 264 skills in
  Postgres. The clone was then deleted. To restore for real:
  ```bash
  gcloud compute snapshots list --project mindmesh-edu
  gcloud compute disks create <new-disk> --source-snapshot <snapshot> \
    --type pd-standard --zone us-central1-a --project mindmesh-edu
  ```
  Then either boot a replacement VM from that disk and point the
  `DATABASE_URL`/`MONGODB_URI`/`REDIS_URL` secrets at its internal IP, or
  stop `mindmesh-backend`, swap its boot disk, and keep the IP
  (`10.128.0.2`). The internal IP is the only thing Cloud Run depends on.
  Use `ssh ... -- -o ConnectTimeout=30` for IAP SSH; macOS has no
  `timeout` command.
- **Monitoring** (set up 2026-10-15, all $0):
  - An uptime check, `mindmesh-api-health-YpDBDquV1Mc`, calls the API's
    `/health` every 5 minutes from 3 US regions. `/health` returns 503
    when Postgres, MongoDB or Redis is unreachable.
  - The alert policy "MindMesh API is down or a database is unreachable"
    emails the project-owner account when 2 or more regions fail. Its
    documentation field holds a short runbook.
  - Error Reporting groups the API's unhandled errors. That needs the log
    format from v1.35.5 (`severity` plus a top-level `stack_trace`); older
    images log with no severity.
  - Emails for **new** error types need a one-time console step: Error
    Reporting → Configure notifications → pick the existing channel.
    There's no API for it.
  - **Dashboard:** "MindMesh production" in Cloud Monitoring (added
    2026-11-10). Its source is `infra/monitoring/dashboard.json`.
    - **Shows:**
      - `/health`, overall and per checker region;
      - API and engine requests by status class;
      - API latency;
      - Cloud Run instances, memory, CPU and cold starts;
      - database VM CPU, and time since boot (a drop means a reboot);
      - down alerts and error logs;
      - sessions started and completed.
    - **VM memory isn't on it:** the VM has no Ops Agent.
    - **Session counts** come from the log-based metrics
      `mindmesh_sessions_started` and `mindmesh_sessions_completed`.
      They match the API's `Session started` and `Session completed`
      log lines, so renaming either message breaks them.
    - **To change it:** edit the JSON, then
      `gcloud monitoring dashboards update
      projects/288706330385/dashboards/60fb4acb-f413-4e0b-b596-30b776ed8581
      --config-from-file=infra/monitoring/dashboard.json --project
      mindmesh-edu`.
- **The database VM's compose file** is `/opt/mindmesh/docker-compose.prod.yml`.
  `infra/production/docker-compose.prod.yml` is a reference copy with the
  passwords replaced by placeholders; keep the two in sync.
  - Each container has a hard `mem_limit` on a 1 GB VM. Anything heavy
    running inside a container, like a `mongosh` healthcheck, gets
    OOM-killed. Check with
    `gcloud compute instances get-serial-port-output mindmesh-backend ...
    | grep "Killed process"`.
  - **The MongoDB memory fix and a swap file were applied on 2026-10-28**
    (about 01:28 UTC), with the owner's approval.
    - The VM's file now matches the reference copy: a 100 MB WiredTiger
      cache, and a TCP healthcheck every 30s instead of `mongosh` every
      10s.
    - The pre-fix file is `/opt/mindmesh/docker-compose.prod.yml.bak-20261028`.
    - There's a 1 GB `/swapfile`, kept across reboots by `/etc/fstab`.
    - Right after the restart, MongoDB used 208 MiB of its 300 MiB limit,
      not the ~110 MiB predicted. The VM's available memory went from 190
      MB to 424 MB.
  - The VM has stalled twice, and both times only a manual reset brought
    it back:
    - 2026-10-20, about 04:18 to 15:56 UTC. Memory starvation made it miss
      its DHCP renewal, so its network interface failed and it stopped
      answering.
    - 2026-10-25 about 20:00 UTC to 2026-10-26 13:45 UTC, about 18 hours.
      The serial console shows 17 `mongosh` OOM kills from 16:18 to 17:16
      UTC on the 25th, then metadata-server timeouts and MongoDB
      healthcheck timeouts from 19:06, then nothing after 20:47. What
      happened after that is unknown: the previous boot's journal hasn't
      been read yet.
  - The journal survives reboots; read an earlier boot with
    `sudo journalctl -b -1`. `/health` checks all three databases, so the
    uptime check catches a stall.
  - **A reset recovers it in about 4 minutes.** On 2026-10-26, polling
    `/health` every 20 seconds after the reset, each database first showed
    `ok` at: Redis +2:19, Postgres +2:44, MongoDB last at +4:06. Until then
    `/health` returns 503.
  - **The VM's `startup-script` metadata was removed on 2026-10-28.** It
    had run on every boot, not just the first. It's the original
    provisioning script, so each boot ran
    `apt-get update` and `apt-get install -y docker-ce ...`, which upgrades
    Docker to the latest release. When there's a new release, the upgrade
    restarts containerd and Docker, which restarts every database. After
    the 2026-10-26 reset, the upgrade restarted Docker from 13:51:19 to
    13:51:54 UTC. That caused a second outage from 13:51:22 to 13:52:44,
    about 4 minutes after the databases had come back. Removing it is
    safe: the 2026-10-16 restore test booted with no startup script and all
    three containers came up on their own. A copy is in
    `infra/production/startup-script.sh`. Docker no longer upgrades itself,
    so upgrade it deliberately, at a quiet time.
- **Removing a secret-backed env var from Cloud Run takes
  `--remove-secrets`, not `--remove-env-vars`.** The latter silently leaves
  the secret reference in place. On 2026-10-15 that, followed by deleting
  the secret, left every new `api` instance unable to start for about 4.5
  hours. It went unnoticed because a warm instance kept answering
  `/health`. After any secret or env change, check the new revision's
  first cold start, never a warm instance.
- DB access is via IAP tunnel only:
  ```bash
  (gcloud compute ssh mindmesh-backend --project mindmesh-edu --zone us-central1-a \
    --tunnel-through-iap -- -N -L 27018:localhost:27017 > /tmp/tunnel-mongoN.log 2>&1 &)
  until nc -zv localhost 27018 2>/dev/null; do sleep 2; done   # poll, don't fixed-sleep —
  # a fixed ~6s sleep has caused an ECONNREFUSED seed because the tunnel wasn't ready yet
  ```
- **Migrations go through `npm run db:migrate`** (`apps/api/src/lib/migrate.ts`,
  added 2026-10-16). It applies `infra/postgres/migrations/V<n>__*.sql` in
  numeric order, one transaction each, and records them in
  `schema_migrations`. It needs only `DATABASE_URL`. If a database already
  has tables but no `schema_migrations` history, the runner refuses to
  run, so it can't replay V1 on top of existing data. Record what's
  already there once with `-- --baseline-through=<n>`.
  - **In production, migrations run inside the deploy pipeline**
    (since v1.36.5). `deploy-prod.yml` updates and runs the `db-migrate`
    Cloud Run job after pushing the API image and before deploying the API.
    The job uses the API image, the `mindmesh-database-url` secret and the
    API's VPC settings, so nothing goes over a tunnel. A failed migration
    rolls back and stops the deploy before the new API goes live. To add a
    schema change, add `V<n+1>__*.sql` and deploy as usual.
  - **Migrations must work with the API that's already running.** A
    migration commits while the old API is still serving traffic, and it
    stays committed if a later deploy step fails. So add things first
    (nullable columns, new tables), and remove or rename them in a later
    deploy, once no running code uses them. Never drop or rename something
    the live API still reads in the same deploy.
  - The runner allows `--baseline-through` only once: on a database that
    has tables but no recorded history, and with N between 1 and the
    newest migration. A second baseline would mark new migrations applied
    without running them, so the runner refuses it.
  - **One-time baseline:** V1–V10 were applied by hand before the runner
    existed. Until production's `schema_migrations` is baselined, the
    runner refuses to run, and the deploy stops safely at the migration
    step. The first deploy after v1.36.5 must therefore be:
    ```bash
    gh workflow run deploy-prod.yml --ref main -f baseline_through=10
    ```
    After that, plain `gh workflow run deploy-prod.yml --ref main`.
- To seed/reseed MongoDB content: open the tunnel above, then
  `MONGODB_URI=... npx tsx src/lib/seed.ts` from `apps/api`, then close the
  tunnel.
  - `seed.ts` merges the hand-written questions (`content/items/`, loaded
    by `content-items.ts`) with the generated ones (`seed-generated.ts`).
  - The merge skips a generated question whose **exact prompt text**, or
    id, is already in the bank.
  - `db:verify` compares the skipped list with
    `content/generated-skips.tsv` and fails on any difference. Accept an
    intended change with `npm run db:verify -- --accept-skipped`.
  - A prompt repeated among hand-written items fails the loader.
- **Question ids are deterministic** (since v1.37.8): `q_` plus 16 hex
  characters of a SHA-256 of skill id and prompt (`seed-helpers.ts`
  `questionId`). `db:verify` errors on a repeated skill + prompt.
  - **Seeding is incremental** (`seed-plan.ts`). It inserts new questions,
    **replaces** changed ones whole and **archives** removed ones (`status:
    'archived'`), then prints the four counts.
    - Whole-document replacement means fields a new version no longer has,
      such as an old `answer` after a fill-in item becomes multiple choice,
      can't linger and reach students.
    - Archiving keeps recorded answers resolvable; serving only picks
      `active` questions. A question that returns is reactivated.
  - **What a reseed keeps:** `createdAt`, `responseCount` and
    `calibrationStatus`.
  - **What follows the bank:**
    - `irt`, until an item is `calibrated`;
    - all calibration, if a calibrated item's graded content changes
      (type, options, answer key, items, pairs). It resets to uncalibrated,
      because it's a different item now;
    - `status`. To pull a hand-written item, set `"status": "review"` (or
      `"draft"`) in its content file; setting `"active"` restores it. A
      status changed only in the database is undone by the next reseed.
  - **Ids:**
    - **Hand-written items** keep their pinned id when their prompt is
      edited.
    - **A generated item** changing its prompt or skill id gets a new id,
      and the old document is archived.
    - The merge also skips a generated question whose id matches a
      hand-written one, so an edited hand-written prompt can't let its
      generated twin back in under the same id.
  - **One ordered `bulkWrite`:** inserts and replacements first, then
    archiving, stopping at the first error. A failed run leaves duplicates,
    not missing questions; rerun to finish. The seed fails if the written
    counts don't match the plan.
  - **Reseed at low traffic.** A question served before a reseed and
    answered after it is graded against the new version, so a changed
    answer key can mis-grade that one answer.
  - **Indexes** (`lib/mongo-indexes.ts`, default names) are created at API
    startup (not awaited; a failure is logged as an error) and by every
    seed run (a failure stops the seed):
    - questions: `id` (unique) and `skillId`+`status`;
    - `session_responses`: `sessionId`+`questionId`.

    `infra/mongodb/init` used to create indexes in a database named
    `mindmesh` that nothing reads, so before v1.37.8 the app's collections
    had only `_id`. It now creates nothing.

## Deploying code (not just content)

- `.github/workflows/deploy-prod.yml` (manual `workflow_dispatch` only,
  never auto-triggered by a push), in order (since v1.42.6):
  - **Refuses** any ref but `main`, and any commit that `ci.yml` hasn't
    passed. It doesn't repeat CI's tests, so wait for CI to go green
    before deploying.
  - **Builds** the `api` and `adaptive-engine` images and pushes them to
    Artifact Registry.
  - **Migrates** the database with the `db-migrate` Cloud Run job (see
    "Migrations" above).
  - **Deploys the API without traffic**, tagged `candidate`, and
    requires the new revision's own `/health` to report every database
    `ok`. If that check fails, users stay on the previous revision and
    the deploy stops; only the migration has happened.
  - **Deploys the adaptive engine,** then sends all API traffic to the new
    revision.
  - **Builds and deploys the web static export** to Firebase Hosting.
  - **Checks** that the live API and web answer.

  **Rollback:**
  - API: `gcloud run revisions list --service api --region us-central1
    --project mindmesh-edu`, then `gcloud run services update-traffic api
    --to-revisions=<previous>=100 --region us-central1 --project
    mindmesh-edu`. That pins traffic; the next deploy's
    `--to-latest` unpins it.
  - Web: Firebase console → Hosting → release history → Roll back.

  It authenticates as `mindmesh-deploy@mindmesh-edu
  .iam.gserviceaccount.com` using the key already stored in the
  `FIREBASE_SERVICE_ACCOUNT` GitHub secret (originally added 2026-09-07
  for a Firebase-only workflow that was later removed; the secret was
  never deleted, so this reuses it rather than minting a new one).
  The old Vercel/Railway leftovers (`deploy-dev.yml`, `vercel.json`,
  `railway.toml`) were deleted on 2026-10-15. There's no dev environment.
- `.github/workflows/ci.yml` runs on every push to `main` and on every
  pull request, and is kept light. It has three jobs (since v1.42.6; e2e
  manual since v1.65.2):
  - **`checks`:**
    - build, including the web static export exactly as deployed;
    - typecheck, lint and API unit tests;
    - the adaptive engine's pytest suite;
    - `db:verify`, which needs no env vars and takes about a second.
  - **`images`** builds both production Docker images. It boots the API
    image (with `NODE_ENV=production`, against throwaway Postgres,
    MongoDB and Redis) and the engine image, and requires each `/health`
    to answer 200. A broken Dockerfile or startup fails here, not
    mid-deploy.
  - **`e2e`** runs the desktop (`chromium`) Playwright project against
    the stack `./start-local.sh` brings up, the same way as locally.
    - It runs only when started by hand (Actions → CI → Run workflow),
      and takes about 15–20 minutes.
    - Every commit has already passed the whole suite locally, in
      pre-commit (see "Testing").
    - On failure it uploads the Playwright report and server logs as the
      `e2e-report` artifact.

  Node 26 and Python 3.12 match the production images.
  `services/adaptive-engine/Dockerfile.dev` is on 3.12 too. Its old 3.14
  base couldn't build fresh, since numpy 2.2.1 has no 3.14 wheels.
- **To deploy production, run `gh workflow run deploy-prod.yml --ref main`**
  and watch it with `gh run watch`. It takes about 5 minutes. The service
  account's three extra IAM grants were applied on 2026-10-21 at the
  owner's request, and the first pipeline deploy succeeded that day.
  Claude Code's safety checks block running `gcloud run deploy` or a
  production build from a dev machine, so the pipeline is the way to
  deploy. The grants, for reference if the project is ever rebuilt:
  ```bash
  gcloud projects add-iam-policy-binding mindmesh-edu \
    --member="serviceAccount:mindmesh-deploy@mindmesh-edu.iam.gserviceaccount.com" \
    --role="roles/run.admin" --condition=None

  gcloud projects add-iam-policy-binding mindmesh-edu \
    --member="serviceAccount:mindmesh-deploy@mindmesh-edu.iam.gserviceaccount.com" \
    --role="roles/artifactregistry.writer" --condition=None

  gcloud iam service-accounts add-iam-policy-binding \
    288706330385-compute@developer.gserviceaccount.com \
    --member="serviceAccount:mindmesh-deploy@mindmesh-edu.iam.gserviceaccount.com" \
    --role="roles/iam.serviceAccountUser" --project mindmesh-edu
  ```
  The third grant is needed because both Cloud Run services currently run
  as the default compute service account (`288706330385-compute@...`),
  and deploying a new revision under that identity requires "act as"
  permission on it specifically — `roles/run.admin` alone isn't enough.
- Until those three grants exist, `deploy-prod.yml` will fail at whichever
  gcloud/docker step needs the missing permission. The old failure mode
  (before this was discovered, 2026-10-11/12) was different: it died
  immediately on a "Check Vercel secrets" step because the workflow still
  targeted Vercel + Railway, infrastructure that was abandoned in favor of
  the Cloud Run/Firebase Hosting setup above without the workflow ever
  being updated to match. If you see that specific failure again, the fix
  isn't to add Vercel secrets — it's to check whether `deploy-prod.yml`
  has regressed back to referencing Vercel/Railway.

## Question-bank content (content/items/ and seed-generated.ts)

Ongoing effort: widen every grade (K–8) × subject (math/ela/science/
social_studies) skill's question bank into a genuine curriculum reference,
not just hit a number. Hard constraint from the project owner: **every
question must be genuinely meaningful and correct for its stated grade
level** — no padding with near-duplicates, no filler. Math scales via
combinatorics (correctness is guaranteed by arithmetic); ELA/science/social
studies content is hand-authored fact banks, so volume comes from adding
more genuinely distinct, curriculum-true facts/examples, not from templating.
When a subject/grade's realistic fact pool runs out below a volume target,
stop there and report the real ceiling honestly rather than padding.

Where questions live (since v1.37.9):
- **Hand-written: `content/items/<subject>/<grade>/<skillId>.json`.** One
  file per skill, one line per field and per option, so review diffs show
  exactly what changed.
  - **Ids:** each item's `id` is pinned in its file, so fixing a prompt
    keeps the id. Add new items without an `id`, then run
    `npm run content:pin-ids` (from `apps/api`).
  - **Validation:** the loader (`content-items.ts`) checks every file
    against a strict schema, so a misspelled field fails. It also checks
    the file's path, and that ids and prompts are unique across all files.
  - **Optional v2 fields:**
    - `standards`;
    - `dok` (1–4);
    - `hint`;
    - `status` (`draft` or `review` keeps an item from being served);
    - `provenance` (`source`, `author`, `aiAssisted`, `reviewedBy`,
      `reviewedAt`). It stays in the file and never reaches the database.
  - **Not yet:** per-option rationales. The student payload
    (`QuestionRepository.toDTO`) strips only `isCorrect` from options, so
    any other option field would reach students before they answer. Add
    rationales only together with a whitelist there.
  - These items came from the old `seed.ts` literals and
    `seed-expansion.ts` (deleted in v1.37.9). `provenance.source` records
    which.
- **Generated: `seed-generated.ts`.** Templates in code; ids from
  `questionId(skillId, prompt)`.
- **Item specs: `content/specs/`.** One section per standard:
  - scope;
  - item families with DOK;
  - misconceptions behind each wrong option;
  - visual needs;
  - an example.

  Build new skills and generators from the spec, and update it when a
  reviewer changes it. Grade 3 math is specified (a draft, not yet
  teacher-reviewed).
- **Runtime families: `apps/api/src/families/`** (since v1.38.0). A
  family makes a fresh question from a seed each time a session needs one;
  nothing is stored in MongoDB.
  - **Ids:** `f_<familyId>_v<version>_<8 hex seed>`.
    `QuestionRepository.findById` regenerates the question from the id to
    serve, resume and grade it, so the answer key never leaves the server.
  - **Candidates:** `findCandidates` adds one fresh instance per family of
    the skill to the stored candidates, never repeating a prompt the
    session already had.
  - **The seed is visible** in the id, and the repo holds the generator, so
    a family must only ask what the student can already work out from the
    screen (as arithmetic is). A family whose answer isn't derivable from
    what's shown needs a sealed seed (e.g. HMAC'd with a server key) first.
  - **Versions:** bump a family's `version` whenever a seed would make a
    different question (its code, word lists, the shuffle, the seed
    helpers or the RNG). The old ids then stop resolving instead of being
    graded against a new question. `families.test.ts` pins each version's
    output; add a line for the new version, and never edit an old one.
  - **A new family needs:**
    - its spec in `content/specs/`;
    - a Postgres row for its skill (a `V<n>` migration);
    - an independent solver and choice judge in `families.test.ts`;
    - a pinned digest.
  - **Types:** fill-in, multiple choice (4 choices) and multi-select (since
    v1.40.0). A multi-select prompt ends "Select all that apply." itself, as
    every stored one does: Read aloud reads the prompt and choices, not the
    on-screen label.

    The property tests run 3,000 seeds through the same shape, cue,
    explanation, range and reading-level checks as stored questions.
  - **Figures** (since v1.50.0). A family can return a `figure`, which
    goes out as `prompt.figure`.
    - **Kinds:**
      - `number-line`. With `unit` (since v1.70.0) it's a whole-number line
        (grade 2): each mark is worth `unit`;
      - `ruler` and `line-plot` (since v1.51.0; eighths since v1.59.0).
        With `dots` (since v1.78.0) a line plot is a dot plot;
      - `picture-graph` and `bar-graph` (since v1.52.0);
      - `polygons` and `partition` (since v1.56.0). `polygons` with
        `together` (since v1.66.0) draws parts of one shape touching on one
        grid, for composing shapes;
      - `angle` (since v1.59.0): rays from one vertex, drawn to scale, with
        labelled arcs. With `full` (since v1.74.0) the vertex sits in the
        middle and rays go all the way round, for two lines that cross; an
        unknown can be labelled with an expression such as "3x + 10";
      - `cubes` (since v1.67.0): boxes built from unit cubes, side by side,
        drawn in an oblique view;
      - `coordinate-grid` (since v1.71.0): the first quadrant, 10 squares
        on each axis, counting by `step`, with optional axis titles and
        points named P, Q, R, S, T or W (never A to D, which letter the
        choices). With `from` below 0 (since v1.75.0) it shows all four
        quadrants, up to 20 squares an axis, with the numbers along the
        axes; `polygon` joins the points into a shape. With `image` (since
        v1.80.0) a second shape is drawn dashed, its corners named with primes
        (P′ is the image of P); `path` joins the points without closing;
      - `histogram` and `box-plot` (since v1.78.0). A histogram's touching
        bars stand over equal whole-number intervals, labelled "10–19" under
        each bar. A box plot's five values each sit on a numbered mark of its
        number line;
      - `transversal` (since v1.81.0): two parallel lines crossed by a third
        at `slant` degrees, with an angle marked in one of the four corners
        at either crossing. Above right and below left measure `slant`; the
        other two, 180 minus it. The slant stays at least 15° from
        perpendicular, so equal and supplementary angles look different;
      - `net` (since v1.83.0): a solid's faces, rectangles and triangles,
        drawn touching on a grid of unit squares.

      `QuestionFigure` picks the drawing. A description says what's drawn,
      not the answer: "4 symbols", not "20 kids".
    - **Drawing:** it's data, not an image: the browser draws it as SVG
      (`apps/web/src/components/figures/`).
    - **Positions** are whole tick indexes, so the data shows exactly what's
      drawn.
    - **`description` is required:** screen readers announce it and Read
      aloud speaks it.
    - **Repeats:** a session's repeat check (`promptKey`) compares the
      words, the figure and the set of choices. So "What fraction is at
      point P?" can come up on different lines, and "Which one is the
      biggest?" with other animals (since v1.55.0).
    - **Tests** judge from the figure, not the words.
    - Hand-written items can't carry figures yet: the content schema doesn't
      allow them.
- **Reading passages: `content/passages/<subject>/<grade>/<passageId>.json`**
  (since v1.102.0, `content-passages.ts`). One file per passage, with its
  4 to 6 questions inline. Specs: `content/specs/ela/<g>/reading.md`;
  grades 3 (V74) and 4 (V75) are built.
  - **Sources** (owner's decisions, 2026-12-02):
    - public-domain literature for RL, published in the US 96 or more years
      ago (the loader computes the cutoff), with `source` naming the work
      and the copy used;
    - original, fact-checked informational passages for RI;
    - two skills per grade, `ela-<g>-reading-literature` and
      `-informational`.
  - **Storage:** every question carries a copy of its passage (`passage`)
    and its place among the active ones (`passageOrder`). So `findById`,
    `toDTO`, reseeding and archiving work unchanged. Editing a passage
    replaces its questions, and resets their calibration.
  - **Serving** (`passageCandidates`): a session serves a started
    passage's questions in order, without asking the engine. The engine
    picks only which passage starts next, and only one that fits in the
    20-question session.
  - **Ids and repeats:** ids hash skill, passage and prompt, and a prompt
    need only be unique on its passage. The generated-merge dedup and
    near-duplicate checks ignore other passages.
  - **Citations:** questions cite "paragraph N" or, in a poem, "stanza N".
    The loader checks each one exists. The passage marks what an
    explanation cites as evidence, and the answer dialog quotes it when it's
    one or two paragraphs. The dialog scrolls if it's taller than the
    screen.
  - **Checks:** `db:verify` checks words per grade, and Flesch-Kincaid
    against the CCSS band as a warning. Its sentence count includes
    sentences that end inside quotes, which text-readability misses. Poems
    and plays get no FK band: the CCSS supplement says quantitative measures
    don't apply to them.
  - **Plays** (`kind: "drama"`, since v1.103.0) keep their printed speeches
    and bracketed stage directions; the cast list becomes one paragraph
    headed CHARACTERS. They render as plain numbered paragraphs.
  - **Words to leave out:** passages follow the rule the owner set for the
    book Library (2026-12-04) and skip any text with a slur or a demeaning
    portrayal, even an innocent-seeming one. *Black Beauty*'s Chapter 1
    calls the colt "Darkie", so grade 4 uses Chapter 3.
  - **UI:** two columns from 1024px wide. Below that, a Passage / Question
    switch: a new passage opens on the passage, the next question on the
    question.
- **Hints** (since v1.39.0) are shown before answering, by the session
  page's Hint button.
  - A question without its own hint gets a general tip.
  - `db:verify` fails a stored hint that states the answer, and the family
    tests apply the same rule (`hintGivesAnswer`).
  - Each response records `hintUsed` in `session_responses`. It isn't used
    in scoring yet: whether a hinted correct answer counts toward mastery
    is an owner decision.

Field names to use when writing scripts against the data (differ from
instinctive names): a question's grade is `gradeLevel` (string), not
`grade`; question text is `prompt.text`, not `prompt` (prompt is an object);
options are `options[].content.text` with `options[].isCorrect`.

Known recurring bug classes when adding content — check for these every
time before shipping:
- **Static-prompt-with-only-options-differing**: if a generator loop's
  prompt text doesn't change across iterations (only the MC options
  differ), the merge's exact-text dedup drops all but one. `db:verify`
  then fails, because the skipped list no longer matches
  `content/generated-skips.tsv`. Fix: embed the distinguishing content
  (names, values, sentence variants) into the prompt text itself.
- **Cross-grade/cross-skill exact-text collisions**: new content used to
  collide silently with shipped content from a *different* grade or skill.
  The merge kept whichever it met first. This happened twice on
  2026-10-12: a new grade-5 "Constitutional Convention" fact deleted an
  existing grade-8 one from the live set. Since v1.37.9 both cases are
  visible:
  - **Between hand-written items:** the content loader errors on any
    repeated prompt.
  - **Hand-written versus generated:** `db:verify` fails when the
    skipped list changes from `content/generated-skips.tsv`, naming each
    newly skipped prompt. Accept it only if it's intended
    (`npm run db:verify -- --accept-skipped`).
- **Fewer-than-4-real-options**: distractor-exclusion helpers
  (`distractorsExcl`) can run out of pool after filtering; always check
  `pool.length - excludedCount >= n`.
- **A wrong choice worth the same as the answer**: 2/10 for 1/5, 0.130
  for 0.13, or 0/2 for a slope of 0. It marks a right answer wrong,
  unless the prompt asks for a form ("in simplest form"). 334 questions
  shipped like this until v1.59.3. `db:verify` and the family tests now
  error on it (`equalValueWrongChoices`).
- **Degenerate modulo formulas**: `(k*a + c) % min(a, N)` collapses to a
  constant whenever `a <= N`, since `k*a mod a = 0`. Pre-scramble with a
  fixed unrelated prime before the range-clamping modulo.
- **Overshoot from loose modulo filters**: nested generator loops without
  an explicit cap can produce wildly disproportionate volume from one skill
  (seen: 12,404 questions from a single skill). Add explicit `cap` variables
  and tighten modulo filters to keep skills proportionate.
- **Always-option-A bias**: MC correctness defaulting to index 0. The
  hand-written items were rebalanced once, when they still lived in
  `seed-expansion.ts`, and their option order is now fixed in the content
  files. Write new hand-written items with the correct answer in varied
  positions. `seed-generated.ts` places answers deterministically per
  generator.
- **Fill-in questions that can't be graded fairly**:
  `SessionService.evaluateAnswer` grades `fill_blank` as a
  case-insensitive exact match. Since v1.58.0 it also ignores the commas
  in a number, so 3,400 and 3400 match. So a fill-in can't test capitalization,
  since the uncapitalized sentence passes. An answer of more than a few
  words, especially a paraphrase, is effectively unanswerable. Use
  multiple choice for both. 19 such questions shipped until 2026-10-15.
  - **Glosses:** `fb()` automatically expands a gloss like "mechanical
    (motion) energy" into each variant. Hand-written items must list both
    variants themselves; `db:verify` and the content loader error if one
    is missing.
  - `db:verify` errors on all of these.

Verification tooling (`npm run db:verify` → `apps/api/src/lib/verify-content.ts`,
pure helpers in `content-checks.ts` with unit tests; deps: ajv,
string-similarity, text-readability):
- **Structural schema** validation per question type.
- **Near-duplicate detection.** Items are grouped by skillId and same
  correct answer before pairwise string-similarity, to avoid false
  positives on templated numeric variants.
- **Flesch-Kincaid reading-level warnings.** These are informational:
  many existing grade-5+ questions sit several grades above their stated
  level by design or vocabulary depth. Not a blocker.
- **An independent arithmetic re-check** of every "A op B = ?" prompt.
  It handles integers, decimals, comma grouping, a Unicode minus,
  parenthesized operands, fractions and mixed numbers, and flags division
  by zero.
- **An explanation-consistency check** on those same prompts:
  - a sentence-opening sign rule ("Adding a negative…", "Subtracting a
    positive…") must match the prompt's operation and the sign of B;
  - an explanation that states results ("= N") must state the answer
    among them.
- **Shape checks** for every question (`itemShapeProblems`):
  - only the answer fields its type uses;
  - unique choice ids, with no `:`;
  - the IRT guessing parameter by type;
  - gloss variants for fill-in answers.
- **Answer cues** (`answerCues`, since v1.37.10).
  - **What it checks:**
    - a correct option at least 25% and 8 characters longer than every
      other;
    - a wrong option with "always", "never", "only" and the like, when the
      correct one has none;
    - an explanation that adds nothing to the answer ("Roots is
      correct.", "Yes, that statement is correct.");
    - all/none of the above.
  - **Baseline:** the questions that had a cue on 2026-10-29 are listed in
    `content/cue-baseline.tsv`, keyed by question id and cue. Editing a
    prompt doesn't make an entry look new.
  - **What fails CI:**
    - a new cue;
    - a baseline entry that no longer applies.
  - **Flags:**
    - after fixing items, `npm run db:verify -- --accept-cues` shrinks the
      list; it never adds;
    - `--accept-cues=all` records everything, new entries included. Use it
      only on purpose.
  - **A deliberate exception** on a hand-written item goes in its content
    file: `"allowedCues": ["longest-correct"]`. The loader keeps that out of
    the database.
  - **CI output:**
    - per-subject cue rates;
    - the skills over the plan's 5% longest-correct line, worst first.
  - **Refused writes:** both baseline flags refuse to write while other
    errors exist.

For formats this checker can't parse (exponents, slope, word problems,
etc.), write a standalone one-off `apps/api/_verify-g*-arith.mjs` script
with its own independent parser and computation. Run it, then delete it
once it's clean; don't leave scratch verification scripts in the repo.

**Standards coverage:** `DATABASE_URL=… npm run content:coverage` (from
`apps/api`) regenerates `content/standards/COVERAGE.md`. It checks skills'
`ccss_standards` tags against the official lists in `content/standards/*.json`
(CCSS math and ELA, NGSS). Rerun it after adding skills or changing their
tags. It also lists any tag that matches no official standard.

Standard checkpoint procedure after any content edit, in order:
1. `npm run content:pin-ids`, if you added hand-written items;
2. `npx tsc --noEmit`;
3. `npm run db:verify` with no errors:
   - If the skipped-generated list changed on purpose, run it with
     `-- --accept-skipped` and commit `content/generated-skips.tsv`.
   - A new answer cue means fixing the item, or adding `allowedCues` to
     it for a deliberate exception.
   - After fixing baseline items, run with `-- --accept-cues` and commit
     `content/cue-baseline.tsv`;
4. `npx eslint src` (when `seed-generated.ts` changed);
5. fix the findings;
6. bump the `apps/web/package.json` version;
7. add a `CHANGES.md` entry;
8. commit;
9. open the IAP tunnel and reseed production;
10. close the tunnel;
11. push.
