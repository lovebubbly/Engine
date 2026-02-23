import json
import os
from datetime import datetime, timezone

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

VALID_TASK_STATUS = {"pending", "todo", "in_progress", "done", "skipped"}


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


class TaskUpdateRequest(BaseModel):
    status: str | None = None
    actual_minutes: int | None = Field(default=None, ge=0, le=1440)
    due_at: str | None = None


@router.post("/decompose")
async def decompose_goal(req: TaskGenerationRequest):
    """
    Breaks a goal into practical 30-120 minute tasks.
    """
    supabase = get_supabase()

    goal_res = supabase.table("goals").select("*").eq("id", req.goal_id).limit(1).execute()
    if not goal_res.data:
        raise HTTPException(status_code=404, detail="Goal not found")
    goal = goal_res.data[0]
    research_query = " ".join(
        [
            str(goal.get("title") or "").strip(),
            str(goal.get("description") or "").strip(),
        ]
    ).strip()
    research_context = build_research_context(research_query, max_results=3)

    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_AI_API_KEY", ""))
        prompt = f"""You are a Task Decomposer. Break down the following goal into 3-5 manageable tasks. Each task should take between 30 and 120 minutes.
Goal Title: {goal['title']}
Goal Description: {goal.get('description')}

RESEARCH CONTEXT (if provided):
{research_context or "No external research context available."}

Rules:
- Prefer concrete, execution-first tasks.
- Use research context when available to make task order realistic.
- Return concise tasks with clear outcomes."""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=TaskListExtraction,
            ),
        )
        task_data = json.loads(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Task generation failed: {e}")

    inserted_tasks = []
    goal_user_id = goal.get("user_id")
    try:
        for i, task in enumerate(task_data.get("tasks", [])):
            res = (
                supabase.table("tasks")
                .insert(
                    {
                        "user_id": goal_user_id,
                        "goal_id": req.goal_id,
                        "title": task.get("title"),
                        "description": task.get("description"),
                        "estimated_minutes": task.get("estimated_minutes"),
                        "priority": task.get("priority", "medium"),
                        "status": "todo",
                        "sort_order": i,
                    }
                )
                .execute()
            )
            inserted_tasks.append(res.data[0])

        emit_pipeline_event(
            supabase,
            event_type="tasks_created",
            source_module="planner",
            target_module="push",
            payload={
                "user_id": goal_user_id,
                "goal_id": req.goal_id,
                "task_count": len(inserted_tasks),
                "task_ids": [task["id"] for task in inserted_tasks],
            },
        )

        return {"message": "Decomposed successfully", "tasks": inserted_tasks}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/")
async def get_tasks(goal_id: str | None = None, user_id: str | None = None, status: str | None = None):
    supabase = get_supabase()
    query = supabase.table("tasks").select("*")

    if goal_id:
        query = query.eq("goal_id", goal_id)
    if user_id:
        query = query.eq("user_id", user_id)
    if status:
        query = query.eq("status", status)

    res = query.order("sort_order").execute()
    return {"tasks": res.data}


@router.patch("/{task_id}")
async def update_task(task_id: str, req: TaskUpdateRequest):
    supabase = get_supabase()

    task_res = supabase.table("tasks").select("*").eq("id", task_id).limit(1).execute()
    if not task_res.data:
        raise HTTPException(status_code=404, detail="Task not found")

    task = task_res.data[0]
    update_payload: dict[str, object] = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    if req.status is not None:
        if req.status not in VALID_TASK_STATUS:
            raise HTTPException(status_code=400, detail="Invalid task status")
        update_payload["status"] = req.status
        if req.status == "in_progress" and not task.get("started_at"):
            update_payload["started_at"] = datetime.now(timezone.utc).isoformat()
        if req.status == "done" and task.get("status") != "done":
            update_payload["completed_at"] = datetime.now(timezone.utc).isoformat()

    if req.actual_minutes is not None:
        update_payload["actual_minutes"] = req.actual_minutes

    if req.due_at is not None:
        update_payload["due_at"] = req.due_at

    if len(update_payload) == 1:
        return {"task": task, "updated": False}

    update_res = None
    try:
        update_res = supabase.table("tasks").update(update_payload).eq("id", task_id).execute()
    except Exception as e:
        # Backward compatibility when actual_minutes column is not yet migrated.
        if "actual_minutes" in update_payload:
            fallback_payload = {k: v for k, v in update_payload.items() if k != "actual_minutes"}
            update_res = supabase.table("tasks").update(fallback_payload).eq("id", task_id).execute()
        else:
            raise HTTPException(status_code=500, detail=str(e))

    updated_task = update_res.data[0] if update_res and update_res.data else {**task, **update_payload}

    became_done = req.status == "done" and task.get("status") != "done"
    if became_done:
        emit_pipeline_event(
            supabase,
            event_type="task_completed",
            source_module="push",
            target_module="planner",
            payload={
                "user_id": updated_task.get("user_id"),
                "task_id": updated_task.get("id"),
                "goal_id": updated_task.get("goal_id"),
                "estimated_minutes": updated_task.get("estimated_minutes"),
                "actual_minutes": req.actual_minutes,
                "completed_at": updated_task.get("completed_at"),
            },
        )

    return {"task": updated_task, "updated": True}
