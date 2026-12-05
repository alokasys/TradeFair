-- V4__performance_and_integrity_fixes.sql
-- Fixes: leaderboard index, theta bounds, XP idempotency

-- ─── Leaderboard performance ──────────────────────────────────
-- Without this, ORDER BY xp_total DESC does a full table scan
CREATE INDEX IF NOT EXISTS students_xp_total_idx ON students (xp_total DESC);

-- ─── Theta bounds ──────────────────────────────────────────────
-- Prevent adaptive engine bugs from writing out-of-range theta values
-- that would corrupt MeshScore calculations
ALTER TABLE skill_mastery
  DROP CONSTRAINT IF EXISTS skill_mastery_theta_range;
ALTER TABLE skill_mastery
  ADD CONSTRAINT skill_mastery_theta_range
  CHECK (theta_estimate BETWEEN -4.0 AND 4.0);

-- ─── XP idempotency ───────────────────────────────────────────
-- Prevent double-granting XP on concurrent/duplicate submissions.
-- Each (student, reason, reference) tuple should be unique.
CREATE UNIQUE INDEX IF NOT EXISTS xp_ledger_idempotency_idx
  ON xp_ledger (student_id, reason, reference_id);
