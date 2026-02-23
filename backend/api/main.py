from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from api.routes import (
    analytics,
    capture,
    chat,
    daily,
    digest,
    enhance,
    goals,
    pipeline,
    push,
    settings,
    tasks,
)
from core.monitor import start_scheduler

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Start APScheduler
    scheduler = start_scheduler()
    yield
    # Shutdown: Stop APScheduler
    scheduler.shutdown()

app = FastAPI(title="Engine API", description="AI Fullstack Execution System", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(capture.router, prefix="/api/capture", tags=["Capture"])
app.include_router(enhance.router, prefix="/api/enhance", tags=["Enhance"])
app.include_router(goals.router, prefix="/api/goals", tags=["Goals"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(daily.router, prefix="/api/daily", tags=["Daily"])
app.include_router(push.router, prefix="/api/push", tags=["Push"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(digest.router, prefix="/api/digest", tags=["Digest"])
app.include_router(pipeline.router, prefix="/api/pipeline", tags=["Pipeline"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(settings.router, prefix="/api/settings", tags=["Settings"])

@app.get("/health")
def health_check():
    return {"status": "ok"}
