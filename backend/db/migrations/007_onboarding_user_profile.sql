-- 007_onboarding_user_profile.sql
-- Add user onboarding memory profile storage

ALTER TABLE IF EXISTS users_settings
    ADD COLUMN IF NOT EXISTS user_profile JSONB DEFAULT '{}'::jsonb;
