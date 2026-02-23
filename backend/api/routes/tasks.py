import os
import json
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

class TaskGenerationRequest(BaseModel):
    goal_id: str

class TaskItem(BaseModel):
    title: str = Field(description="Task title")
    description: str = Field(description="Task description and details")
    estimated_minutes: int = Field(description="Estimated time to complete in minutes (30-120)")
    priority: str = Field(description="high, medium, or low")

class TaskListExtraction(BaseModel):
    tasks: list[TaskItem]

@router.post("/decompose")
async def decompose_goal(req: TaskGenerationRequest):
    """
    Task Decomposer:
    부여된 목표(goal_id)를 기반으로 30분~2시간 단위 태스크로 분해하여 DB에 삽입.
    """
    supabase = get_supabase()
    
    # 1. 목표 정보 가져오기
    goal_res = supabase.table("goals").select("*").eq("id", req.goal_id).execute()
    if not goal_res.data:
        return {"error": "Goal not found"}
    goal = goal_res.data[0]
    
    # 2. AI 분해 작업
    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
        prompt = f"""You are a Task Decomposer. Break down the following goal into 3-5 manageable tasks. Each task should take between 30 and 120 minutes.
Goal Title: {goal['title']}
Goal Description: {goal['description']}"""

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=TaskListExtraction,
            ),
        )
        task_data = json.loads(response.text)
        
        # 3. DB Insert
        inserted_tasks = []
        for i, t in enumerate(task_data.get("tasks", [])):
            res = supabase.table("tasks").insert({
                "goal_id": req.goal_id,
                "title": t.get("title"),
                "description": t.get("description"),
                "estimated_minutes": t.get("estimated_minutes"),
                "priority": t.get("priority", "medium"),
                "sort_order": i
            }).execute()
            inserted_tasks.append(res.data[0])
            
        return {"message": "Decomposed successfully", "tasks": inserted_tasks}
    
    except Exception as e:
        return {"error": str(e)}

@router.get("/")
async def get_tasks(goal_id: str = None):
    supabase = get_supabase()
    query = supabase.table("tasks").select("*")
    if goal_id:
        query = query.eq("goal_id", goal_id)
    res = query.order("sort_order").execute()
    return {"tasks": res.data}
