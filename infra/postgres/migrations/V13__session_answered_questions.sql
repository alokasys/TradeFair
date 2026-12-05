-- Questions this session has graded, recorded the moment an answer claims
-- one. Serving refuses them, so a question can't be served (and graded) a
-- second time even when a reload races an answer that is still being saved.
-- Additive, so the API version already running is unaffected.
ALTER TABLE sessions ADD COLUMN answered_question_ids TEXT[] NOT NULL DEFAULT '{}';
