from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, users, sessions, feedback, benchmark, dashboard, referral, plans, share
from app.services.ai_engine import ping_provider

app = FastAPI(
    title="HireMate API",
    description="AI-powered mock interview platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(sessions.router)
app.include_router(feedback.router)
app.include_router(benchmark.router)
app.include_router(dashboard.router)
app.include_router(referral.router)
app.include_router(plans.router)
app.include_router(share.router)


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "HireMate API"}


@app.get("/api/v1/health")
async def api_health():
    return {"success": True, "data": {"status": "ok"}}


@app.get("/api/v1/health/ai")
async def ai_health():
    """Verify AI provider connectivity. Sends a minimal request and returns status."""
    result = await ping_provider()
    ok = result["status"] == "ok"
    return {"success": ok, "data": result}
