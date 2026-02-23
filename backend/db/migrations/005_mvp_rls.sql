-- 005_mvp_rls.sql
-- MVP 단계: Auth 미연동 상태에서 백엔드 API 동작을 위한 완화 정책

ALTER TABLE IF EXISTS users_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS nag_logs ENABLE ROW LEVEL SECURITY;

-- users_settings: 프론트 Settings 저장 경로를 임시 허용
DROP POLICY IF EXISTS "MVP allow users_settings all" ON users_settings;
CREATE POLICY "MVP allow users_settings all"
ON users_settings
FOR ALL
USING (true)
WITH CHECK (true);

-- nag_logs: 대시보드 조회 + monitor insert 허용
DROP POLICY IF EXISTS "MVP allow nag_logs read" ON nag_logs;
CREATE POLICY "MVP allow nag_logs read"
ON nag_logs
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "MVP allow nag_logs insert" ON nag_logs;
CREATE POLICY "MVP allow nag_logs insert"
ON nag_logs
FOR INSERT
WITH CHECK (true);
