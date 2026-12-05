-- Family sign-up (POST /auth/register/child): a parent or guardian creates
-- their child's student account and gives COPPA consent, and the sign-in
-- belongs to the child's student user. The parent is recorded as the
-- consenting adult without a login of their own, so user_id becomes
-- optional; a parent dashboard can attach a login later. Only relaxes a
-- constraint and adds a column, so the API already running is unaffected.
ALTER TABLE parents ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE parents ADD COLUMN display_name TEXT;
