FROM node:26-alpine AS base
WORKDIR /app

# ─── Install dependencies ──────────────────────────────────
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/config/package.json packages/config/
RUN npm ci --omit=dev --workspace=@cognimesh/api --workspace=@cognimesh/shared-types

# ─── Build ─────────────────────────────────────────────────
FROM base AS builder
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/config/package.json packages/config/
RUN npm ci

COPY packages/config/ packages/config/
COPY packages/shared-types/ packages/shared-types/
COPY apps/api/ apps/api/

RUN npm run build --workspace=@cognimesh/shared-types
RUN npm run build --workspace=@cognimesh/api

# ─── Production image ─────────────────────────────────────
FROM node:26-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 appgroup && \
    adduser --system --uid 1001 appuser

# Copy built artifacts + production deps (npm workspaces hoist all deps
# into the root node_modules, so there's no per-package one to copy)
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/package.json ./
# For the db-migrate Cloud Run job (same image, command
# `node apps/api/dist/lib/migrate.js`); migrate.ts resolves this path.
COPY infra/postgres/migrations ./infra/postgres/migrations

USER appuser
EXPOSE 3001

CMD ["node", "apps/api/dist/server.js"]
