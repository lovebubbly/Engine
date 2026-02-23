from fastapi import APIRouter, BackgroundTasks

from api.routes.goals import ChatRequest, chat_with_goal_architect

router = APIRouter()


@router.post("/")
async def chat_endpoint(req: ChatRequest, background_tasks: BackgroundTasks):
    # Alias route for clients using /api/chat instead of /api/goals/chat.
    return await chat_with_goal_architect(req=req, background_tasks=background_tasks)
