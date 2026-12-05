#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# CogniMesh — Local Development Launcher
#
# Starts everything needed to run the full stack locally:
#   1. Infrastructure (Postgres, MongoDB, Redis) via Docker
#   2. Database migrations + seed data
#   3. API server       → http://localhost:3001
#   4. Web frontend     → http://localhost:3000
#   5. Adaptive engine  → http://localhost:8000
#
# Usage:
#   ./start-local.sh          # Start everything
#   ./start-local.sh --stop   # Stop everything
#   ./start-local.sh --reset  # Stop, wipe DB volumes, restart fresh
# ─────────────────────────────────────────────────────────────
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log()  { echo -e "${GREEN}[cognimesh]${NC} $1"; }
warn() { echo -e "${YELLOW}[cognimesh]${NC} $1"; }
err()  { echo -e "${RED}[cognimesh]${NC} $1"; }
info() { echo -e "${BLUE}[cognimesh]${NC} $1"; }

# ─── Handle --stop / --reset ──────────────────────────────────
if [[ "${1:-}" == "--stop" ]]; then
  log "Stopping all services..."
  docker compose down 2>/dev/null || true
  # Kill background Node/Python processes started by this script
  pkill -f "tsx watch src/server.ts" 2>/dev/null || true
  pkill -f "next dev" 2>/dev/null || true
  pkill -f "uvicorn app.main:app" 2>/dev/null || true
  log "All services stopped."
  exit 0
fi

if [[ "${1:-}" == "--reset" ]]; then
  warn "Resetting: stopping services and wiping database volumes..."
  docker compose down -v 2>/dev/null || true
  pkill -f "tsx watch src/server.ts" 2>/dev/null || true
  pkill -f "next dev" 2>/dev/null || true
  pkill -f "uvicorn app.main:app" 2>/dev/null || true
  log "Volumes wiped. Restarting fresh..."
fi

# ─── 1. Ensure .env exists ────────────────────────────────────
if [[ ! -f .env ]]; then
  log "Creating .env from .env.example..."
  cp .env.example .env
  # Generate a random JWT secret for local dev
  JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
  if [[ "$(uname)" == "Darwin" ]]; then
    sed -i '' "s/CHANGE_ME_IN_PRODUCTION_USE_RS256_WITH_AWS_SECRETS_MANAGER/$JWT_SECRET/" .env
  else
    sed -i "s/CHANGE_ME_IN_PRODUCTION_USE_RS256_WITH_AWS_SECRETS_MANAGER/$JWT_SECRET/" .env
  fi
  log ".env created with generated JWT_SECRET"
fi

# Load .env into this shell so child processes (API, web) inherit it.
# apps/api/src/config/env.ts reads directly from process.env — there's no
# dotenv call in the app itself, so this step is required, not optional.
set -a
# shellcheck disable=SC1091
source .env
set +a

# ─── 2. Install dependencies ──────────────────────────────────
if [[ ! -d node_modules ]]; then
  log "Installing npm dependencies..."
  npm install
else
  info "node_modules exists, skipping install (run 'npm install' manually if needed)"
fi

# ─── 3. Start infrastructure via Docker ───────────────────────
log "Starting infrastructure (Postgres, MongoDB, Redis)..."
docker compose up -d postgres mongodb redis mailpit

info "Waiting for databases to be ready..."
# Wait for Postgres
for i in $(seq 1 30); do
  if docker compose exec -T postgres pg_isready -U cognimesh -d cognimesh >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

# Wait for MongoDB
for i in $(seq 1 30); do
  if docker compose exec -T mongodb mongosh --quiet --eval "db.adminCommand('ping').ok" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

log "Databases are ready."

# ─── 4. Run migrations + seed ─────────────────────────────────
# The runner applies V<n> files in numeric order and records them in
# schema_migrations. The old glob loop ran V10 before V1, so on a fresh
# volume V10's skills were silently skipped.
log "Running database migrations..."
if ! (cd apps/api && DATABASE_URL=postgresql://cognimesh:cognimesh_dev@localhost:5432/cognimesh npm run --silent db:migrate); then
  warn "  Migrations failed. If this database predates the runner, record what it already has once:"
  warn "    (cd apps/api && DATABASE_URL=postgresql://cognimesh:cognimesh_dev@localhost:5432/cognimesh npm run db:migrate -- --baseline-through=10)"
  warn "  or start clean with ./start-local.sh --reset"
fi

# Seed data, still applied through the container's psql
for seed in infra/postgres/seeds/S*.sql; do
  if [[ -f "$seed" ]]; then
    info "  Seeding $(basename "$seed")..."
    if docker compose exec -T postgres psql -U cognimesh -d cognimesh -v ON_ERROR_STOP=1 \
         -f "/seeds/$(basename "$seed")" > /tmp/cognimesh-seed.log 2>&1; then
      :
    elif grep -qi "already exists\|duplicate key" /tmp/cognimesh-seed.log; then
      info "  Already applied: $(basename "$seed")"
    else
      warn "  Seed failed: $(basename "$seed") — see /tmp/cognimesh-seed.log"
    fi
  fi
done

# Seed questions into MongoDB (if seed script exists)
if [[ -f apps/api/src/lib/seed.ts ]]; then
  info "  Seeding question bank via API seed script..."
  (cd apps/api && npx tsx src/lib/seed.ts) || warn "  Question seed script failed — see output above"
fi

log "Migrations and seeds complete."

# ─── 5. Build shared packages ─────────────────────────────────
log "Building shared packages..."
npx turbo run build --filter=@cognimesh/shared-types 2>/dev/null

# ─── 6. Start services ────────────────────────────────────────
log "Starting services..."

# Adaptive Engine (Python/FastAPI)
if docker compose ps adaptive-engine --format '{{.Status}}' 2>/dev/null | grep -q "Up"; then
  info "Adaptive engine already running via Docker"
else
  log "Starting adaptive engine via Docker..."
  docker compose up -d adaptive-engine
fi

# API server (background)
log "Starting API server on http://localhost:3001 ..."
(cd apps/api && npx tsx watch src/server.ts > /tmp/cognimesh-api.log 2>&1) &
API_PID=$!

# Web frontend (background)
log "Starting web frontend on http://localhost:3000 ..."
(cd apps/web && npx next dev --port 3000 > /tmp/cognimesh-web.log 2>&1) &
WEB_PID=$!

# ─── 7. Wait for services to start ────────────────────────────
info "Waiting for API to start..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:3001/health >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

# ─── 8. Print summary ─────────────────────────────────────────
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  CogniMesh — Local Development Stack Running${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${BLUE}Web Frontend${NC}     → http://localhost:3000"
echo -e "  ${BLUE}API Server${NC}       → http://localhost:3001"
echo -e "  ${BLUE}API Health${NC}       → http://localhost:3001/health"
echo -e "  ${BLUE}Adaptive Engine${NC}  → http://localhost:8000"
echo -e "  ${BLUE}Mailpit UI${NC}       → http://localhost:8025"
echo ""
echo -e "  ${YELLOW}Logs:${NC}"
echo -e "    API   → tail -f /tmp/cognimesh-api.log"
echo -e "    Web   → tail -f /tmp/cognimesh-web.log"
echo ""
echo -e "  ${YELLOW}Stop:${NC}  ./start-local.sh --stop"
echo -e "  ${YELLOW}Reset:${NC} ./start-local.sh --reset"
echo ""

# Keep running — Ctrl+C to stop
trap 'echo ""; log "Shutting down..."; kill $API_PID $WEB_PID 2>/dev/null; log "Done."; exit 0' INT TERM
wait
