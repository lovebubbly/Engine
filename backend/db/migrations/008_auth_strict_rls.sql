-- 008_auth_strict_rls.sql
-- Tighten RLS policies to authenticated user scope

-- users_settings
ALTER TABLE IF EXISTS users_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "MVP allow users_settings all" ON users_settings;
DROP POLICY IF EXISTS "Users can manage their own settings." ON users_settings;
DROP POLICY IF EXISTS "Users manage own settings" ON users_settings;
CREATE POLICY "Users manage own settings"
ON users_settings
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- nag_logs
ALTER TABLE IF EXISTS nag_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "MVP allow nag_logs read" ON nag_logs;
DROP POLICY IF EXISTS "MVP allow nag_logs insert" ON nag_logs;
DROP POLICY IF EXISTS "Users can see their own nag logs." ON nag_logs;
DROP POLICY IF EXISTS "Users read own nag logs" ON nag_logs;
DROP POLICY IF EXISTS "Users insert own nag logs" ON nag_logs;
CREATE POLICY "Users read own nag logs"
ON nag_logs
FOR SELECT
USING (auth.uid() = user_id);
CREATE POLICY "Users insert own nag logs"
ON nag_logs
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- ideas
ALTER TABLE IF EXISTS ideas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own ideas" ON ideas;
DROP POLICY IF EXISTS "Users manage own ideas" ON ideas;
CREATE POLICY "Users manage own ideas"
ON ideas
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- goals
ALTER TABLE IF EXISTS goals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own goals" ON goals;
DROP POLICY IF EXISTS "Users manage own goals" ON goals;
CREATE POLICY "Users manage own goals"
ON goals
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- tasks
ALTER TABLE IF EXISTS tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own tasks" ON tasks;
DROP POLICY IF EXISTS "Users manage own tasks" ON tasks;
CREATE POLICY "Users manage own tasks"
ON tasks
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- daily_plans
ALTER TABLE IF EXISTS daily_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users CRUD own plans" ON daily_plans;
DROP POLICY IF EXISTS "Users manage own daily plans" ON daily_plans;
CREATE POLICY "Users manage own daily plans"
ON daily_plans
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- chat_messages
ALTER TABLE IF EXISTS chat_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own chat messages" ON chat_messages;
CREATE POLICY "Users manage own chat messages"
ON chat_messages
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- digests
ALTER TABLE IF EXISTS digests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own digests" ON digests;
CREATE POLICY "Users manage own digests"
ON digests
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- streaks
ALTER TABLE IF EXISTS streaks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own streaks" ON streaks;
CREATE POLICY "Users manage own streaks"
ON streaks
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- daily_reports
ALTER TABLE IF EXISTS daily_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own daily reports" ON daily_reports;
CREATE POLICY "Users manage own daily reports"
ON daily_reports
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- funnel_snapshots
ALTER TABLE IF EXISTS funnel_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own funnel snapshots" ON funnel_snapshots;
CREATE POLICY "Users manage own funnel snapshots"
ON funnel_snapshots
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- pipeline_events
ALTER TABLE IF EXISTS pipeline_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own events" ON pipeline_events;
DROP POLICY IF EXISTS "Users read own pipeline events" ON pipeline_events;
DROP POLICY IF EXISTS "Users insert own pipeline events" ON pipeline_events;
CREATE POLICY "Users read own pipeline events"
ON pipeline_events
FOR SELECT
USING (payload->>'user_id' = auth.uid()::text);
CREATE POLICY "Users insert own pipeline events"
ON pipeline_events
FOR INSERT
WITH CHECK (payload->>'user_id' = auth.uid()::text);
