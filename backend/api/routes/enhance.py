import json
import os
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from supabase import Client, create_client

from google import genai
from google.genai import types

from core.embeddings import build_idea_embedding_text, find_similar_ideas, generate_embedding, vector_to_pgvector

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")


def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)


class EnhanceRequest(BaseModel):
    user_id: str
    idea_id: str
    force: bool = False
    similarity_threshold: float = Field(default=0.75, ge=0.0, le=1.0)
    similarity_count: int = Field(default=5, ge=1, le=20)


class IdeaEnhancement(BaseModel):
    problem: str
    solution: str
    target_user: str
    differentiation: str
    mvp_scope: list[str]
    questions: list[str]
    revenue_hint: str
    excitement_score: int = Field(ge=1, le=10)


def _maturity_from_score(score: int) -> str:
    if score <= 3:
        return "seed"
    if score <= 6:
        return "sprout"
    if score <= 8:
        return "tree"
    return "rocket"


def _fallback_enhancement(idea: dict[str, Any]) -> dict[str, Any]:
    raw = str(idea.get("raw_input") or "")
    title = str(idea.get("title") or "아이디어")
    return {
        "problem": f"{title}와 관련된 사용자는 현재 작업을 더 빠르게 처리하기 어렵습니다.",
        "solution": f"{raw}\n핵심 흐름을 단순화해 바로 실행 가능한 기능부터 제공합니다.",
        "target_user": "반복 작업을 줄이고 싶은 개인 사용자",
        "differentiation": "기존 도구 대비 입력-실행 루프를 짧게 유지하는 점이 차별점입니다.",
        "mvp_scope": ["핵심 입력", "요약/정리", "실행 트래킹"],
        "questions": ["첫 주에 반드시 측정할 지표는 무엇인가?", "가장 작은 유료 기능은 무엇인가?", "사용자가 즉시 체감하는 가치는 무엇인가?"],
        "revenue_hint": "핵심 자동화 기능을 구독형으로 묶는 방식이 적합합니다.",
        "excitement_score": 6,
    }


@router.post("/")
async def enhance_idea(req: EnhanceRequest):
    supabase = get_supabase()

    idea_res = (
        supabase.table("ideas")
        .select("*")
        .eq("id", req.idea_id)
        .eq("user_id", req.user_id)
        .limit(1)
        .execute()
    )
    if not idea_res.data:
        raise HTTPException(status_code=404, detail="Idea not found")

    idea = idea_res.data[0]
    if idea.get("is_enhanced") and not req.force:
        emb_res = (
            supabase.table("ideas")
            .select("embedding")
            .eq("id", req.idea_id)
            .limit(1)
            .execute()
        )
        stored_embedding = emb_res.data[0].get("embedding") if emb_res.data else None
        embedding = generate_embedding(build_idea_embedding_text(idea))
        if stored_embedding is None:
            supabase.table("ideas").update({"embedding": vector_to_pgvector(embedding)}).eq("id", req.idea_id).execute()
        similar = find_similar_ideas(
            supabase,
            user_id=req.user_id,
            query_embedding=embedding,
            threshold=req.similarity_threshold,
            count=req.similarity_count,
            exclude_id=req.idea_id,
        )
        return {"idea": idea, "similar_ideas": similar, "source": "cached"}

    enhancement: dict[str, Any]
    source = "fallback"

    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
        prompt = f"""You are an idea enhancement expert.
Original idea: {idea.get('raw_input')}
Current title: {idea.get('title')}
Summary: {(idea.get('enhanced_content') or {}).get('summary') if isinstance(idea.get('enhanced_content'), dict) else ''}
Tags: {idea.get('tags')}

Output strict JSON that matches the provided schema."""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=IdeaEnhancement,
            ),
        )
        enhancement = json.loads(response.text)
        source = "gemini"
    except Exception as e:
        print(f"[Engine] Idea enhancement failed, using fallback: {e}")
        enhancement = _fallback_enhancement(idea)

    excitement = int(enhancement.get("excitement_score") or 6)
    excitement = max(1, min(excitement, 10))

    existing_content = idea.get("enhanced_content") if isinstance(idea.get("enhanced_content"), dict) else {}
    merged_content = {**existing_content, **enhancement}

    embedding_text = build_idea_embedding_text(
        {
            **idea,
            "enhanced_content": merged_content,
        }
    )
    embedding = generate_embedding(embedding_text)

    update_res = (
        supabase.table("ideas")
        .update(
            {
                "enhanced_content": merged_content,
                "is_enhanced": True,
                "maturity": _maturity_from_score(excitement),
                "embedding": vector_to_pgvector(embedding),
            }
        )
        .eq("id", req.idea_id)
        .eq("user_id", req.user_id)
        .execute()
    )

    updated_idea = update_res.data[0] if update_res.data else {**idea, "enhanced_content": merged_content}

    similar = find_similar_ideas(
        supabase,
        user_id=req.user_id,
        query_embedding=embedding,
        threshold=req.similarity_threshold,
        count=req.similarity_count,
        exclude_id=req.idea_id,
    )

    return {"idea": updated_idea, "similar_ideas": similar, "source": source}
