-- Migration V3: Sessions and Gamification

-- ─────────────────────────────────────────────────────────────
-- Sessions
-- Stores the session header. Individual responses go to MongoDB
-- (rolling 90-day window) and Kafka → ClickHouse (permanent analytics).
-- ─────────────────────────────────────────────────────────────

CREATE TABLE sessions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id       UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  skill_id         TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  session_type     TEXT NOT NULL CHECK (session_type IN ('practice', 'assignment', 'diagnostic')),
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
  assignment_id    UUID REFERENCES assignments(id) ON DELETE SET NULL,
  started_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at     TIMESTAMPTZ,
  questions_answered INTEGER NOT NULL DEFAULT 0,
  correct_count    INTEGER NOT NULL DEFAULT 0,
  mesh_score_start SMALLINT NOT NULL DEFAULT 0,
  mesh_score_end   SMALLINT,
  theta_start      REAL NOT NULL DEFAULT 0.0,
  theta_end        REAL
);

CREATE INDEX sessions_student_id_idx ON sessions (student_id);
CREATE INDEX sessions_skill_id_idx ON sessions (skill_id);
CREATE INDEX sessions_started_at_idx ON sessions (started_at DESC);
-- For "active session" lookup — student can only have one active session at a time
CREATE UNIQUE INDEX sessions_active_student_idx ON sessions (student_id)
  WHERE status = 'active';

-- ─────────────────────────────────────────────────────────────
-- Badges (catalog)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE badges (
  id          TEXT PRIMARY KEY, -- 'first_mastery', 'math_week_1', etc.
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_url    TEXT NOT NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN (
    'skill_mastered', 'sessions_completed', 'streak_days',
    'subject_mastery', 'grade_complete', 'xp_milestone'
  )),
  trigger_value INTEGER, -- e.g., streak of 7, 50 skills mastered
  is_active   BOOLEAN NOT NULL DEFAULT true
);

-- ─────────────────────────────────────────────────────────────
-- Student badges (earned)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE student_badges (
  student_id     UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  badge_id       TEXT NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  trigger_session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,

  PRIMARY KEY (student_id, badge_id)
);

CREATE INDEX student_badges_student_idx ON student_badges (student_id);

-- ─────────────────────────────────────────────────────────────
-- XP Ledger (append-only — never update a row)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE xp_ledger (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount       SMALLINT NOT NULL, -- Positive for gains; negative not used (XP never deducted)
  reason       TEXT NOT NULL CHECK (reason IN (
    'correct_answer', 'session_completed', 'skill_mastered',
    'daily_streak', 'assignment_completed'
  )),
  reference_id UUID, -- Session ID, assignment ID, etc.
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX xp_ledger_student_idx ON xp_ledger (student_id);
CREATE INDEX xp_ledger_created_at_idx ON xp_ledger (created_at DESC);

-- Immutability: prevent updates and deletes on XP ledger
CREATE RULE xp_ledger_no_update AS ON UPDATE TO xp_ledger DO INSTEAD NOTHING;
CREATE RULE xp_ledger_no_delete AS ON DELETE TO xp_ledger DO INSTEAD NOTHING;
