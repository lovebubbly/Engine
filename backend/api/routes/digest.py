import os
from datetime import date, datetime, timedelta
from fastapi import APIRouter, HTTPException
from supabase import create_client, Client

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)

def monday_of_week(target: date) -> date:
    return target - timedelta(days=target.weekday())

@router.get("/weekly")
async def get_weekly_digest(user_id: str, week_start: str | None = None):
    supabase = get_supabase()
    try:
        anchor = date.fromisoformat(week_start) if week_start else monday_of_week(date.today())
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid week_start format (YYYY-MM-DD)")

    try:
        digest_res = (
            supabase.table("digests")
            .select("*")
            .eq("user_id", user_id)
            .eq("week_start", str(anchor))
            .limit(1)
            .execute()
        )
        if digest_res.data:
            return {"digest": digest_res.data[0], "source": "stored"}

        week_end = anchor + timedelta(days=7)
        ideas = (
            supabase.table("ideas")
            .select("id", count="exact")
            .eq("user_id", user_id)
            .gte("created_at", str(anchor))
            .lt("created_at", str(week_end))
            .execute()
        )
        goals = (
            supabase.table("goals")
            .select("id", count="exact")
            .eq("user_id", user_id)
            .gte("created_at", str(anchor))
            .lt("created_at", str(week_end))
            .execute()
        )
        tasks_done = (
            supabase.table("tasks")
            .select("id", count="exact")
            .eq("user_id", user_id)
            .eq("status", "done")
            .gte("updated_at", str(anchor))
            .lt("updated_at", str(week_end))
            .execute()
        )

        summary = {
            "week_start": str(anchor),
            "week_end": str(week_end - timedelta(days=1)),
            "ideas_captured": ideas.count or 0,
            "goals_created": goals.count or 0,
            "tasks_completed": tasks_done.count or 0,
        }

        insert_res = supabase.table("digests").insert({
            "user_id": user_id,
            "week_start": str(anchor),
            "summary": summary,
        }).execute()
        return {"digest": insert_res.data[0] if insert_res.data else {"summary": summary}, "source": "generated"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
