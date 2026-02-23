import os
from datetime import date
from fastapi import APIRouter, HTTPException
from supabase import create_client, Client

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)

@router.get("/funnel")
async def get_funnel(user_id: str):
    supabase = get_supabase()
    try:
        ideas_res = supabase.table("ideas").select("id", count="exact").eq("user_id", user_id).execute()
        promoted_res = supabase.table("ideas").select("id", count="exact").eq("user_id", user_id).eq("is_promoted", True).execute()
        goals_res = supabase.table("goals").select("id", count="exact").eq("user_id", user_id).eq("status", "active").execute()
        tasks_res = supabase.table("tasks").select("id", count="exact").eq("user_id", user_id).execute()
        done_tasks_res = supabase.table("tasks").select("id", count="exact").eq("user_id", user_id).eq("status", "done").execute()
        avg_estimation_accuracy = None
        try:
            estimation_res = (
                supabase.table("tasks")
                .select("estimated_minutes,actual_minutes")
                .eq("user_id", user_id)
                .eq("status", "done")
                .execute()
            )

            accuracy_values: list[float] = []
            for row in estimation_res.data or []:
                estimated = row.get("estimated_minutes")
                actual = row.get("actual_minutes")
                if not estimated or not actual:
                    continue
                try:
                    est = float(estimated)
                    act = float(actual)
                except Exception:
                    continue
                if est <= 0:
                    continue
                error_ratio = abs(act - est) / est
                # 1.0 = perfect estimate, 0.0 = 100%+ off
                accuracy = max(0.0, 1.0 - error_ratio)
                accuracy_values.append(accuracy)

            if accuracy_values:
                avg_estimation_accuracy = round(sum(accuracy_values) / len(accuracy_values) * 100.0, 2)
        except Exception:
            # Backward compatible with DBs that do not yet have actual_minutes.
            avg_estimation_accuracy = None

        payload = {
            "ideas_captured": ideas_res.count or 0,
            "ideas_promoted": promoted_res.count or 0,
            "goals_active": goals_res.count or 0,
            "tasks_created": tasks_res.count or 0,
            "tasks_completed": done_tasks_res.count or 0,
            "avg_estimation_accuracy": avg_estimation_accuracy,
        }
        return payload
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/funnel/snapshot")
async def create_funnel_snapshot(user_id: str):
    supabase = get_supabase()
    try:
        funnel = await get_funnel(user_id=user_id)
        res = (
            supabase.table("funnel_snapshots")
            .upsert({
                "user_id": user_id,
                "snapshot_date": str(date.today()),
                **funnel,
            }, on_conflict="user_id,snapshot_date")
            .execute()
        )
        return {"snapshot": res.data[0] if res.data else None, "funnel": funnel}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
