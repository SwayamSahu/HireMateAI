from datetime import datetime, timezone, date, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.user import User
from app.models.session import InterviewSession
from app.models.feedback import FeedbackReport
from app.dependencies import get_current_user
from app.config import settings

router = APIRouter(prefix="/api/v1/dashboard", tags=["dashboard"])


def _success(data, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


def _calculate_streak(session_dates: list[date]) -> int:
    if not session_dates:
        return 0
    unique_dates = sorted(set(session_dates), reverse=True)
    today = date.today()
    streak = 0
    current = today
    for d in unique_dates:
        if d == current or d == current - timedelta(days=1):
            if d != current:
                current = d
            streak += 1
            current = current - timedelta(days=1)
        elif d < current - timedelta(days=1):
            break
    return streak


@router.get("/stats")
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    # Total completed sessions
    total_result = await db.execute(
        select(func.count(InterviewSession.id)).where(
            InterviewSession.user_id == current_user.id,
            InterviewSession.status == "completed",
        )
    )
    total_sessions = total_result.scalar() or 0

    # Sessions this month
    month_result = await db.execute(
        select(func.count(InterviewSession.id)).where(
            InterviewSession.user_id == current_user.id,
            InterviewSession.started_at >= first_of_month,
        )
    )
    sessions_this_month = month_result.scalar() or 0

    # Plan limit
    plan = current_user.plan or "free"
    limit = settings.PLAN_LIMITS.get(plan, {}).get("sessions_per_month", 5)
    sessions_remaining = -1 if limit == -1 else max(0, limit - sessions_this_month)

    # Average score
    avg_result = await db.execute(
        select(func.avg(InterviewSession.overall_score)).where(
            InterviewSession.user_id == current_user.id,
            InterviewSession.overall_score.isnot(None),
        )
    )
    avg_score = avg_result.scalar()

    # Best score
    best_result = await db.execute(
        select(func.max(InterviewSession.overall_score)).where(
            InterviewSession.user_id == current_user.id,
        )
    )
    best_score = best_result.scalar()

    # Streak
    dates_result = await db.execute(
        select(func.date(InterviewSession.started_at)).where(
            InterviewSession.user_id == current_user.id,
        )
    )
    session_dates = [row[0] for row in dates_result.fetchall() if row[0]]
    streak = _calculate_streak(session_dates)

    # Interview date countdown
    interview_date = current_user.interview_date
    days_until = None
    if interview_date:
        days_until = (interview_date - date.today()).days

    return _success({
        "total_sessions": total_sessions,
        "sessions_this_month": sessions_this_month,
        "sessions_remaining": sessions_remaining,
        "average_score": round(float(avg_score), 1) if avg_score else None,
        "best_score": round(float(best_score), 1) if best_score else None,
        "current_streak_days": streak,
        "interview_date": interview_date.isoformat() if interview_date else None,
        "days_until_interview": days_until,
        "plan": plan,
    })


@router.get("/recent")
async def get_recent_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(InterviewSession)
        .where(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.started_at.desc())
        .limit(5)
    )
    sessions = result.scalars().all()

    items = []
    for s in sessions:
        fb_result = await db.execute(
            select(FeedbackReport).where(FeedbackReport.session_id == s.id)
        )
        has_feedback = fb_result.scalar_one_or_none() is not None
        items.append({
            "id": str(s.id),
            "role": s.role,
            "level": s.level,
            "interview_type": s.interview_type,
            "status": s.status,
            "overall_score": s.overall_score,
            "started_at": s.started_at.isoformat(),
            "has_feedback": has_feedback,
        })

    return _success(items)


@router.get("/progress")
async def get_progress(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)

    result = await db.execute(
        select(InterviewSession)
        .where(
            InterviewSession.user_id == current_user.id,
            InterviewSession.started_at >= thirty_days_ago,
            InterviewSession.overall_score.isnot(None),
        )
        .order_by(InterviewSession.started_at.asc())
    )
    sessions = result.scalars().all()

    data = [
        {
            "date": s.started_at.strftime("%Y-%m-%d"),
            "score": s.overall_score,
            "role": s.role,
        }
        for s in sessions
    ]
    return _success(data)
