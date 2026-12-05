# CogniMesh — Development Guide

## Prerequisites

- Node.js 20+ (`nvm use`)
- Python 3.12+
- Docker + Docker Compose v2

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment config
cp .env.example .env.local

# 3. Start all infrastructure (Postgres, MongoDB, Redis, Adaptive Engine)
docker compose up -d

# 4. Run database migrations (./start-local.sh does this for you)
cd apps/api && DATABASE_URL=postgresql://cognimesh:cognimesh_dev@localhost:5432/cognimesh npm run db:migrate

# 5. Seed Grade 2 Math curriculum
cd apps/api && npm run db:seed

# 6. Start the API in dev mode (hot reload)
npm run dev --workspace=apps/api
```

## Services at a Glance

| Service | URL | Credentials |
|---|---|---|
| API | http://localhost:3001 | — |
| Adaptive Engine | http://localhost:8000 | — |
| Adaptive Engine Docs | http://localhost:8000/docs | — |
| Mailpit (Email UI) | http://localhost:8025 | — |
| PostgreSQL | localhost:5432 | cognimesh / cognimesh_dev |
| MongoDB | localhost:27017 | cognimesh / cognimesh_dev |
| Redis | localhost:6379 | password: cognimesh_dev |

## Running Tests

```bash
# All unit tests
npm run test:unit

# Adaptive engine tests (Python)
cd services/adaptive-engine
python -m pytest tests/ -v

# API unit tests
npm run test:unit --workspace=apps/api
```

## Key API Endpoints

```
POST /api/v1/auth/register/teacher   — Teacher registration
POST /api/v1/auth/login              — Login (all user types)
POST /api/v1/auth/refresh            — Refresh access token
GET  /api/v1/auth/me                 — Current user identity

GET  /api/v1/curriculum/tree/:studentId        — Skill tree
GET  /api/v1/curriculum/recommendations/:studentId — Next skill suggestions

POST /api/v1/sessions                — Start a session
POST /api/v1/sessions/:id/answers    — Submit an answer
```

## Project Structure

```
cognimesh/
├── apps/
│   └── api/                # Modular monolith — main backend
│       └── src/
│           ├── modules/
│           │   ├── auth/         # Auth + JWT
│           │   ├── curriculum/   # Skills, mastery, skill tree
│           │   ├── session/      # Practice sessions + learning loop
│           │   └── gamification/ # XP, badges
│           ├── middleware/       # Auth, error handling
│           └── lib/              # DB connections, logger
├── packages/
│   ├── shared-types/       # Domain types shared across all services
│   └── config/             # Shared TS/ESLint configs
├── services/
│   └── adaptive-engine/    # Python/FastAPI — IRT-based adaptation
│       └── app/
│           ├── irt/        # 3PL model, MAP estimator, MFI selector
│           └── routers/    # /estimate, /next-question
├── infra/
│   ├── postgres/
│   │   ├── migrations/     # Flyway SQL migrations
│   │   └── seeds/          # Curriculum seed data
│   └── mongodb/
│       └── init/           # Collection + index init scripts
└── docker-compose.yml      # Full local environment
```

## Adding a New Skill

1. Add to `infra/postgres/seeds/S1__grade2_math_skills.sql` or create a new seed file.
2. Add questions to MongoDB via the CMS (Strapi) or directly via `mongosh`.
3. Assign IRT parameters: use default `{a:1.0, b:0.0, c:0.25}` until calibrated.

## Architecture Decisions

See `docs/adr/` for Architecture Decision Records explaining why key choices were made.
