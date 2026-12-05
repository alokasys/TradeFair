-- Kid-friendly login: a class login code, then tap your name, then your two
-- pictures. Additive only, so the API version already running is unaffected.

-- Separate from join_code (which enrolls existing accounts): this one lists a
-- class's names, so the teacher can turn it off or rotate it independently.
ALTER TABLE classrooms ADD COLUMN login_code TEXT;
CREATE UNIQUE INDEX classrooms_login_code_idx ON classrooms (login_code) WHERE login_code IS NOT NULL;

-- bcrypt of the ordered picture pair, e.g. "lion,frog". Set by the teacher.
ALTER TABLE students ADD COLUMN picture_password_hash TEXT;
ALTER TABLE students ADD COLUMN picture_login_failures SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE students ADD COLUMN picture_login_locked_until TIMESTAMPTZ;
