-- The teacher who created a student's login on the classroom page. Only that
-- teacher may reset its password or pictures: any student can join another
-- class with its join code, and that class's teacher must not be able to
-- take the account over.
ALTER TABLE students
  ADD COLUMN provisioned_by_teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL;
CREATE INDEX students_provisioned_by_teacher_id_idx ON students (provisioned_by_teacher_id);

-- Existing teacher-created logins (roster-… addresses come only from
-- provisioning). Provisioning enrolls the student in the creating teacher's
-- class in the same request, and enrollments are only ever soft-removed, so
-- the earliest enrollment names that teacher. Safe to run again: it only
-- fills rows that are still unattributed.
UPDATE students s
SET provisioned_by_teacher_id = (
  SELECT c.teacher_id
  FROM class_enrollments ce
  JOIN classrooms c ON c.id = ce.classroom_id
  WHERE ce.student_id = s.id
  ORDER BY ce.enrolled_at ASC
  LIMIT 1
)
FROM users u
WHERE u.id = s.user_id
  AND u.role = 'student'
  AND u.email LIKE 'roster-%@cognimesh.local'
  AND s.provisioned_by_teacher_id IS NULL;
