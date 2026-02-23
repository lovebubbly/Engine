import os
from datetime import date, datetime, timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from supabase import create_client, Client
from api.deps.auth import require_auth_user_id, resolve_user_id

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)

class PushSettingsRequest(BaseModel):
    user_id: str | None = None
    push_intensity: str = Field(default="coach")
    telegram_chat_id: str | None = Field(default=None)
    sleep_start: str = Field(default="23:00")
    sleep_end: str = Field(default="07:00")

def _parse_iso_date(value: str | None) -> date | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).date()
    except Exception:
        return None

def _streak_summary(done_dates: list[date]) -> dict[str, Any]:
    counts: dict[date, int] = {}
    for d in done_dates:
        counts[d] = counts.get(d, 0) + 1

    today = date.today()
    start = today - timedelta(days=29)
    history: list[dict[str, Any]] = []
    for i in range(30):
        target = start + timedelta(days=i)
        count = counts.get(target, 0)
        level = 0
        if count >= 3:
            level = 3
        elif count == 2:
            level = 2
        elif count == 1:
            level = 1
        history.append({
            "date": target.isoformat(),
            "count": count,
            "level": level,
        })

    # Current streak: consecutive completion days ending today.
    current_streak = 0
    cursor = today
    while counts.get(cursor, 0) > 0:
        current_streak += 1
        cursor -= timedelta(days=1)

    # Best streak over all completion dates.
    best_streak = 0
    if counts:
        sorted_days = sorted(counts.keys())
        run = 1
        best_streak = 1
        for idx in range(1, len(sorted_days)):
            if (sorted_days[idx] - sorted_days[idx - 1]).days == 1:
                run += 1
            else:
                run = 1
            if run > best_streak:
                best_streak = run

    return {
        "current_streak": current_streak,
        "best_streak": best_streak,
        "history": history,
    }

@router.get("/settings")
async def get_push_settings(
    user_id: str | None = None,
    auth_user_id: str = Depends(require_auth_user_id),
):
    target_user_id = resolve_user_id(user_id, auth_user_id)
    supabase = get_supabase()
    try:
        res = (
            supabase.table("users_settings")
            .select("*")
            .eq("user_id", target_user_id)
            .limit(1)
            .execute()
        )
        if res.data:
            return {"settings": res.data[0]}
        return {
            "settings": {
                "user_id": target_user_id,
                "push_intensity": "coach",
                "telegram_chat_id": None,
                "sleep_start": "23:00",
                "sleep_end": "07:00",
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/settings")
async def upsert_push_settings(
    req: PushSettingsRequest,
    auth_user_id: str = Depends(require_auth_user_id),
):
    target_user_id = resolve_user_id(req.user_id, auth_user_id)
    if req.push_intensity not in {"support", "coach", "hardcore"}:
        raise HTTPException(status_code=400, detail="Invalid push_intensity")

    supabase = get_supabase()
    payload = {
        "user_id": target_user_id,
        "push_intensity": req.push_intensity,
        "telegram_chat_id": req.telegram_chat_id,
        "sleep_start": req.sleep_start,
        "sleep_end": req.sleep_end,
    }
    try:
        res = (
            supabase.table("users_settings")
            .upsert(payload, on_conflict="user_id")
            .execute()
        )
        if res.data:
            return {"settings": res.data[0]}
        return {"settings": payload}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/nag-logs")
async def get_nag_logs(
    user_id: str | None = None,
    limit: int = 20,
    auth_user_id: str = Depends(require_auth_user_id),
):
    target_user_id = resolve_user_id(user_id, auth_user_id)
    supabase = get_supabase()
    bounded_limit = max(1, min(limit, 100))
    try:
        res = (
            supabase.table("nag_logs")
            .select("*")
            .eq("user_id", target_user_id)
            .order("sent_at", desc=True)
            .limit(bounded_limit)
            .execute()
        )
        return {"logs": res.data or []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/streak")
async def get_streak(
    user_id: str | None = None,
    auth_user_id: str = Depends(require_auth_user_id),
):
    target_user_id = resolve_user_id(user_id, auth_user_id)
    supabase = get_supabase()
    try:
        res = (
            supabase.table("tasks")
            .select("completed_at,status")
            .eq("user_id", target_user_id)
            .eq("status", "done")
            .execute()
        )
        done_dates = []
        for row in (res.data or []):
            completed_at = row.get("completed_at")
            parsed = _parse_iso_date(completed_at)
            if parsed:
                done_dates.append(parsed)

        return _streak_summary(done_dates)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
