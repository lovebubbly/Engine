import json
import os

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from supabase import Client, create_client

from google import genai
from google.genai import types
from api.deps.auth import require_auth_user_id

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")


def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)


class UserProfile(BaseModel):
    job_title: str = Field(description="Main job or role")
    core_goals: list[str] = Field(description="Core goals the user currently pursues")
    procrastination_triggers: list[str] = Field(description="Typical reasons user fails to start tasks")
    preferred_tone: str = Field(description="Tone of feedback the user responds best to")


class OnboardingRequest(BaseModel):
    pasted_text: str = Field(min_length=10, max_length=30000)


def _validate_with_gemini(pasted_text: str) -> UserProfile:
    client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))

    prompt = f"""
You are validating onboarding profile text extracted by another LLM.
Convert the source text into a strict JSON object for this schema:
- job_title: string
- core_goals: string[]
- procrastination_triggers: string[]
- preferred_tone: string

Rules:
1. Preserve meaning from the source text.
2. If content is verbose, summarize into concise bullet-like strings.
3. Do not invent personal details not implied by source.
4. Output valid JSON only.

Source text:
{pasted_text}
""".strip()

    # Prefer Gemini 3 Flash; fallback to 2.5 Flash for compatibility.
    model_candidates = ["gemini-3-flash", "gemini-2.5-flash"]
    last_error: Exception | None = None

    for model_name in model_candidates:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=UserProfile,
                ),
            )
            parsed = json.loads(response.text)
            return UserProfile(**parsed)
        except Exception as e:
            last_error = e

    raise HTTPException(
        status_code=422,
        detail=f"Failed to validate onboarding profile: {last_error}",
    )


@router.post("/onboarding")
async def save_onboarding_profile(
    req: OnboardingRequest,
    auth_user_id: str = Depends(require_auth_user_id),
):
    pasted = req.pasted_text.strip()
    if not pasted:
        raise HTTPException(status_code=400, detail="pasted_text is required")

    profile = _validate_with_gemini(pasted)

    supabase = get_supabase()
    payload = {
        "user_id": auth_user_id,
        "user_profile": profile.model_dump(),
    }

    try:
        res = (
            supabase.table("users_settings")
            .upsert(payload, on_conflict="user_id")
            .execute()
        )
        return {
            "message": "Onboarding profile saved",
            "profile": profile.model_dump(),
            "settings": res.data[0] if res.data else payload,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
