import os
import json
from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel, Field
from supabase import create_client, Client
from google import genai
from google.genai import types

router = APIRouter()

# --- 환경 변수 & 외부 클라이언트 세팅 ---
SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)

class CaptureRequest(BaseModel):
    user_id: str
    raw_input: str

class IdeaExtraction(BaseModel):
    title: str = Field(description="A concise title (Korean, max 20 chars)")
    tags: list[str] = Field(description="3-5 relevant tags from: [tech, business, creative, health, finance, education, social, productivity, entertainment, other]")
    summary: str = Field(description="A one-sentence summary")

def process_idea_in_background(idea_id: str, raw_input: str):
    """
    유저에게 응답을 보낸 후, 백그라운드에서 AI 태깅을 수행하고 DB를 업데이트합니다.
    """
    supabase = get_supabase()
    try:
        # Initialize the new google-genai client
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
        
        prompt = f"You are a tag classifier for ideas. Analyze the raw input and extract the information.\n\nRaw input: {raw_input}"
        
        # Enforce JSON Structured Output using response_schema
        response = client.models.generate_content(
            model='gemini-2.5-flash', # Or gemini-3-flash if available, using 2.5/3 as appropriate
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=IdeaExtraction,
            ),
        )
        
        ai_data = json.loads(response.text)
        
        # AI 결과로 기존 Row 업데이트
        supabase.table("ideas").update({
            "title": ai_data.get("title"),
            "tags": ai_data.get("tags", []),
            "enhanced_content": {"summary": ai_data.get("summary")}
        }).eq("id", idea_id).execute()
        
    except Exception as e:
        print(f"[Engine] Background AI processing failed for {idea_id}: {e}")


# ---------------------------------------------------------
# [Requirement 1] Fire-and-Forget API Endpoint
# ---------------------------------------------------------
@router.post("/")
async def capture_idea_endpoint(req: CaptureRequest, background_tasks: BackgroundTasks):
    supabase = get_supabase()
    
    # 1. 안전 제일: 사용자의 날것(raw) 아이디어를 최우선으로 DB에 무조건 기록
    try:
        data = supabase.table("ideas").insert({
            "user_id": req.user_id,
            "raw_input": req.raw_input,
            "is_promoted": False  # [Requirement 2] 인지적 격리를 위해 false 대기
        }).execute()
        
        idea_id = data.data[0]["id"]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database insert failed: {str(e)}")

    # 2. 파이어 앤 포겟: 무거운 AI 처리는 Background Task 큐에 위임
    background_tasks.add_task(process_idea_in_background, idea_id, req.raw_input)
    
    # 3. 프론트엔드로 즉각(0.1초 이내) 응답 반환
    return {"message": "Captured immediately", "id": idea_id}

@router.get("/active-ideas")
async def get_active_ideas():
    supabase = get_supabase()
    try:
        response = supabase.table("ideas").select("*").eq("is_promoted", False).order("created_at", desc=True).limit(50).execute()
        return {"ideas": response.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
