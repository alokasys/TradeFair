# Transparent Service & Repair Tracking — Design Document

**Status:** Proposed  
**Owner:** Product + Engineering  
**Domain:** Consumer services (Auto, Home, Appliance repair)  
**Repo placement:** CogniMesh monorepo (turbo) — new `repair` module across `apps/api`, `packages/shared-types`, `apps/web`

---

## 1. Overview

### Problem
Everyday consumers dread surprise bills and vague updates from repair shops and contractors. Quotes arrive as dense, jargon-heavy itemizations ("transmission flush — $340.00") that customers cannot verify against fair local pricing, and once work begins there is no live view of progress — only phone calls and "we'll call you when it's done." This information asymmetry erodes trust and leaves customers vulnerable to overcharging, unnecessary work, and open-ended timelines.

### Solution
A web application that:

1. **Translates itemized quotes into plain language** — converts shop/contractor jargon into consumer-friendly explanations (what each item is, why it's needed, whether the price is fair).
2. **Benchmarks fair local pricing** — compares each line item against aggregated local pricing data so customers know if they're being quoted a fair market rate.
3. **Tracks live repair milestones** — gives customers a real-time, milestone-by-milestone view of repair progress with status changes, photos, and notes from the shop.

Supports **Auto**, **Home**, and **Appliance** repair categories.

### Goals
- Customers can upload or manually enter an itemized quote and see a plain-language breakdown.
- Customers see fair local pricing benchmarks per line item and per job.
- Customers track live milestones (quoted → approved → parts ordered → in progress → awaiting parts → quality check → completed → invoiced).
- Shops/contractors can update milestones and add timestamped photos/notes visible to the customer.
- Notifications on quote and milestone changes.
- Transparent invoicing tied to the approved quote (no surprise line items at billing).

### Non-Goals (v1)
- Payment processing (v1 shows invoice transparency; payment integration is v2).
- Scheduling/dispatch (v1 is tracking, not booking).
- Provider-side CRM beyond milestone/photo/note updates.
- Insurance claim integration.


## 2. User Personas

| Persona | Needs |
|---------|-------|
| **Homeowner / Car owner (customer)** | Understand quotes, verify fair pricing, track progress, avoid surprise bills. |
| **Repair shop / contractor (provider)** | Publish quotes, update milestones, share photos/notes, build trust with customers. |
| **Platform admin** | Manage categories, benchmark data, onboard providers, audit disputes. |

## 3. Functional Requirements

| ID | Requirement |
|----|-------------|
| **FR-1** | **Quote ingestion & translation** — Upload or manually enter an itemized quote (provider, line items with descriptions and prices). System translates each technical line item into plain language (what it is, why needed, typical purpose). Customer can edit/confirm the plain-language summary. |
| **FR-2** | **Fair local pricing benchmarks** — Per line item and per job, show low/fair/high price range based on the customer's region and repair category. Highlight line items that deviate significantly from the fair range (potential overcharge flag). Benchmarks sourced from aggregated historical quotes + public pricing datasets. |
| **FR-3** | **Live milestone tracking** — Each repair job has an ordered milestone timeline. Customer sees current status, completed steps, next step, and estimated completion. Providers can transition milestones and add timestamped photos and notes. |
| **FR-4** | **Notifications** — Email/in-app notifications when a quote is sent, approved, or a milestone changes. Alert when a final invoice exceeds the approved quote by more than a configurable threshold. |
| **FR-5** | **Documents & photos** — Attach photos to jobs/milestones (before/during/after). Store the original itemized quote document. |
| **FR-6** | **Access control** — Customers see only their own jobs. Providers see only jobs assigned to them. Admins see all. |

## 4. Non-Functional Requirements

- **Security:** Authenticated access; PII (address, phone, name) encrypted at rest; no payment card storage in v1.
- **Privacy:** Customer data not shared with other providers; benchmark data aggregated and anonymized before sharing.
- **Accessibility:** WCAG 2.1 AA; keyboard-navigable milestone timeline; color never the sole means of conveying overcharge flags (icons + text too).
- **Performance:** Job list loads < 1s; milestone updates propagate < 2s (polling v1, WebSocket/SSE v2).
- **Reliability:** 99.9% uptime; milestone state transitions are atomic.
- **Mobile-first:** Customers check status on-site at the shop.


## 5. Architecture

The application follows the existing CogniMesh monorepo conventions:

- **`apps/api`** — Express modular monolith; new `repair` module (`repository → service → router`), mounted at `/api/v1/repair`. Uses `pgPool` for PostgreSQL (structured, relational financial data).
- **`packages/shared-types`** — new `repair.ts` domain types shared by API + web.
- **`apps/web`** — Next.js 16 App Router + Tailwind 4; new `/repair` routes.
- **Auth:** Reuses existing JWT access/refresh cookies and `authenticate` middleware. Customer = `customer` role, provider = `provider` role.

### Data flow — Quote translation
1. Customer uploads an itemized quote (PDF/image) or enters line items manually.
2. API stores the raw quote; plain-language translation is generated (rule-based v1, LLM-assisted v2) and stored.
3. Web renders the plain-language breakdown alongside benchmarks.
4. Customer approves/rejects; the milestone clock starts on approval.

### Data flow — Milestone tracking
1. Provider updates milestone status (+ optional photo/note) via API.
2. API writes a timestamped milestone event to the job.
3. Web polls/receives the new status and notifies the customer.

## 6. Data Model

Defined in `packages/shared-types/src/repair.ts`.

**Enums / unions**
- `RepairCategory` = `'auto' \| 'home' \| 'appliance'`
- `RepairStatus` = `'quoted' \| 'approved' \| 'in_progress' \| 'awaiting_parts' \| 'completed' \| 'disputed' \| 'cancelled'`
- `MilestoneStatus` = `'pending' \| 'in_progress' \| 'completed' \| 'blocked'`
- `LineItemCategory` = `'labor' \| 'parts' \| 'fee' \| 'tax'`
- `QuoteStatus` = `'draft' \| 'sent' \| 'approved' \| 'rejected'`

**Core entities**

| Entity | Key fields |
|--------|------------|
| `RepairJob` | id, customerId, providerId?, category, title, description, status, addressCity/State/Zip, approvedQuoteId?, estimatedCompletionAt?, createdAt, updatedAt |
| `RepairQuote` | id, jobId, providerId, status, totalAmount, currency, plainLanguageSummary?, createdAt, approvedAt? |
| `QuoteLineItem` | id, quoteId, technicalDescription, plainLanguageDescription, category, quantity, unitPrice, lineTotal, benchmarkLow/Mid/High, overchargeFlag |
| `RepairMilestone` | id, jobId, title, description?, status, orderIndex, dueAt?, completedAt? |
| `RepairPhoto` | id, jobId, milestoneId?, url, caption?, takenAt |
| `PricingBenchmark` | id, category, serviceType, region, low, mid, high, currency, updatedAt |

**PostgreSQL tables:** `repair_jobs`, `repair_quotes`, `repair_quote_line_items`, `repair_milestones`, `repair_photos`, `pricing_benchmarks`.


## 7. API Design

All routes under `/api/v1/repair`, require `authenticate`, return `ApiResponse<T>`, validated with Zod.

| Method | Path | Description | Roles |
|--------|------|-------------|-------|
| GET | `/repair/jobs` | List jobs (paginated; filter by status/category) | customer, provider, admin |
| POST | `/repair/jobs` | Create a repair job | customer |
| GET | `/repair/jobs/:id` | Get job detail with quotes & milestones | customer, provider (assigned), admin |
| PATCH | `/repair/jobs/:id` | Update job (title, description, category) | customer, admin |
| POST | `/repair/jobs/:id/quotes` | Add an itemized quote to a job | customer, provider |
| GET | `/repair/jobs/:id/quote/plain-language` | Plain-language translation of latest quote | customer, provider, admin |
| PATCH | `/repair/jobs/:id/quotes/:quoteId` | Approve/reject a quote | customer |
| POST | `/repair/jobs/:id/milestones` | Add/update a milestone (+ photo/note) | provider (assigned), admin |
| GET | `/repair/benchmarks` | Fair pricing benchmarks for category/region | all authenticated |
| POST | `/repair/jobs/:id/photos` | Upload a photo to a job | provider (assigned), customer |
| GET | `/repair/providers` | List service providers by category/region | customer, admin |

**Error codes:** `JOB_NOT_FOUND`, `QUOTE_NOT_FOUND`, `MILESTONE_NOT_FOUND`, `FORBIDDEN`, `VALIDATION_ERROR`, `RATE_LIMITED`.

## 8. Frontend Design (Next.js App Router)

Routes under `/repair`:

| Route | Purpose |
|-------|---------|
| `/repair` | Job dashboard — list of active/recent jobs with status chips. |
| `/repair/new` | Create a job + enter/upload an itemized quote. |
| `/repair/[jobId]` | Job detail — milestone timeline (visual progress bar), plain-language quote breakdown, benchmarks, photos, notes. |
| `/repair/[jobId]/quote` | Dedicated plain-language quote view with line-item breakdown & overcharge flags. |
| `/repair/benchmarks` | Browse fair local pricing by category/region. |

**UI tokens** (from `docs/design/README.md`):
- Colour: primary `#00288e`, success `#006c49`, error `#ba1a1a`, surface `#f9f9ff`, on-surface `#111c2d`.
- Type: Rubik headings/labels/pills, Nunito Sans body.
- Shape: rounded-3xl cards, tactile buttons (≥48px), chunky progress bars, full-round pill chips.
- Milestone timeline: progress bar + status chips; overcharge flags use error colour **plus** icon and text (never colour alone).

## 9. Security & Privacy

- Reuse existing auth (httpOnly JWT cookies) + `authenticate` middleware.
- Row-level access: customer sees own jobs; provider sees only assigned jobs.
- PII (address, phone, name) encrypted at rest; benchmark data aggregated & anonymized.
- No payment-card storage in v1; invoice amounts are display-only.
- Photos validated for type/size; served via signed URLs.

## 10. Milestones & Roadmap

| Phase | Scope |
|-------|-------|
| **P0 (MVP)** | Job CRUD, quote entry, plain-language translation, benchmarks, milestone timeline, provider milestone updates, email notifications, access control. |
| **P1** | Photo uploads, quote approval workflow, invoice-vs-quote variance alerts, LLM-assisted translation. |
| **P2** | Payments integration, scheduling/dispatch, provider dashboard, dispute flow, mobile push. |

## 11. Open Questions

- Where does plain-language translation live: rule-based in the API (v1) vs a dedicated LLM service (v2)?
- Are providers onboarded manually by an admin (v1) or via self-registration (v2)?
- Photo storage: S3/R2 signed URLs vs direct upload?
- Does a `users` table already exist in PostgreSQL for `customerId` to reference, or should jobs reference the auth `sub` directly?

`customerId` references the existing auth `users` table (see Open Questions).
