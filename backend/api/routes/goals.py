import os
import json
from typing import Any
from fastapi import APIRouter, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from supabase import create_client, Client
from google import genai
from google.genai import types
from core.research import build_research_context

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    user_id: str
    messages: list[Message]

class GoalChild(BaseModel):
    title: str = Field(description="Sub-goal title")
    description: str = Field(description="Sub-goal description")
    target_date: str = Field(description="Sub-goal target completion date (YYYY-MM-DD)")

class GoalTree(BaseModel):
    title: str = Field(description="The main goal title")
    description: str = Field(description="Goal description")
    target_date: str = Field(description="Target completion date (YYYY-MM-DD)")
    children: list[GoalChild] = Field(default_factory=list, description="Sub-goals")


def _latest_user_message(messages: list[Message]) -> str:
    for message in reversed(messages):
        if message.role == "user" and message.content.strip():
            return message.content.strip()
    return ""

def _build_goal_tree(goals: list[dict[str, Any]]) -> list[dict[str, Any]]:
    nodes: dict[str, dict[str, Any]] = {}
    roots: list[dict[str, Any]] = []

    for goal in goals:
        node = dict(goal)
        node["children"] = []
        node["progress"] = int(node.get("progress", 0) or 0)
        nodes[str(node["id"])] = node

    for node in nodes.values():
        parent_id = node.get("parent_goal_id")
        parent_key = str(parent_id) if parent_id else None
        if parent_key and parent_key in nodes:
            nodes[parent_key]["children"].append(node)
        else:
            roots.append(node)

    return roots

def extract_and_save_goal_tree(user_id: str, chat_history: str):
    """
    백그라운드에서 실행되는 Function Calling (Structured Outputs) 용어.
    대화 맥락이 충분하다고 판단될 때 호출되어 JSON 골 트리를 생성하고 저장함.
    """
    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
        prompt = f"Extract a structured goal tree from the following chat history. If the chat indicates a finalized goal plan, format it strictly. If not fully finalized, do your best to guess the structure from user intentions.\n\nChat History:\n{chat_history}"
        
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=GoalTree,
            ),
        )
        goal_data = json.loads(response.text)
        
        supabase = get_supabase()
        
        # 1. 아빠 목표 (Parent Goal) 인서트
        parent_res = supabase.table("goals").insert({
            "user_id": user_id,
            "title": goal_data.get("title"),
            "description": goal_data.get("description"),
            "target_date": goal_data.get("target_date"),
            "level": "yearly" # default for demo
        }).execute()
        
        parent_id = parent_res.data[0]["id"]
        
        # 2. 자식 목표 (Sub goals) 인서트
        for child in goal_data.get("children", []):
            supabase.table("goals").insert({
                "user_id": user_id,
                "parent_goal_id": parent_id,
                "title": child.get("title"),
                "description": child.get("description"),
                "target_date": child.get("target_date"),
                "level": "monthly"
            }).execute()
            
    except Exception as e:
        print("[Engine] Goal extraction failed:", e)

@router.get("/")
async def get_goals(user_id: str):
    supabase = get_supabase()
    try:
        res = (
            supabase.table("goals")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at")
            .execute()
        )
        return {"goals": res.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/tree")
async def get_goal_tree(user_id: str):
    supabase = get_supabase()
    try:
        res = (
            supabase.table("goals")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at")
            .execute()
        )
        goals = res.data or []
        return {"goals": _build_goal_tree(goals)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat")
async def chat_with_goal_architect(req: ChatRequest, background_tasks: BackgroundTasks):
    """
    스트리밍 채팅 API. 대화 내용 기반으로 Gemini 3 Flash 응답 스트리밍.
    특정 키워드(예: '좋아, 이대로 진행하자' 또는 '완벽해')가 감지되면 백그라운드 태스크로 목표 트리 추출을 지시.
    """
    client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
    
    # 컨텍스트 구성
    history_text = "\n".join([f"{m.role}: {m.content}" for m in req.messages])
    latest_user_message = _latest_user_message(req.messages)
    research_context = build_research_context(latest_user_message, max_results=4)
    system_prompt = (
        "You are a Goal Architect. Help the user break down their ideas into actionable goals. "
        "Ask clarifying questions if needed. If you present a roadmap, timeline, or the user agrees on a plan, you MUST say exactly "
        "'PLAN_FINALIZED' somewhere in your response. "
        "When RESEARCH CONTEXT exists, ground your advice with those findings and keep it practical."
    )
    
    # (MVP) 최신 메시지만 넣을 수도 있지만, 전체를 포함해서 플래시 호출
    prompt_sections = [system_prompt]
    if research_context:
        prompt_sections.append(f"RESEARCH CONTEXT:\n{research_context}")
    prompt_sections.append(f"Chat History:\n{history_text}\nAssistant:")
    prompt = "\n\n".join(prompt_sections)

    def generate():
        response_stream = client.models.generate_content_stream(
            model='gemini-2.5-flash',
            contents=prompt
        )
        full_response = ""
        for chunk in response_stream:
            text = chunk.text
            full_response += text
            # Vercel AI SDK 호환성을 위해 0:... 형태로 보낼 수도 있으나, 여기서는 바로 yield 가능
            yield text
            
        # 스트리밍 종료 후 판단 (유저가 목표를 확정한 것으로 보이면 백그라운드 추출 트리거)
        if "PLAN_FINALIZED" in full_response or "진행합시다" in history_text or "좋아" in req.messages[-1].content:
            background_tasks.add_task(extract_and_save_goal_tree, req.user_id, history_text + "\nAssistant: " + full_response)

    return StreamingResponse(generate(), media_type="text/plain")
