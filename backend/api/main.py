from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import capture, chat, goals, tasks, daily

app = FastAPI(title="Engine API", description="AI Fullstack Execution System", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(capture.router, prefix="/api/capture", tags=["Capture"])
app.include_router(goals.router, prefix="/api/goals", tags=["Goals"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(daily.router, prefix="/api/daily", tags=["Daily"])

@app.get("/health")
def health_check():
    return {"status": "ok"}
