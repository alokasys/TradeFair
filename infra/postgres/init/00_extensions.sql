-- Run once on first container start via docker-entrypoint-initdb.d
-- Extensions required by CogniMesh

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";    -- uuid_generate_v4()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";     -- gen_random_uuid(), crypt()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- Trigram indexes for fuzzy search
