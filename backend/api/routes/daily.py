import os
import json
from datetime import date
from fastapi import APIRouter
from pydantic import BaseModel, Field
from supabase import create_client, Client
from google import genai
from google.genai import types

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)

class DailyPlanRequest(BaseModel):
    user_id: str
    energy_level: str = "normal"
    plan_date: str = str(date.today())

class TimeBlock(BaseModel):
    start: str = Field(description="HH:MM format")
    end: str = Field(description="HH:MM format")
    task_id: str = Field(description="ID of the task assigned to this block (or None if break/fixed)", default=None)
    task_title: str = Field(description="Title of the task")
    type: str = Field(description="focus, break, or fixed")

class DailyPlanGeneration(BaseModel):
    time_blocks: list[TimeBlock]
    plan_summary: str = Field(description="Summary of today's plan")
    is_plan_b: bool = Field(description="True if energy is low and schedule is reduced")

@router.post("/generate")
async def generate_daily_plan(req: DailyPlanRequest):
    """
    Daily Planner:
    미완료된 tasks를 조회하고 유저의 현재 에너지 레벨에 맞춰 타임블록을 구성.
    """
    supabase = get_supabase()
    
    # 1. 할 일(Todo) 목록 조회
    try:
        tasks_res = supabase.table("tasks").select("*").in_("status", ["todo", "in_progress"]).order("priority").limit(5).execute()
        tasks = tasks_res.data
        if not tasks:
            return {"message": "No pending tasks to schedule"}
            
        tasks_context = "\n".join([f"ID: {t['id']} | Title: {t['title']} | Minutes: {t['estimated_minutes']}" for t in tasks])
    except Exception as e:
        return {"error": str(e)}

    # 2. AI 타임블로킹
    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
        prompt = f"""You are a Daily Planner. Schedule the following tasks into a daily timeline.
Energy Level: {req.energy_level}
Available duration: 4 hours roughly.
If energy is 'low', reduce schedule by 40% and set is_plan_b to true. Include breaks.

Tasks to schedule:
{tasks_context}

Start the day at 10:00."""

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=DailyPlanGeneration,
            ),
        )
        plan_data = json.loads(response.text)
        
        # 3. DB Insert (또는 Upsert)
        db_res = supabase.table("daily_plans").upsert({
            "user_id": req.user_id,
            "plan_date": req.plan_date,
            "time_blocks": plan_data.get("time_blocks", []),
            "energy_level": req.energy_level,
            "is_plan_b": plan_data.get("is_plan_b", False),
        }, on_conflict="user_id,plan_date").execute()
        
        return {"message": "Plan generated successfully", "plan": db_res.data[0]}
        
    except Exception as e:
        return {"error": str(e)}

@router.get("/")
async def get_daily_plan(user_id: str, plan_date: str = str(date.today())):
    supabase = get_supabase()
    res = supabase.table("daily_plans").select("*").eq("user_id", user_id).eq("plan_date", plan_date).execute()
    if not res.data:
        return {"plan": None}
    return {"plan": res.data[0]}
