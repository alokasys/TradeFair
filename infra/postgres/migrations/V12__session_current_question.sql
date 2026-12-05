-- The question a session is waiting on an answer to. Answering claims it, so
-- each question served is graded once, and only questions the session served
-- can be graded at all. Additive and nullable, so the API version already
-- running is unaffected.
ALTER TABLE sessions ADD COLUMN current_question_id TEXT;
