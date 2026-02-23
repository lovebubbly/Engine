from fastapi import APIRouter

router = APIRouter()

@router.post("/")
async def capture_idea(raw_input: str):
    # TODO: Implement Gemini 3 Flash tagging and save to DB
    return {"message": "Captured", "input": raw_input}

@router.post("/enhance")
async def enhance_idea(idea_id: str):
    # TODO: Implement Claude Sonnet enhancement
    return {"message": "Enhanced", "id": idea_id}
