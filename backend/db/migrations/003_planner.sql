-- 003_planner.sql
-- Module 2: Engine Planner 스키마

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    parent_goal_id UUID REFERENCES goals(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    target_date DATE,
    level VARCHAR(20) NOT NULL DEFAULT 'monthly'
        CHECK (level IN ('yearly', 'quarterly', 'monthly', 'weekly', 'daily')),
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'completed', 'archived')),
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    estimated_minutes INTEGER CHECK (estimated_minutes >= 1 AND estimated_minutes <= 480),
    priority VARCHAR(20) NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('high', 'medium', 'low')),
    status VARCHAR(20) NOT NULL DEFAULT 'todo'
        CHECK (status IN ('pending', 'todo', 'in_progress', 'done', 'skipped')),
    sort_order INTEGER NOT NULL DEFAULT 0,
    due_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    plan_date DATE NOT NULL,
    time_blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
    energy_level VARCHAR(20) NOT NULL DEFAULT 'normal',
    is_plan_b BOOLEAN NOT NULL DEFAULT false,
    plan_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_parent_goal_id ON goals(parent_goal_id);

CREATE INDEX IF NOT EXISTS idx_tasks_goal_sort ON tasks(goal_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON tasks(user_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_plans_user_date ON daily_plans(user_id, plan_date);

-- 기존 push 스키마 보정 (이미 002 적용된 환경 대응)
ALTER TABLE IF EXISTS users_settings
    ALTER COLUMN push_intensity SET DEFAULT 'coach';

ALTER TABLE IF EXISTS nag_logs
    ALTER COLUMN id SET DEFAULT gen_random_uuid();
