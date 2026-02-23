import json
import os
from typing import Any

from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel, Field
from supabase import Client, create_client

from google import genai
from google.genai import types

from core.embeddings import build_idea_embedding_text, find_similar_ideas, generate_embedding, parse_embedding, vector_to_pgvector
from core.pipeline import emit_pipeline_event

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")


def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)


class CaptureRequest(BaseModel):
    user_id: str
    raw_input: str


class PromoteRequest(BaseModel):
    user_id: str
    level: str = "monthly"
    target_date: str | None = None


class IdeaExtraction(BaseModel):
    title: str = Field(description="A concise title (Korean, max 20 chars)")
    tags: list[str] = Field(
        description="3-5 relevant tags from: [tech, business, creative, health, finance, education, social, productivity, entertainment, other]"
    )
    summary: str = Field(description="A one-sentence summary")


def _safe_idea_enhanced_content(payload: dict[str, Any]) -> dict[str, Any]:
    enhanced = payload.get("enhanced_content")
    if isinstance(enhanced, dict):
        return enhanced
    return {}


def process_idea_in_background(idea_id: str, user_id: str, raw_input: str):
    """
    Runs after immediate capture response: AI tagging + embedding generation.
    """
    supabase = get_supabase()

    title = None
    tags: list[str] = []
    summary = ""

    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))

        prompt = (
            "You are a tag classifier for ideas. Analyze the raw input and extract the information.\n\n"
            f"Raw input: {raw_input}"
        )

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=IdeaExtraction,
            ),
        )

        ai_data = json.loads(response.text)
        title = ai_data.get("title")
        tags = ai_data.get("tags", [])
        summary = ai_data.get("summary", "")
    except Exception as e:
        print(f"[Engine] Background AI tagging failed for {idea_id}: {e}")

    try:
        update_payload: dict[str, Any] = {}
        if title:
            update_payload["title"] = title
        if tags:
            update_payload["tags"] = tags
        if summary:
            update_payload["enhanced_content"] = {"summary": summary}

        if update_payload:
            supabase.table("ideas").update(update_payload).eq("id", idea_id).eq("user_id", user_id).execute()

        refreshed = (
            supabase.table("ideas")
            .select("*")
            .eq("id", idea_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        if not refreshed.data:
            return

        idea = refreshed.data[0]
        embedding_text = build_idea_embedding_text(idea)
        embedding = generate_embedding(embedding_text)
        supabase.table("ideas").update({"embedding": vector_to_pgvector(embedding)}).eq("id", idea_id).eq("user_id", user_id).execute()
    except Exception as e:
        print(f"[Engine] Background embedding update failed for {idea_id}: {e}")


@router.post("/")
async def capture_idea_endpoint(req: CaptureRequest, background_tasks: BackgroundTasks):
    supabase = get_supabase()

    try:
        data = (
            supabase.table("ideas")
            .insert(
                {
                    "user_id": req.user_id,
                    "raw_input": req.raw_input,
                    "is_promoted": False,
                }
            )
            .execute()
        )
        idea_id = data.data[0]["id"]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database insert failed: {str(e)}")

    background_tasks.add_task(process_idea_in_background, idea_id, req.user_id, req.raw_input)

    return {"message": "Captured immediately", "id": idea_id}


@router.get("/active-ideas")
async def get_active_ideas(user_id: str | None = None):
    supabase = get_supabase()
    try:
        query = supabase.table("ideas").select("*").eq("is_promoted", False)
        if user_id:
            query = query.eq("user_id", user_id)

        response = query.order("created_at", desc=True).limit(50).execute()
        return {"ideas": response.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{idea_id}")
async def get_idea_detail(idea_id: str, user_id: str):
    supabase = get_supabase()
    try:
        res = (
            supabase.table("ideas")
            .select("*")
            .eq("id", idea_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        if not res.data:
            raise HTTPException(status_code=404, detail="Idea not found")
        return {"idea": res.data[0]}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{idea_id}/similar")
async def get_similar_ideas(
    idea_id: str,
    user_id: str,
    threshold: float = 0.75,
    count: int = 5,
):
    supabase = get_supabase()
    try:
        idea_res = (
            supabase.table("ideas")
            .select("id,user_id,title,raw_input,tags,enhanced_content,embedding")
            .eq("id", idea_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        if not idea_res.data:
            raise HTTPException(status_code=404, detail="Idea not found")

        idea = idea_res.data[0]
        embedding = parse_embedding(idea.get("embedding"))

        if not embedding:
            embedding = generate_embedding(build_idea_embedding_text(idea))
            supabase.table("ideas").update({"embedding": vector_to_pgvector(embedding)}).eq("id", idea_id).eq("user_id", user_id).execute()

        similar = find_similar_ideas(
            supabase,
            user_id=user_id,
            query_embedding=embedding,
            threshold=max(0.0, min(1.0, threshold)),
            count=max(1, min(count, 20)),
            exclude_id=idea_id,
        )
        return {"similar_ideas": similar}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{idea_id}/promote")
async def promote_idea_to_goal(idea_id: str, req: PromoteRequest):
    supabase = get_supabase()

    try:
        idea_res = (
            supabase.table("ideas")
            .select("*")
            .eq("id", idea_id)
            .eq("user_id", req.user_id)
            .limit(1)
            .execute()
        )
        if not idea_res.data:
            raise HTTPException(status_code=404, detail="Idea not found")
        idea = idea_res.data[0]

        already_promoted_goal_id = idea.get("promoted_to_goal_id")
        if already_promoted_goal_id:
            goal_res = supabase.table("goals").select("*").eq("id", already_promoted_goal_id).limit(1).execute()
            if goal_res.data:
                return {"goal": goal_res.data[0], "idea": idea, "source": "existing"}

        title = str(idea.get("title") or idea.get("raw_input") or "새 목표")
        description = ""
        enhanced = _safe_idea_enhanced_content(idea)
        if enhanced.get("problem") and enhanced.get("solution"):
            description = f"문제: {enhanced.get('problem')}\n\n해결: {enhanced.get('solution')}"
        elif enhanced.get("summary"):
            description = str(enhanced.get("summary"))
        else:
            description = str(idea.get("raw_input") or "")

        goal_payload = {
            "user_id": req.user_id,
            "title": title[:120],
            "description": description,
            "level": req.level,
            "target_date": req.target_date,
            "source_idea_id": idea_id,
        }

        goal_res = None
        try:
            goal_res = supabase.table("goals").insert(goal_payload).execute()
        except Exception:
            fallback_payload = {k: v for k, v in goal_payload.items() if k != "source_idea_id"}
            goal_res = supabase.table("goals").insert(fallback_payload).execute()

        if not goal_res.data:
            raise HTTPException(status_code=500, detail="Failed to create goal")

        created_goal = goal_res.data[0]

        updated_idea_res = (
            supabase.table("ideas")
            .update(
                {
                    "is_promoted": True,
                    "promoted_to_goal_id": created_goal["id"],
                    "maturity": "rocket",
                }
            )
            .eq("id", idea_id)
            .eq("user_id", req.user_id)
            .execute()
        )

        emit_pipeline_event(
            supabase,
            event_type="idea_promoted",
            source_module="capture",
            target_module="planner",
            payload={
                "user_id": req.user_id,
                "idea_id": idea_id,
                "goal_id": created_goal["id"],
            },
        )

        return {
            "goal": created_goal,
            "idea": updated_idea_res.data[0] if updated_idea_res.data else idea,
            "source": "created",
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
