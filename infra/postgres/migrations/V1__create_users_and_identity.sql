-- Migration V1: Users, Identity, and Auth
-- Flyway naming convention: V{version}__{description}.sql

-- ─────────────────────────────────────────────────────────────
-- Users (base identity table for all roles)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL,
  password_hash TEXT, -- NULL for SSO-only accounts
  role          TEXT NOT NULL CHECK (role IN ('student', 'parent', 'teacher', 'admin')),
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at    TIMESTAMPTZ -- Soft delete; kept for FERPA audit trail
);

-- Email uniqueness only among active (non-deleted) accounts
CREATE UNIQUE INDEX users_email_active_idx ON users (email) WHERE deleted_at IS NULL;
CREATE INDEX users_role_idx ON users (role);

-- ─────────────────────────────────────────────────────────────
-- Refresh tokens
-- ─────────────────────────────────────────────────────────────

CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL, -- Store hash, never plaintext
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_agent  TEXT, -- For session management visibility
  ip_address  INET
);

CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens (user_id);
CREATE INDEX refresh_tokens_expires_at_idx ON refresh_tokens (expires_at);

-- ─────────────────────────────────────────────────────────────
-- Schools and Districts
-- ─────────────────────────────────────────────────────────────

CREATE TABLE districts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE schools (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id  UUID REFERENCES districts(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  license_type TEXT NOT NULL DEFAULT 'free' CHECK (license_type IN ('free', 'school', 'district')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- Parents
-- ─────────────────────────────────────────────────────────────

CREATE TABLE parents (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  coppa_consent_date    TIMESTAMPTZ NOT NULL,
  coppa_consent_ip      INET NOT NULL,
  notification_prefs    JSONB NOT NULL DEFAULT '{
    "weeklyDigestEnabled": true,
    "streakReminderEnabled": true,
    "badgeEarnedEnabled": true
  }'::jsonb,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- Students
-- ─────────────────────────────────────────────────────────────

CREATE TABLE students (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL, -- NULL = school-provisioned (no login yet)
  display_name TEXT NOT NULL,
  grade_level  TEXT NOT NULL CHECK (grade_level IN ('K', '1', '2', '3', '4', '5')),
  parent_id    UUID REFERENCES parents(id) ON DELETE SET NULL,
  school_id    UUID REFERENCES schools(id) ON DELETE SET NULL,
  avatar_id    TEXT NOT NULL DEFAULT 'default_cat',
  xp_total     INTEGER NOT NULL DEFAULT 0 CHECK (xp_total >= 0),
  meshpet      JSONB NOT NULL DEFAULT '{
    "name": "Sparky",
    "level": 1,
    "mood": "happy",
    "accessoryIds": []
  }'::jsonb,
  streak_days       INTEGER NOT NULL DEFAULT 0,
  last_active_at    TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX students_parent_id_idx ON students (parent_id);
CREATE INDEX students_school_id_idx ON students (school_id);
CREATE INDEX students_grade_level_idx ON students (grade_level);

-- ─────────────────────────────────────────────────────────────
-- Teachers
-- ─────────────────────────────────────────────────────────────

CREATE TABLE teachers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  school_id    UUID REFERENCES schools(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX teachers_school_id_idx ON teachers (school_id);

-- ─────────────────────────────────────────────────────────────
-- COPPA consent audit log (immutable — append only)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE coppa_consent_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id   UUID NOT NULL REFERENCES parents(id),
  student_id  UUID REFERENCES students(id),
  event_type  TEXT NOT NULL CHECK (event_type IN ('consent_given', 'consent_revoked', 'data_deleted')),
  ip_address  INET,
  user_agent  TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent updates to this table (audit immutability)
CREATE RULE coppa_consent_log_no_update AS ON UPDATE TO coppa_consent_log DO INSTEAD NOTHING;
CREATE RULE coppa_consent_log_no_delete AS ON DELETE TO coppa_consent_log DO INSTEAD NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Auto-update updated_at timestamps
-- ─────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER students_updated_at
  BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
