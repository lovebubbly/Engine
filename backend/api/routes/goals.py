from fastapi import APIRouter

router = APIRouter()

@router.get("/")
async def list_goals():
    # TODO: Retrieve goals from Supabase
    return {"goals": []}
