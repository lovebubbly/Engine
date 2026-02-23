-- pgcrypto 확장 활성화 (gen_random_uuid)
create extension if not exists pgcrypto;

-- pgvector 확장 활성화 (유사도 검색 대비)
create extension if not exists vector;

create table ideas (
    id uuid default gen_random_uuid() primary key,
    user_id uuid, -- 추후 auth.users(id)와 연결
    raw_input text not null,
    title text,
    enhanced_content jsonb,
    tags text[] default '{}',
    maturity text default 'seed' check (maturity in ('seed', 'sprout', 'tree', 'rocket')),
    embedding vector(1536), -- 미래의 지식 연결용 임베딩 공간
    is_enhanced boolean default false,
    
    -- 🆕 인지적 격리를 위한 핵심 플래그 (기본값 false)
    is_promoted boolean default false, 
    promoted_to_goal_id uuid,
    
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

-- 성능 최적화: 유저 피드에서 승격되지 않은(순수 캡처 상태) 아이디어만 가져오기 위한 부분 인덱스
create index idx_ideas_active_feed on ideas(user_id) where is_promoted = false;
