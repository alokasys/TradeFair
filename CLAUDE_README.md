# CLAUDE_README — CogniMesh Platform Context

> **RULEBOOK — Read this file at the start of every session before touching any code.**
> It records decisions made, what was built, what's next, and the rules to follow.
>
> **Maintenance rule:** Every session MUST update this file to reflect:
> - New files or modules added (update File Map and "What Was Built")
> - Decisions made or reversed (update Architecture Decisions)
> - Bugs fixed that reveal important constraints (add a note under the relevant section)
> - What is NOT built yet (keep the backlog current)
> - New API routes (update the API Routes section)
> - Date stamp at the bottom
>
> Think of this file as the product owner's memory. Claude must maintain it with the same care
> a senior engineer maintains a team wiki — not just as a log, but as living knowledge.

---

## What This Project Is

CogniMesh is a K-5 adaptive learning platform (Kindergarten through Grade 5), targeting ages 5-11.
It is modeled after IXL Learning but with a mobile-first, AI-augmented architecture.

**Subjects:** Math, ELA/Reading, Science, Social Studies
**Core mechanic:** The MeshScore (0-100) tracks mastery per skill. It's driven by IRT (Item Response Theory).
**MVP scope:** Grade 2 Math only, web only, 500 pilot students.

---

## Architecture Decisions (Do Not Reverse These Without Discussion)

### 1. Modular Monolith, Not Microservices (for now)
- One deployable: `apps/api` (Node.js/TypeScript/Express)
- Modules: `auth`, `curriculum`, `session`, `gamification`, `classroom`
- **Rule:** No module may import from another module's internal files. Only through service layer interfaces.
- Extract to separate service only when: (a) load data proves it, or (b) team ownership demands it.

### 2. Adaptive Engine is a Separate Python Service
- `services/adaptive-engine` — FastAPI, runs on port 8000
- It IS in the hot path (every answer submission calls it)
- **Circuit breaker** is in `apps/api/src/modules/session/adaptive.client.ts`
  - Opens after 5 consecutive failures
  - Falls back to rule-based question selection in `session.service.ts`
  - **Never let adaptive engine failure block a student from practicing**

### 3. IRT 3-Parameter Logistic (3PL) Model
- Theta (θ): student ability estimate, range [-4, 4]
- Items have: a (discrimination), b (difficulty), c (guessing factor)
- MAP estimation via `scipy.optimize.minimize_scalar` — N(0,1) prior
- MeshScore is derived from theta via logistic mapping (see `estimator.py`)
- New questions start as "uncalibrated" with default params {a:1.0, b:0.0, c:0.25}
- Shadow calibration: 1 uncalibrated question every 5 questions, doesn't affect score

### 4. Event Sourcing for Sessions Only
- Session responses are append-only events, stored directly in MongoDB
  `session_responses` (90-day rolling window) — not routed through a
  message bus. Kafka was originally planned as a second, permanent copy of
  these events, but never actually ran in production (no broker was ever
  provisioned; the publish calls failed soft and silently dropped every
  event since launch) and was removed 2026-10-15, so this was already the
  practical reality, just not the documented one.
- MeshScore and XP are derived/read models — rebuildable from
  `session_responses`, which is the actual source of truth, not a
  Kafka topic.
- PostgreSQL `sessions` table stores the session header (summary); responses are in Mongo
- If a real event consumer is ever needed (analytics pipeline, audit log,
  notifications), use **GCP Pub/Sub**, not Kafka — this project runs
  entirely on GCP-native, pay-per-use services (see `GCP_DEPLOYMENT.md`),
  and Pub/Sub fits that model directly; Kafka would mean self-hosting a
  broker on the same free-tier VM that already hosts three databases.

### 5. COPPA Compliance is Non-Negotiable
- No student PII beyond: display_name, grade_level, school_id
- Parent consent is required for direct-to-consumer student accounts
- School-provisioned students use "school official" COPPA exception
- `coppa_consent_log` table is immutable (NO UPDATE / NO DELETE rules)
- Data deletion must be complete within 30 days

### 6. Database per Bounded Context
- PostgreSQL: users, skills, mastery, sessions (headers), gamification, classrooms
- MongoDB: question bank documents, session response events
- Redis: rate-limit counts in production, shared across Cloud Run
  instances (since 2026-10-15). Session state and leaderboards in Redis
  are still aspirational and not implemented.
- ClickHouse (Phase 2): analytics events from Pub/Sub (not Kafka — see
  Architecture Decision 4 above)

---

## What Was Built (Session 2 — 2026-04-07)

### `apps/web` — Student UI (Next.js 14, Tailwind CSS)
**Entry:** `apps/web/src/app/layout.tsx`
**Dev server:** `npm run dev` → http://localhost:3000
**Design system:** Warm amber/gold palette, Plus Jakarta Sans (headlines), Lexend (body), Material Symbols icons.

Pages:
- `/` → redirects to `/dashboard`
- `/dashboard` — Home: welcome hero, 7-day streak grid, subject cards (circular SVG progress), today's goals
- `/subjects` — Math Kingdom: skill categories with mastery status badges (Mastered/Keep Going!/Score/0%)
- `/subjects/[subject]` — Dynamic subject view
- `/session/[skillId]` — **Full learning loop**: starts session via API on load, renders real questions (multiple_choice + fill_blank), submits answers, shows feedback overlay with explanation + XP + MeshScore delta, advances to next question automatically, shows completion screen with final stats
- `/awards` — Badge gallery: earned badges + locked (greyed, dashed border)
- `/backpack` — Item collection: equipped/rare/locked states
- `/progress` — Analytics: bar chart, subject performance bars, AI insights, recent sessions

Key UI patterns:
- `tilt-card` class — hover lifts subject cards 12px with scale
- `pressable-block` / `pressable-block-primary` — 3D press effect on answer buttons
- `filled-icon` — Material Symbols filled variant
- SideNav (desktop, fixed w-64) + TopNav (mobile) + BottomNav (mobile)
- API client: `apps/web/src/lib/api.ts` — wraps all API calls with JWT from localStorage

**Known limitations of current UI (updated Session 3 — see below, this list was stale):**
- All of the "not yet wired" / "mock data" items below were fixed in a later,
  unlogged session before Session 3 started — login/logout, registration
  (student + teacher, plus Google SSO), and subjects/awards/progress/profile
  are all wired to real API endpoints with httpOnly-cookie JWT auth. Session 3
  found the docs stale against the actual code and corrected this entry as
  part of the "every session must update this file" rule at the top.
- ~~Login/logout not yet wired~~ — done (`/login`, `auth.ts`, httpOnly cookies)
- ~~Student registration flow not built~~ — done (`/register`, `/register/student`)
- ~~Subjects page uses mock data~~ — done, calls `/curriculum/tree`
- ~~Awards, Backpack, Progress pages use mock data~~ — done, all call real endpoints

### Session 3 — 2026-09-05 — Production-readiness pass

Full repo audit (typecheck/lint/build/test + manual code review) requested by
the product owner ahead of a Firebase Hosting deploy. Found and fixed real
bugs, not just style:

**Correctness bugs:**
- `gamification.service.ts` had a fully-built and tested `processSessionCompleted`
  (session-completion XP bonus + "skill mastered" bonus + badge check) that
  `session.service.ts` **never called**. Students were only ever getting
  per-answer XP — the completion bonus and mastery badges were dead code.
  Wired it into `submitAnswer`'s `sessionComplete` branch.
- `session.service.ts` `finalStats` (shown on the session-complete screen) used
  `newTotalCorrect`/lifetime `skill_mastery` totals for `correctCount` and
  `accuracy` instead of the current session's own counts — so if a student had
  practiced a skill before, the completion screen showed wildly wrong stats.
  Now sourced from `completeSession()`'s session-scoped `correctCount`.
  `finalStats.xpEarned` was `xpEarned * answeredCount` (extrapolating the
  *last* answer's XP across all questions) — replaced with a real sum:
  `correctCount * CORRECT_ANSWER_XP + SESSION_COMPLETION_XP_BONUS + (mastered ? MASTERY_XP_BONUS : 0)`.
  These three constants are now exported from `gamification.service.ts` as the
  single source of truth, imported by `session.service.ts`.
- `apps/web/src/app/session/page.tsx` (frontend) had the same conflation bug:
  the completion screen accumulated XP client-side from per-question amounts
  only, so it still under-reported total XP even after the backend fix. Now
  prefers `result.finalStats.xpEarned` when present.
- `adaptive.client.ts` circuit breaker timeout was 100ms — almost certainly
  tighter than a real scipy MAP estimation call under load, meaning the
  adaptive engine could get marked "down" and the app would silently run on
  rule-based question selection even when the engine was healthy. Bumped to
  1000ms.
- `auth.service.ts` `issueTokens` hardcoded `expiresIn: 900` regardless of the
  configured `JWT_EXPIRY` env var — now derived from the signed token's own
  `exp - iat`, so it can't drift from what was actually configured.

**Security (IDOR):**
- `GET /classrooms/:id` and `GET /classrooms/:id/assignments` had `authenticate`
  middleware but **no ownership check** — any authenticated user (any role)
  could view any classroom's data (or its assignments) by guessing/incrementing
  an ID. Added `ClassroomService.assertClassroomAccess` — owning teacher or
  enrolled student only (checked via a new `ClassroomRepository.isStudentEnrolled`).
  Every other classroom endpoint already had this check; these two were the
  gap.

**Testing:**
- `apps/api` had **zero** real unit tests (`vitest run` picked up only the
  DB-dependent integration test and crashed on missing env vars — there was no
  `vitest.config.ts` excluding it). Added one, plus 36 real unit tests across
  `auth.service`, `gamification.service`, `session.service`, `adaptive.client`,
  `question.repository`, `classroom.service` — including regression tests for
  every bug above.

**Deploy target added — Firebase Hosting (`apps/web` only):**
- Added a `mindmesh` Hosting site under the `alokasys-apps` Firebase project
  (multi-site pattern, same as `alokaysys-mortgage-calc` under `alokaysweb`).
  `firebase.json` / `.firebaserc` live at the repo root.
- `/session/[sessionId]` and `/subjects/[subject]` were the only two routes
  using a dynamic path segment; both got converted/neutralized so the whole
  app can be a plain static export:
  - `/session/[sessionId]` → replaced by `/session?id=<skillId>` (query param,
    read via `useSearchParams` in a `Suspense` boundary). The old dynamic
    route now just 301s old links to the new form via a single placeholder
    static page (`output: 'export'` requires `generateStaticParams()` to
    return **at least one** entry for a dynamic route — an empty array is
    treated the same as "missing" and fails the build; this is a real
    Next 14.2.x behavior, not a config mistake).
  - `/subjects/[subject]` (already dead — a redirect stub with zero incoming
    links) got the same one-placeholder-param treatment.
  - All in-app links (`dashboard`, `subjects`, `progress` pages) updated to
    the new `/session?id=` form.
- `next.config.mjs`: `output: 'export'` and `images.unoptimized` are now gated
  behind `STATIC_EXPORT=1` so the existing Vercel pipeline
  (`deploy-production.yml`) is completely unaffected — it builds without the
  env var and still gets a normal `.next` SSR build.
- **The API/adaptive-engine backend is not deployed anywhere yet.** Firebase
  Hosting only serves the static frontend. `NEXT_PUBLIC_API_URL` still points
  at `localhost:3001` in the static build until a real backend URL exists
  (Railway, per `deploy-prod.sh`, or elsewhere) — until then the deployed
  Firebase site is a UI-only preview; login/session/etc. will fail against a
  real backend call.

### Bug Fixes Applied (Session 2)
- `curriculum.repository.ts` `upsertMastery` — fixed PostgreSQL type mismatch: `$3::smallint` cast to resolve `integer vs smallint` error (PG error 42P08)
- `auth.service.ts` `issueTokens` — now calls `findStudentIdByUserId` and includes `studentId` in JWT for student-role users (required for session endpoints)
- `next.config.ts` renamed to `next.config.js` — Next.js 14.2.5 does not support .ts config extension

---

## What Was Built (Session 1 — 2026-04-07)

### Monorepo Foundation
- `package.json` — npm workspaces: apps/*, packages/*, services/*
- `turbo.json` — Turborepo with build, dev, lint, typecheck, test pipelines
- `.gitignore`, `.nvmrc` (Node 20.18.0), `.prettierrc`

### `packages/config`
- `tsconfig.base.json` — strict TypeScript base (noUncheckedIndexedAccess, exactOptionalPropertyTypes)
- `tsconfig.node.json` — for Node.js services
- `tsconfig.nextjs.json` — for Next.js app (Phase 1)
- `tsconfig.react-library.json` — for shared UI package (Phase 1)
- `eslint.node.js`, `eslint.react.js` — ESLint 9 flat config

### `packages/shared-types`
Domain types shared across ALL services. **Never duplicate these in service-specific code.**
- `common.ts` — UUID, ISODateString, GradeLevel, Subject, Page<T>, ApiError, ApiResponse<T>
- `user.ts` — User, Student, StudentProfile, MeshPet, Parent, Teacher, AuthTokens, JwtPayload
- `curriculum.ts` — Skill, SkillMastery, SkillTreeNode, SkillTree, Classroom, Assignment
- `question.ts` — Question (union type), QuestionDTO (safe for client — no answers)
- `session.ts` — Session, StartSessionRequest/Response, SubmitAnswerRequest/Response
- `adaptive.ts` — IRT HTTP contracts between session-service and adaptive-engine

### `docker-compose.yml`
Single command: `docker compose up -d`
- PostgreSQL 16 — port 5432
- MongoDB 7.0 — port 27017
- Redis 7.2 — port 6379
- Adaptive Engine (auto-reload in dev) — port 8000
- Mailpit (local email) — SMTP 1025, UI 8025

### `infra/postgres/`
- `init/00_extensions.sql` — uuid-ossp, pgcrypto, pg_trgm
- `migrations/V1__create_users_and_identity.sql` — users, parents, students, teachers, schools, districts, refresh_tokens, coppa_consent_log
- `migrations/V2__create_curriculum_and_mastery.sql` — skills, skill_mastery, classrooms, class_enrollments, assignments, assignment_progress
- `migrations/V3__create_sessions_and_gamification.sql` — sessions, badges, student_badges, xp_ledger
- `seeds/S1__grade2_math_skills.sql` — 22 Grade 2 Math skills (full CCSS coverage) + 8 badges

### `infra/mongodb/`
- `init/01_init_collections.js` — questions collection (with JSON schema validation), session_responses (time-series, 90-day TTL), indexes

### `apps/api` (Modular Monolith)
**Entry:** `src/server.ts` → `src/app.ts`

Config / Infrastructure:
- `src/config/env.ts` — Zod-validated env vars, fails fast at startup
- `src/lib/db.ts` — PostgreSQL pool, MongoDB client, Redis — connect/disconnect all
- `src/lib/logger.ts` — Pino structured logging with PII redaction

Middleware:
- `src/middleware/auth.ts` — JWT validation (Bearer token), `requireRole()`, `requireSelfOrTeacher()`
- `src/middleware/error-handler.ts` — AppError class, Errors factory, global Express error handler

Modules:
- `auth/` — repository (CRUD for users, refresh tokens), service (register teacher, login, refresh, logout), router (POST /register/teacher, /login, /refresh, /logout, GET /me)
- `curriculum/` — repository (findSkillById, findSkillsBySubjectAndGrade, findMasteryForStudent, upsertMastery, computeUnlockedSkills), service (getSkillTree, getRecommendedSkills), router (GET /tree/:studentId, GET /recommendations/:studentId)
- `session/` — session.repository (createSession, recordResponse, completeSession, getSessionResponses, serveQuestion/claimCurrentQuestion/releaseClaim — one graded answer per served question), question.repository (findCandidates, toDTO — strips correct answers and gives choices per-session ids, unmaskAnswer — maps them back for grading), adaptive.client (circuit breaker HTTP client), session.service (startSession, submitAnswer — the full learning loop), session.router (POST /, POST /:id/answers)
- `gamification/` — service (processSessionAnswer, processSessionCompleted — XP ledger + badge evaluation)

### `services/adaptive-engine` (Python/FastAPI)
**Entry:** `app/main.py`
- `app/irt/model.py` — 3PL probability, Fisher Information, log-likelihood (pure math, no deps)
- `app/irt/estimator.py` — MAP theta estimation via scipy, theta_to_mesh_score mapping, compute_mesh_score_delta
- `app/irt/selector.py` — Maximum Fisher Information question selection, diagnostic sweep, shadow calibration probes
- `app/models.py` — Pydantic request/response models
- `app/routers/estimate.py` — POST /estimate
- `app/routers/next_question.py` — POST /next-question
- `tests/test_irt_model.py` — 20+ unit tests covering mathematical properties

---

## File Map (Key Files to Know)

| File | Purpose |
|---|---|
| `packages/shared-types/src/index.ts` | Domain type entry point — import from here |
| `apps/api/src/server.ts` | Server startup + graceful shutdown |
| `apps/api/src/app.ts` | Express app factory + dependency wiring |
| `apps/api/src/config/env.ts` | All environment variables (Zod validated) |
| `apps/api/src/modules/session/session.service.ts` | THE learning loop — startSession + submitAnswer |
| `apps/api/src/modules/session/adaptive.client.ts` | Circuit-breaker client for adaptive engine |
| `services/adaptive-engine/app/irt/estimator.py` | MAP estimation + MeshScore computation |
| `services/adaptive-engine/app/irt/selector.py` | MFI question selection |
| `infra/postgres/migrations/V2__create_curriculum_and_mastery.sql` | skill_mastery schema |
| `docker-compose.yml` | Complete local dev environment |
| `DEVELOPMENT.md` | How to run the project locally |

---

## What Is NOT Built Yet (Next Sessions)

### Next Priority: Student Registration + COPPA Flow
- `apps/api/src/modules/auth/` — needs `registerStudent()` with parent-initiated COPPA consent
- `apps/api/src/modules/auth/` — needs student PIN-based login (for K-2)
- Student account creation endpoint: `POST /api/v1/auth/register/student`

### Then: Classroom Module
- `apps/api/src/modules/classroom/` — create class, join via code, roster management
- POST /api/v1/classrooms, POST /api/v1/classrooms/join, GET /api/v1/classrooms/:id/students

### Then: Question Seeding Script
- `apps/api/src/lib/seed.ts` — script to insert Grade 2 Math questions into MongoDB
- Need ~60 real questions for the MVP demo

### Front-End Next Steps (apps/web — partially built)
- **Login page** (`/login`) — email/password form, stores JWT in localStorage, redirects to /dashboard
- **Wire subjects page** to real API: `GET /curriculum/tree/:studentId?subject=math&gradeLevel=2`
- **Wire dashboard** skill cards to real mastery data
- **Student registration** flow (`/register`) with parent COPPA consent
- **Teacher dashboard** — separate route group or separate app (`apps/teacher`)

### Phase 2 (After pilot):
- Analytics pipeline (Pub/Sub → ClickHouse)
- Parent portal
- Teacher dashboard with live classroom view
- ELA curriculum (K-5)
- AI question generation via Anthropic Claude API

---

## API Routes Built

```
POST   /api/v1/auth/register/teacher
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
GET    /api/v1/auth/me

GET    /api/v1/curriculum/tree/:studentId?subject=math&gradeLevel=2
GET    /api/v1/curriculum/recommendations/:studentId?subject=math&gradeLevel=2

POST   /api/v1/sessions
POST   /api/v1/sessions/:sessionId/answers

GET    /health
```

---

## Coding Conventions in This Repo

1. **TypeScript is strict** — `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. No `!` assertions except when provably safe (INSERT RETURNING rows).
2. **No circular imports** — shared-types ← packages ← services ← apps. Never the reverse.
3. **Repository layer = zero business logic** — only data access. Business logic lives in services.
4. **Zod validates all incoming HTTP requests** — parse at the router level, before calling services.
5. **AppError for all expected errors** — never `throw new Error()` in service code. Use `Errors.*` factory.
6. **Never log PII** — Pino redact config covers auth headers and passwords. Add new sensitive fields as needed.
7. **Fire-and-forget for non-critical async work** — gamification processing must not block the session response. Use `.catch()` to swallow gamification errors.
8. **SQL is raw** — no ORM. Explicit column aliases (`snake_case AS "camelCase"`) for TypeScript safety.
9. **MongoDB documents use `_id` as the question ID** — not a generated ObjectId; we set it to our own string key.
10. **Tests for IRT math are mandatory** — any change to `estimator.py` or `model.py` must keep all tests green.

---

## Environment Setup Reminder

```bash
cp .env.example .env.local
# Set JWT_SECRET to something 32+ chars for local dev
docker compose up -d
cd apps/api && npm run db:migrate && npm run db:seed
npm run dev --workspace=apps/api
```

Adaptive engine hot-reloads automatically via docker-compose volume mount.

---

## File Map (Updated)

| File | Purpose |
|---|---|
| `packages/shared-types/src/index.ts` | Domain type entry point |
| `apps/api/src/server.ts` | Server startup + graceful shutdown |
| `apps/api/src/app.ts` | Express app factory + dependency wiring |
| `apps/api/src/config/env.ts` | All environment variables (Zod validated) |
| `apps/api/src/modules/session/session.service.ts` | THE learning loop — startSession + submitAnswer |
| `apps/api/src/modules/session/adaptive.client.ts` | Circuit-breaker client for adaptive engine |
| `apps/api/src/modules/auth/auth.service.ts` | Auth logic — login, register, refresh, JWT issue |
| `apps/api/src/modules/curriculum/curriculum.repository.ts` | Skill tree + mastery upsert (see smallint cast note) |
| `services/adaptive-engine/app/irt/estimator.py` | MAP estimation + MeshScore computation |
| `services/adaptive-engine/app/irt/selector.py` | MFI question selection |
| `apps/web/src/app/session/[sessionId]/page.tsx` | Full session UI — start, answer, advance, complete |
| `apps/web/src/lib/api.ts` | Frontend API client (all endpoints, JWT from localStorage) |
| `apps/web/src/components/layout/AppLayout.tsx` | SideNav + TopNav + BottomNav wrapper |
| `infra/postgres/migrations/V2__create_curriculum_and_mastery.sql` | skill_mastery schema |
| `docker-compose.yml` | Complete local dev environment |
| `DEVELOPMENT.md` | How to run the project locally |

---

*Last updated: 2026-10-15 — Kafka removed entirely (it never actually ran in
production; see Architecture Decision 4). This file's broader content below
"Session 3" is otherwise unmaintained since 2026-09-05 despite this file's
own rule — several details are now stale (e.g. JWT lives in httpOnly
cookies now, not localStorage; student self-registration is blocked, not
built). Due a full pass to re-sync with reality, not done as part of this
change.*
