import os

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from supabase import Client, create_client

from core.pipeline import list_pipeline_events, process_unprocessed_events

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")


def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)


class ProcessRequest(BaseModel):
    user_id: str | None = None
    limit: int = Field(default=50, ge=1, le=200)


@router.get("/events")
async def get_pipeline_events(user_id: str | None = None, processed: bool | None = None, limit: int = 50):
    supabase = get_supabase()
    try:
        rows = list_pipeline_events(supabase, user_id=user_id, processed=processed, limit=limit)
        return {"events": rows, "count": len(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/process")
async def process_pipeline_events(req: ProcessRequest):
    supabase = get_supabase()
    try:
        results = process_unprocessed_events(supabase, user_id=req.user_id, limit=req.limit)
        return {"processed": results, "count": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
