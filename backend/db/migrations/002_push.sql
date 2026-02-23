-- 002_push.sql
-- Module 3: Engine Push 스키마

-- 1. users_settings: 유저별 푸시(잔소리) 설정
CREATE TABLE IF NOT EXISTS users_settings (
    user_id UUID PRIMARY KEY, -- auth.users 등괴 연동되는 고유 ID
    push_intensity VARCHAR(20) DEFAULT 'coach' CHECK (push_intensity IN ('support', 'coach', 'hardcore')),
    telegram_chat_id VARCHAR(50) UNIQUE, -- 텔레그램 연동 챗 ID
    user_profile JSONB DEFAULT '{}'::jsonb, -- 온보딩 AI 메모리 프로필
    sleep_start TIME DEFAULT '23:00', -- 푸시 금지 시작 시간
    sleep_end TIME DEFAULT '07:00', -- 푸시 금지 종료 시간
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. nag_logs: 잔소리(푸시) 발송 이력
CREATE TABLE IF NOT EXISTS nag_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL, -- 대상 유저
    task_id UUID, -- 원인이 된 태스크 (tasks 테이블 FK, 여기선 생략/느슨한 결합)
    message TEXT NOT NULL, -- 발송된 잔소리 텍스트
    intensity VARCHAR(20) NOT NULL, -- 발송 당시의 강도
    is_read BOOLEAN DEFAULT false, -- 프론트엔드 Feed 확인 여부
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- RLS (Row Level Security) 설정 (예시)
ALTER TABLE users_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own settings." ON users_settings FOR ALL USING (auth.uid() = user_id);

ALTER TABLE nag_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can see their own nag logs." ON nag_logs FOR SELECT USING (auth.uid() = user_id);
