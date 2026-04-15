from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.user import User
from app.models.session import InterviewSession
from app.dependencies import get_current_user
from app.config import settings

router = APIRouter(prefix="/api/v1/plans", tags=["plans"])


def _success(data, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


PLAN_DETAILS = [
    {
        "id": "free",
        "name": "Free",
        "price": 0,
        "currency": "INR",
        "sessions_per_month": 5,
        "roles": ["product_manager", "software_engineer"],
        "features": [
            "5 mock interviews/month",
            "PM & SWE roles",
            "AI feedback after each session",
            "Basic score report",
        ],
    },
    {
        "id": "pro",
        "name": "Pro",
        "price": 499,
        "currency": "INR",
        "sessions_per_month": -1,
        "roles": ["product_manager", "software_engineer", "data_analyst", "business_analyst"],
        "features": [
            "Unlimited mock interviews",
            "All 4 roles",
            "Detailed AI feedback",
            "Benchmark & percentile ranking",
            "Share results card",
        ],
        "highlighted": True,
    },
    {
        "id": "premium",
        "name": "Premium",
        "price": 699,
        "currency": "INR",
        "sessions_per_month": -1,
        "roles": ["product_manager", "software_engineer", "data_analyst", "business_analyst"],
        "features": [
            "Everything in Pro",
            "Growth roadmap",
            "Priority support",
            "Advanced analytics",
        ],
    },
]


class UpgradeRequest(BaseModel):
    plan: str


@router.get("/")
async def list_plans(current_user: User = Depends(get_current_user)):
    plans = []
    for p in PLAN_DETAILS:
        plan_copy = dict(p)
        plan_copy["is_current"] = (current_user.plan == p["id"])
        plans.append(plan_copy)
    return _success(plans)


@router.get("/usage")
async def get_usage(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    import calendar
    last_day = calendar.monthrange(now.year, now.month)[1]
    reset_date = now.replace(day=last_day, hour=23, minute=59, second=59).date()

    count_result = await db.execute(
        select(func.count(InterviewSession.id)).where(
            InterviewSession.user_id == current_user.id,
            InterviewSession.started_at >= first_of_month,
        )
    )
    sessions_this_month = count_result.scalar() or 0

    plan = current_user.plan or "free"
    limit = settings.PLAN_LIMITS.get(plan, {}).get("sessions_per_month", 5)
    remaining = -1 if limit == -1 else max(0, limit - sessions_this_month)

    return _success({
        "plan": plan,
        "sessions_used_this_month": sessions_this_month,
        "limit": limit,
        "remaining": remaining,
        "reset_date": reset_date.isoformat(),
    })


@router.post("/upgrade")
async def upgrade_plan(
    body: UpgradeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    valid_plans = ["free", "pro", "premium"]
    if body.plan not in valid_plans:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=400,
            detail={"code": "INVALID_PLAN", "message": f"Plan must be one of: {valid_plans}"},
        )
    current_user.plan = body.plan
    await db.commit()
    return _success({"plan": body.plan}, f"You're now on {body.plan}!")
