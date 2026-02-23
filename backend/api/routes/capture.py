import os
import json
from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel
from supabase import create_client, Client
import google.generativeai as genai

router = APIRouter()

# --- 환경 변수 & 외부 클라이언트 세팅 ---
SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

def get_supabase() -> Client:
    # MVP 단계에서는 매 요청 시 클라이언트를 생성하거나 전역 객체를 사용할 수 있습니다.
    return create_client(SUPABASE_URL, SUPABASE_KEY)

# Gemini AI 세팅
genai.configure(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))

class CaptureRequest(BaseModel):
    user_id: str
    raw_input: str

# ---------------------------------------------------------
# [Requirement 3 & 1] 백그라운드 태스크: Gemini 3 Flash 호출
# ---------------------------------------------------------
def process_idea_in_background(idea_id: str, raw_input: str):
    """
    유저에게 응답을 보낸 후, 백그라운드에서 AI 태깅을 수행하고 DB를 업데이트합니다.
    """
    supabase = get_supabase()
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = f"""You are a tag classifier for ideas. Given the raw keywords, output:
1. A concise title (Korean, max 20 chars)
2. 3-5 relevant tags from: [tech, business, creative, health, finance, education, social, productivity, entertainment, other]
3. A one-sentence summary
Output JSON strictly: {{ "title": "...", "tags": [...], "summary": "..." }}

Raw input: {raw_input}"""

        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Markdown JSON 블록 제거 (robust 텍스트 파싱)
        if text.startswith("```json"):
            text = text[7:]
        if text.endswith("```"):
            text = text[:-3]
            
        ai_data = json.loads(text.strip())
        
        # AI 결과로 기존 Row 업데이트
        supabase.table("ideas").update({
            "title": ai_data.get("title"),
            "tags": ai_data.get("tags", []),
            "enhanced_content": {"summary": ai_data.get("summary")}
        }).eq("id", idea_id).execute()
        
    except Exception as e:
        # [Error Handling] AI 호출이나 파싱에 실패해도 괜찮습니다.
        # 이미 1단계에서 raw_input은 DB에 안전하게 저장되었으므로 데이터 유실은 없습니다.
        print(f"[Engine] Background AI processing failed for {idea_id}: {e}")
        # 필요 시 에러 모니터링 툴(Sentry 등)으로 얼럿을 보냅니다.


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
