import json
import os
from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from supabase import Client, create_client

from google import genai
from google.genai import types

from core.pipeline import emit_pipeline_event
from core.research import build_research_context

router = APIRouter()

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")


def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)


class DailyPlanRequest(BaseModel):
    user_id: str
    energy_level: str = "normal"
    plan_date: str = Field(default_factory=lambda: str(date.today()))


class TimeBlock(BaseModel):
    start: str = Field(description="HH:MM format")
    end: str = Field(description="HH:MM format")
    task_id: str | None = Field(description="ID of the task assigned to this block", default=None)
    task_title: str = Field(description="Title of the task")
    type: str = Field(description="focus, break, or fixed")


class DailyPlanGeneration(BaseModel):
    time_blocks: list[TimeBlock]
    plan_summary: str = Field(description="Summary of today's plan")
    is_plan_b: bool = Field(description="True if energy is low and schedule is reduced")


def _build_daily_research_query(tasks: list[dict], energy_level: str) -> str:
    titles: list[str] = []
    descriptions: list[str] = []

    for task in tasks[:4]:
        title = str(task.get("title") or "").strip()
        description = str(task.get("description") or "").strip()
        if title:
            titles.append(title)
        if description:
            descriptions.append(description)

    if not titles and not descriptions:
        return ""

    title_line = ", ".join(titles[:4])
    description_line = " | ".join(descriptions[:2])
    parts = [
        f"Energy level: {energy_level}",
        f"Today's planned tasks: {title_line}",
    ]
    if description_line:
        parts.append(f"Task details: {description_line}")

    return ". ".join(parts)


@router.post("/generate")
async def generate_daily_plan(req: DailyPlanRequest):
    """
    Creates daily time blocks from pending tasks.
    """
    supabase = get_supabase()

    try:
        tasks_res = (
            supabase.table("tasks")
            .select("*")
            .eq("user_id", req.user_id)
            .in_("status", ["todo", "in_progress", "pending"])
            .order("priority")
            .limit(5)
            .execute()
        )
        tasks = tasks_res.data
        if not tasks:
            return {"message": "No pending tasks to schedule"}

        research_query = _build_daily_research_query(tasks, req.energy_level)
        research_context = build_research_context(research_query, max_results=3)

        tasks_context = "\n".join(
            [
                f"ID: {task['id']} | Title: {task['title']} | Minutes: {task.get('estimated_minutes', 60)}"
                for task in tasks
            ]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
        prompt = f"""You are a Daily Planner. Schedule the following tasks into a daily timeline.
Energy Level: {req.energy_level}
Available duration: 4 hours roughly.
If energy is 'low', reduce schedule by 40% and set is_plan_b to true. Include breaks.

Tasks to schedule:
{tasks_context}

RESEARCH CONTEXT (if provided):
{research_context or "No external research context available."}

Rules:
- Use research context when it helps sequencing and realistic pacing.
- Prioritize high-impact tasks early and break large effort into focused blocks.
- Keep output practical and executable today.

Start the day at 10:00."""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=DailyPlanGeneration,
            ),
        )
        plan_data = json.loads(response.text)

        db_res = (
            supabase.table("daily_plans")
            .upsert(
                {
                    "user_id": req.user_id,
                    "plan_date": req.plan_date,
                    "time_blocks": plan_data.get("time_blocks", []),
                    "energy_level": req.energy_level,
                    "is_plan_b": plan_data.get("is_plan_b", False),
                    "plan_summary": plan_data.get("plan_summary", ""),
                },
                on_conflict="user_id,plan_date",
            )
            .execute()
        )

        plan = db_res.data[0]

        emit_pipeline_event(
            supabase,
            event_type="daily_plan_ready",
            source_module="planner",
            target_module="push",
            payload={
                "user_id": req.user_id,
                "plan_id": plan.get("id"),
                "plan_date": req.plan_date,
                "is_plan_b": plan.get("is_plan_b", False),
            },
        )

        return {"message": "Plan generated successfully", "plan": plan}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/")
async def get_daily_plan(user_id: str, plan_date: str | None = None):
    supabase = get_supabase()
    target_date = plan_date or str(date.today())
    res = (
        supabase.table("daily_plans")
        .select("*")
        .eq("user_id", user_id)
        .eq("plan_date", target_date)
        .execute()
    )
    if not res.data:
        return {"plan": None}
    return {"plan": res.data[0]}
