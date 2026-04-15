import secrets
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.database import get_db
from app.models.user import User
from app.models.session import InterviewSession
from app.models.feedback import FeedbackReport
from app.dependencies import get_current_user
from app.config import settings

router = APIRouter(prefix="/api/v1/share", tags=["share"])


def _success(data, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


class GenerateShareRequest(BaseModel):
    session_id: uuid.UUID


@router.post("/card")
async def generate_share_card(
    body: GenerateShareRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify ownership
    sess_result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == body.session_id)
    )
    session = sess_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    if session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your session"})

    fb_result = await db.execute(
        select(FeedbackReport).where(FeedbackReport.session_id == body.session_id)
    )
    report = fb_result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail={"code": "NO_FEEDBACK", "message": "Feedback not ready yet"})

    # Generate or return existing share token
    if not report.share_token:
        report.share_token = secrets.token_urlsafe(32)
        report.is_public = True
        await db.commit()
        await db.refresh(report)

    share_url = f"{settings.FRONTEND_URL}/share/{report.share_token}"
    return _success({
        "share_token": report.share_token,
        "share_url": share_url,
        "overall_score": report.overall_score,
        "role": session.role,
        "level": session.level,
        "interview_type": session.interview_type,
        "strengths": report.strengths or [],
        "key_tip": report.key_tip,
        "candidate_name": current_user.full_name or current_user.email.split("@")[0],
    })


@router.get("/public/{token}")
async def get_public_share_card(
    token: str,
    db: AsyncSession = Depends(get_db),
):
    fb_result = await db.execute(
        select(FeedbackReport).where(
            FeedbackReport.share_token == token,
            FeedbackReport.is_public == True,
        )
    )
    report = fb_result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Share card not found"})

    sess_result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == report.session_id)
    )
    session = sess_result.scalar_one_or_none()

    user_result = await db.execute(
        select(User).where(User.id == session.user_id)
    )
    user = user_result.scalar_one_or_none()

    candidate_name = "Anonymous"
    if user:
        candidate_name = user.full_name or user.email.split("@")[0]

    return _success({
        "share_token": token,
        "overall_score": report.overall_score,
        "role": session.role if session else None,
        "level": session.level if session else None,
        "interview_type": session.interview_type if session else None,
        "strengths": report.strengths or [],
        "key_tip": report.key_tip,
        "candidate_name": candidate_name,
        "created_at": report.created_at.isoformat(),
    })
