# Engine Project Context (Agent Reference)

## 0. Snapshot
- Last analyzed: 2026-02-23 (local workspace time)
- Repo root: `engine/`
- Branch: `main`
- HEAD: `4b8710b` (`feat: Implement Module 2 Engine Planner fullstack chain (API + Progressive Disclosure UI)`)
- Working tree: dirty (tracked + untracked changes exist)

### Current uncommitted state
- Working tree is dirty; run `git status --short` before editing or rebasing.

## 1. Product intent (from code + planning doc)
This project is an end-to-end productivity pipeline:
1. Capture ideas fast.
2. Convert ideas into structured goals/tasks.
3. Execute via daily planning.
4. Monitor and push user action via nagging personas.

The adjacent spec document (`../기획서.md`) frames this as 3 modules:
- `Engine Capture`
- `Engine Planner`
- `Engine Push`

## 2. High-level architecture
- Frontend: Next.js 14 App Router + TypeScript + Tailwind + Framer Motion
- Backend: FastAPI + APScheduler
- Data: Supabase (Postgres + tables queried via supabase client)
- LLM: Google Gemini (`google-genai` package)
- Push channel: Telegram Bot API (optional token)

### Runtime flow (current implementation)
```text
Browser (Next.js UI)
  ├─ GlobalCaptureModal -> POST /api/capture (fire-and-forget)
  ├─ Idea detail page -> POST /api/enhance -> enhancement + similarity
  ├─ Idea detail page -> POST /api/capture/{id}/promote -> goal promotion
  ├─ Analytics page -> GET /api/analytics/funnel + GET /api/digest/weekly
  └─ ChatInterface -> POST /api/chat (Next route)
                         └─ proxies stream -> POST /api/goals/chat

FastAPI
  ├─ capture route: immediate DB insert + background AI tagging + embedding
  ├─ enhance route: long-form idea enrichment + similarity recommendations
  ├─ goals route: streaming response + optional background goal extraction
  ├─ tasks route: decompose goal + update status (done emits feedback event)
  ├─ daily route: generate daily plan + emit `daily_plan_ready`
  ├─ pipeline route: list/process `pipeline_events`
  └─ startup: APScheduler starts overdue checker + daily report + pipeline processing jobs
```

## 3. Repository map (important files only)

### Backend
- Entry:
  - `backend/api/main.py`
- API routes:
  - `backend/api/routes/capture.py`
  - `backend/api/routes/enhance.py`
  - `backend/api/routes/goals.py`
  - `backend/api/routes/tasks.py`
  - `backend/api/routes/daily.py`
  - `backend/api/routes/pipeline.py`
  - `backend/api/routes/chat.py` (alias to goals chat stream)
- Push engine:
  - `backend/core/monitor.py`
  - `backend/core/embeddings.py`
  - `backend/core/pipeline.py`
  - `backend/core/reports.py`
  - `backend/core/persona_engine.py`
  - `backend/core/telegram/bot.py`
- DB migrations:
  - `backend/db/migrations/001_init.sql`
  - `backend/db/migrations/002_push.sql`
  - `backend/db/migrations/003_planner.sql`
  - `backend/db/migrations/004_integrations.sql`
  - `backend/db/migrations/005_mvp_rls.sql`
  - `backend/db/migrations/006_embeddings_pipeline.sql`
- Backend test script:
  - `backend/test_e2e.py` (legacy mocking pattern)

### Frontend
- App shell/pages:
  - `frontend/src/app/layout.tsx`
  - `frontend/src/app/page.tsx`
  - `frontend/src/app/capture/page.tsx`
  - `frontend/src/app/goals/page.tsx`
  - `frontend/src/app/chat/page.tsx`
  - `frontend/src/app/today/page.tsx`
  - `frontend/src/app/analytics/page.tsx`
  - `frontend/src/app/idea/[id]/page.tsx`
  - `frontend/src/app/planner/page.tsx`
  - `frontend/src/app/settings/page.tsx`
- Next API proxy:
  - `frontend/src/app/api/chat/route.ts`
- Capture UI:
  - `frontend/src/components/capture/GlobalCaptureModal.tsx`
  - `frontend/src/components/capture/IdeaList.tsx`
  - `frontend/src/components/capture/IdeaCard.tsx`
  - `frontend/src/components/capture/EnhancedView.tsx`
  - `frontend/src/components/capture/SimilarIdeas.tsx`
  - `frontend/src/components/capture/MaturityBadge.tsx`
- Planner UI:
  - `frontend/src/components/planner/ChatInterface.tsx`
  - `frontend/src/components/planner/GoalTree.tsx`
  - `frontend/src/components/planner/DailyTimeline.tsx`
- Push UI:
  - `frontend/src/components/push/StreakBoard.tsx`
  - `frontend/src/components/push/NagFeed.tsx`

## 4. Local runbook

### Backend run
```bash
cd engine/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend run
```bash
cd engine/frontend
npm install
npm run dev
```

### Required environment variable keys (values redacted)
Backend expects these keys from process environment:
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_AI_API_KEY`
- `OPENAI_API_KEY` (optional, used for embedding; deterministic fallback exists)
- `TELEGRAM_BOT_TOKEN` (optional)
- `TELEGRAM_CHAT_ID` (optional fallback)

Notes:
- `backend/.env` exists but no dotenv loader is wired in code. Variables must be exported by shell/runtime.
- Frontend uses `NEXT_PUBLIC_API_BASE_URL` via `frontend/src/lib/api.ts`.

## 5. Backend API contract (current)

### Registered routers
- `/api/capture` from `capture.py`
- `/api/enhance` from `enhance.py`
- `/api/goals` from `goals.py`
- `/api/tasks` from `tasks.py`
- `/api/daily` from `daily.py`
- `/api/push` from `push.py`
- `/api/analytics` from `analytics.py`
- `/api/digest` from `digest.py`
- `/api/pipeline` from `pipeline.py`
- `/api/chat` from `chat.py`
- `/health`

### Endpoint details

| Method | Path | Purpose | Input | Output | Side effect |
|---|---|---|---|---|---|
| POST | `/api/capture/` | Fire-and-forget idea capture | `user_id`, `raw_input` | message + idea id | Inserts `ideas` row immediately, then background AI update |
| GET | `/api/capture/active-ideas` | Feed list | optional `user_id` | `{ ideas: [...] }` | Reads `ideas where is_promoted=false` |
| GET | `/api/capture/{idea_id}` | Idea detail | `idea_id`, `user_id` | idea row | Reads `ideas` |
| GET | `/api/capture/{idea_id}/similar` | Similar idea recommendations | `idea_id`, `user_id`, optional `threshold`,`count` | similar idea list | Uses pgvector RPC if available, else python fallback |
| POST | `/api/capture/{idea_id}/promote` | Promote idea to goal | `idea_id`, `user_id`, optional `level`,`target_date` | goal + updated idea | Inserts goal, updates idea, emits `idea_promoted` event |
| POST | `/api/enhance/` | Long-form idea enrichment | `user_id`, `idea_id`, optional `force` | enhanced idea + similar list | Updates `enhanced_content`,`is_enhanced`,`maturity`,`embedding` |
| POST | `/api/goals/chat` | Stream goal architect response | `user_id`, `messages[]` | text stream | May trigger background goal extraction insert |
| POST | `/api/tasks/decompose` | Generate tasks from goal | `goal_id` | created tasks | Inserts into `tasks` |
| GET | `/api/tasks` | List tasks | optional `goal_id`,`user_id`,`status` | tasks list | Reads `tasks` |
| PATCH | `/api/tasks/{task_id}` | Update task state/runtime | `task_id`, optional `status`,`actual_minutes`,`due_at` | updated task | Updates task, emits `task_completed` event on completion |
| POST | `/api/daily/generate` | Build daily plan | `user_id`, `energy_level`, `plan_date` | plan row | Upserts `daily_plans` |
| GET | `/api/daily` | Get daily plan | `user_id`, optional `plan_date` | plan or null | Reads `daily_plans` |
| GET | `/api/push/settings` | Read push settings | `user_id` query | settings object | Reads `users_settings` |
| PUT | `/api/push/settings` | Save push settings | `user_id`, `push_intensity`, optional `telegram_chat_id` | settings object | Upserts `users_settings` |
| GET | `/api/push/nag-logs` | Recent nag logs | `user_id`, optional `limit` | logs list | Reads `nag_logs` |
| GET | `/api/push/streak` | 30-day streak summary | `user_id` | streak stats + history | Aggregates `tasks` |
| GET | `/api/analytics/funnel` | Funnel counters | `user_id` | capture/goal/task counters | Aggregates multiple tables |
| POST | `/api/analytics/funnel/snapshot` | Snapshot funnel | `user_id` | snapshot row + counters | Upserts `funnel_snapshots` |
| GET | `/api/digest/weekly` | Weekly digest | `user_id`, optional `week_start` | digest payload | Reads/inserts `digests` |
| GET | `/api/pipeline/events` | Pipeline event feed | optional `user_id`,`processed`,`limit` | events list | Reads `pipeline_events` |
| POST | `/api/pipeline/process` | Process queued feedback events | optional `user_id`,`limit` | processing results | Marks events processed, emits plan adjustments |
| POST | `/api/chat/` | Chat alias | `user_id`, `messages[]` | text stream | Alias of `/api/goals/chat` |
| GET | `/health` | Health check | none | `{status: "ok"}` | none |

## 6. Data model status

### Tables explicitly defined in repo migrations
- `ideas` (`001_init.sql`)
- `users_settings` (`002_push.sql`)
- `nag_logs` (`002_push.sql`)
- `goals` (`003_planner.sql`)
- `tasks` (`003_planner.sql`)
- `daily_plans` (`003_planner.sql`)
- `chat_messages` (`004_integrations.sql`)
- `digests` (`004_integrations.sql`)
- `streaks` (`004_integrations.sql`)
- `daily_reports` (`004_integrations.sql`)
- `funnel_snapshots` (`004_integrations.sql`)
- `pipeline_events` (`004_integrations.sql`)
- `match_ideas` RPC function (`006_embeddings_pipeline.sql`)
- `goals.source_idea_id` column (`006_embeddings_pipeline.sql`)
- `tasks.actual_minutes` column (`006_embeddings_pipeline.sql`)
- index: `idx_ideas_active_feed`
- index: `idx_ideas_user_embedding_notnull`
- extension: `vector`
- extension: `pgcrypto`

Implication:
- Planner/Pipeline APIs now require DB to be migrated through `003_planner.sql`.

## 7. Frontend behavior map

### Real API-connected components
- `GlobalCaptureModal`: send capture request and close immediately (fire-and-forget UX)
- `IdeaList`: fetch active ideas by `user_id`, refreshes on capture event
- `IdeaDetailPage`: reads idea detail/similar ideas, triggers `/api/enhance` and idea promotion
- `ChatInterface`: streams assistant text through Next `/api/chat` route
- `GoalTree`: fetches `/api/goals/tree`
- `DailyTimeline`: fetches `/api/daily`
- `NagFeed`: fetches `/api/push/nag-logs`
- `StreakBoard`: fetches `/api/push/streak`
- `SettingsPage`: reads/writes `/api/push/settings`
- `TodayPage`: triggers `/api/daily/generate`, refreshes timeline
- `AnalyticsPage`: reads funnel + weekly digest and creates funnel snapshots

### Mock-data components (UI only right now)
- none in main dashboard flow (major widgets now API-backed)

## 8. Scheduling / push subsystem
- Scheduler starts during FastAPI lifespan startup (`start_scheduler()`):
  - `check_overdue_tasks` cron every 15 min.
  - `send_daily_report` cron daily 23:00 KST (writes `daily_reports` + pushes telegram summary).
  - `process_pipeline_job` cron every 10 min (processes unprocessed feedback events).
- Overdue checker behavior:
  - loops across `users_settings` rows (fallback only if settings table empty).
  - honors configured sleep window (`sleep_start`/`sleep_end`).
  - caps nagging to max 4 messages per task per day.
  - sends at most one nag per user per run (`break`) as MVP throttle.

## 9. Validation snapshot (current)

### Passed
- Frontend lint: `npm run lint` passes.
- Frontend build: `npm run build` passes.
- Backend syntax compile (`py_compile`) passes.
- Backend E2E script `backend/test_e2e.py` passes with `google.genai` mock.
- Runtime smoke chain passes on live server and DB:
  - `POST /api/capture/`
  - `POST /api/enhance/`
  - `GET /api/capture/{idea_id}/similar`
  - `POST /api/capture/{idea_id}/promote`
  - `POST /api/goals/chat` (stream + auto-save goal)
  - `POST /api/tasks/decompose`
  - `PATCH /api/tasks/{task_id}`
  - `POST /api/daily/generate`
  - `GET /api/pipeline/events`
  - `POST /api/pipeline/process`

### Observed limitations after smoke
1. `goals/chat` auto-save trigger is heuristic (`PLAN_FINALIZED` or keyword checks) and can over-trigger.
2. `match_ideas` RPC may be unavailable until `006_embeddings_pipeline.sql` is applied; code falls back to python cosine similarity.
3. Auth/RLS is still MVP-permissive in parts of push flow until full auth integration.

## 10. Known implementation gaps / risks (Plan vs Current)
1. Model strategy drift: plan specifies Claude + Gemini + OpenAI embeddings, code is Gemini-centric now.
2. Event bus and feedback loop are now wired, but logic is still heuristic (multiplier recommendation only).
3. Full pgvector RPC path depends on applying migration `006_embeddings_pipeline.sql`; fallback exists meanwhile.
4. Auth/RLS incompleteness: user context is mostly hardcoded UUID; MVP RLS policies are currently permissive for settings/logs.
5. Frontend portability improved with `NEXT_PUBLIC_API_BASE_URL`, but no auth-bound tenant routing yet.
6. Environment loading gap: `.env` exists but no unified runtime settings loader in app bootstrap.
7. Push production gap: escalation strategy and richer persona safety constraints are still simplified.
8. Planned Tavily research and advanced planner adaptation remain unimplemented.

## 11. Immediate priorities (recommended)
1. Replace hardcoded UUID with auth-aware session identity end-to-end.
2. Apply DB migration `006_embeddings_pipeline.sql` to enable native pgvector `match_ideas` RPC and `tasks.actual_minutes`.
3. Tighten and tune pipeline feedback logic (beyond simple estimation drift multiplier).
4. Tighten RLS policies from MVP permissive mode to authenticated user-scoped mode after auth integration.
5. Add robust retry/backoff and error budget handling for LLM + external API calls.
6. Expand push escalation logic and safety guardrails (fatigue control, mental-health fallback).

## 12. Agent workflow notes for this repo
- For animation/interaction/state-transition changes, apply the `myschoolmate-ux-animation` skill baseline.
- Playwright validation is expected for meaningful UX/state-transition edits; non-UI changes can prioritize lint/unit checks.
- Prefer minimal, end-to-end fixes over broad refactors.
- Because the repo is currently dirty, avoid accidental reverts and review `git status` before writing changes.

## 13. Useful commands
```bash
# Repo status
cd engine
git status --short

# Backend quick health check
cd engine
python3 - <<'PY'
import sys
sys.path.insert(0,'backend')
from fastapi.testclient import TestClient
from api.main import app
c=TestClient(app)
print(c.get('/health').status_code, c.get('/health').json())
PY

# Frontend checks
cd engine/frontend
npm run lint
npm run build
```

## 14. Spec alignment checklist (`기획서.md` vs implementation)

### Completed (implemented and verified)
- Capture fire-and-forget flow with async background tagging.
- Capture enhancement API (`/api/enhance`) with structured enrichment output.
- Embedding generation + similarity recommendation flow (RPC + fallback).
- Idea promotion flow (`/api/capture/{id}/promote`) and `idea_promoted` event emission.
- Goal chat streaming endpoint and chat proxy route.
- Goal extraction persistence path from chat (parent + child goals).
- Task decomposition endpoint and task persistence.
- Task update endpoint (`PATCH /api/tasks/{task_id}`) with completion feedback event.
- Daily planning endpoint with upsert by `(user_id, plan_date)`.
- Pipeline event listing/processing API (`/api/pipeline/events`, `/api/pipeline/process`).
- Push scheduler bootstrap and Telegram send path (with fallback simulation).
- Daily report generation job + persisted `daily_reports`.
- Core schema migrations for `ideas`, `goals`, `tasks`, `daily_plans`, `users_settings`, `nag_logs`.
- Extended schema migrations for `chat_messages`, `digests`, `streaks`, `daily_reports`, `funnel_snapshots`, `pipeline_events`.
- Additional migration for embeddings/pipeline compatibility (`006_embeddings_pipeline.sql`).
- Push settings API + streak/log APIs and analytics/digest backend endpoints.
- Analytics/digest/capture/goals/chat/today/idea detail pages added to frontend.
- End-to-end API smoke chain across capture -> planning -> daily schedule.

### Partially implemented (exists but not at plan target)
- Engine Push: monitor/nag/report exists, but escalation and fatigue-management policy are still lightweight.
- Goal hierarchy/timeline/push dashboard now use live APIs, but richer interactions/actions are still minimal.
- Auth integration is partially live (`/api/settings`, `/api/push`) but several legacy routes still accept client-supplied `user_id`.
- Strict RLS migration exists (`008_auth_strict_rls.sql`), but end-to-end enforcement is not complete while service-role access remains broad.
- Tavily-backed research context is now wired into planner generation flows (`goals/chat`, `tasks/decompose`, `daily/generate`) with keyless fallback.
- Deeper execution-feedback learning loops remain heuristic and not yet adaptive.

### Missing (planned but not yet implemented)
- Full Auth enforcement across all planner/capture/pipeline endpoints (server-derived user identity everywhere).
- Complete service-role minimization strategy for API access paths.
- Advanced push escalation policy (e.g., adaptive mode switching, streak-risk policy envelopes).
