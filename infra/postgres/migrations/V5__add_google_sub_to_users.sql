-- V5: Add google_sub to users for stable OAuth identity tracking.
-- Allows SSO lookup by Google's immutable user ID (payload.sub) instead of
-- email, which can be reassigned if a user changes their Google address.

ALTER TABLE users ADD COLUMN google_sub TEXT;

-- Partial unique index: enforces uniqueness only for non-null values so that
-- password-only accounts (google_sub IS NULL) don't conflict with each other.
CREATE UNIQUE INDEX users_google_sub_idx ON users (google_sub) WHERE google_sub IS NOT NULL;
