-- Migration V2: Curriculum, Skills, and Student Mastery

-- ─────────────────────────────────────────────────────────────
-- Skills (the curriculum DAG nodes)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE skills (
  id                    TEXT PRIMARY KEY, -- Human-readable: "math-2-addition-within-20"
  subject               TEXT NOT NULL CHECK (subject IN ('math', 'ela', 'science', 'social_studies')),
  grade_level           TEXT NOT NULL CHECK (grade_level IN ('K', '1', '2', '3', '4', '5')),
  name                  TEXT NOT NULL,
  description           TEXT NOT NULL DEFAULT '',
  ccss_standards        TEXT[] NOT NULL DEFAULT '{}',
  prerequisite_skill_ids TEXT[] NOT NULL DEFAULT '{}',
  position_in_tree      INTEGER NOT NULL DEFAULT 0,
  estimated_minutes     INTEGER NOT NULL DEFAULT 15,
  is_active             BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX skills_subject_grade_idx ON skills (subject, grade_level);
CREATE INDEX skills_grade_level_idx ON skills (grade_level);
CREATE INDEX skills_ccss_standards_idx ON skills USING GIN (ccss_standards);
CREATE INDEX skills_prereqs_idx ON skills USING GIN (prerequisite_skill_ids);

CREATE TRIGGER skills_updated_at
  BEFORE UPDATE ON skills
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Skill mastery — the most read table in the system
-- Updated after every session; read on every home screen load
-- ─────────────────────────────────────────────────────────────

CREATE TABLE skill_mastery (
  student_id        UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  skill_id          TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  mesh_score        SMALLINT NOT NULL DEFAULT 0 CHECK (mesh_score BETWEEN 0 AND 100),
  theta_estimate    REAL NOT NULL DEFAULT 0.0, -- IRT ability estimate
  total_attempts    INTEGER NOT NULL DEFAULT 0,
  total_correct     INTEGER NOT NULL DEFAULT 0,
  last_practiced_at TIMESTAMPTZ,
  mastered_at       TIMESTAMPTZ, -- SET ONCE when mesh_score first hits 100
  is_unlocked       BOOLEAN NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  PRIMARY KEY (student_id, skill_id)
);

CREATE INDEX skill_mastery_student_idx ON skill_mastery (student_id);
CREATE INDEX skill_mastery_skill_idx ON skill_mastery (skill_id);
CREATE INDEX skill_mastery_unlocked_idx ON skill_mastery (student_id, is_unlocked) WHERE is_unlocked = true;
-- For "find students who haven't practiced this skill recently"
CREATE INDEX skill_mastery_last_practiced_idx ON skill_mastery (last_practiced_at);

CREATE TRIGGER skill_mastery_updated_at
  BEFORE UPDATE ON skill_mastery
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Prevent mastered_at from being overwritten (SET ONCE semantic)
CREATE OR REPLACE FUNCTION protect_mastered_at()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.mastered_at IS NOT NULL AND NEW.mastered_at IS NULL THEN
    NEW.mastered_at = OLD.mastered_at;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER skill_mastery_protect_mastered_at
  BEFORE UPDATE ON skill_mastery
  FOR EACH ROW EXECUTE FUNCTION protect_mastered_at();

-- ─────────────────────────────────────────────────────────────
-- Classrooms
-- ─────────────────────────────────────────────────────────────

CREATE TABLE classrooms (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id  UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  school_id   UUID REFERENCES schools(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  grade_level TEXT NOT NULL CHECK (grade_level IN ('K', '1', '2', '3', '4', '5')),
  join_code   TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  settings    JSONB NOT NULL DEFAULT '{
    "leaderboardEnabled": false,
    "rewardsEnabled": true
  }'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX classrooms_join_code_idx ON classrooms (join_code) WHERE is_active = true;
CREATE INDEX classrooms_teacher_id_idx ON classrooms (teacher_id);

-- ─────────────────────────────────────────────────────────────
-- Class enrollments
-- ─────────────────────────────────────────────────────────────

CREATE TABLE class_enrollments (
  classroom_id UUID NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  student_id   UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  enrolled_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at   TIMESTAMPTZ,

  PRIMARY KEY (classroom_id, student_id)
);

CREATE INDEX class_enrollments_student_idx ON class_enrollments (student_id);

-- ─────────────────────────────────────────────────────────────
-- Assignments
-- ─────────────────────────────────────────────────────────────

CREATE TABLE assignments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id  UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  classroom_id UUID NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  skill_ids   TEXT[] NOT NULL,
  due_date    TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX assignments_classroom_idx ON assignments (classroom_id);
CREATE INDEX assignments_due_date_idx ON assignments (due_date) WHERE due_date IS NOT NULL;

CREATE TABLE assignment_progress (
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id    UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  skill_id      TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  mesh_score    SMALLINT NOT NULL DEFAULT 0,
  completed_at  TIMESTAMPTZ,

  PRIMARY KEY (assignment_id, student_id, skill_id)
);

CREATE INDEX assignment_progress_student_idx ON assignment_progress (student_id);
