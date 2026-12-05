-- V6: Add is_premium flag to students, gating access to subjects beyond
-- the free tier's Math track. No billing integration yet — this is a
-- manually-toggled switch until subscriptions land.

ALTER TABLE students ADD COLUMN is_premium BOOLEAN NOT NULL DEFAULT false;
