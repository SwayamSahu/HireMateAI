from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import uuid

from app.database import get_db
from app.models.user import User
from app.models.session import InterviewSession
from app.models.feedback import FeedbackReport
from app.models.response import SessionResponse
from app.models.question import Question
from app.schemas.feedback import FeedbackReportResponse, PerQuestionFeedback, FeedbackListItem
from app.dependencies import get_current_user
from app.utils.pagination import paginate, get_offset

router = APIRouter(prefix="/api/v1/feedback", tags=["feedback"])


def _success(data, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


@router.get("/{session_id}")
async def get_feedback(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify session ownership
    sess_result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == session_id)
    )
    session = sess_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    if session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your session"})

    # Look up feedback
    fb_result = await db.execute(
        select(FeedbackReport).where(FeedbackReport.session_id == session_id)
    )
    report = fb_result.scalar_one_or_none()

    if not report:
        # Still processing
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=202,
            content={"success": True, "data": {"status": "processing"}},
        )

    # Load per_question from detailed_feedback JSONB
    per_question_raw = []
    if report.detailed_feedback and isinstance(report.detailed_feedback, dict):
        per_question_raw = report.detailed_feedback.get("per_question", [])

    # Hydrate with question_text and answer_text
    hydrated_pq = []
    for pq in per_question_raw:
        qid = pq.get("question_id")
        question_text = None
        answer_text = None
        if qid:
            try:
                q_uuid = uuid.UUID(qid)
                r_result = await db.execute(
                    select(SessionResponse).where(
                        SessionResponse.session_id == session_id,
                        SessionResponse.question_id == q_uuid,
                    )
                )
                resp = r_result.scalar_one_or_none()
                if resp:
                    answer_text = resp.answer_text
                    q_result = await db.execute(select(Question).where(Question.id == q_uuid))
                    q = q_result.scalar_one_or_none()
                    if q:
                        question_text = q.question_text
            except Exception:
                pass

        hydrated_pq.append(PerQuestionFeedback(
            question_id=qid or "",
            question_text=question_text,
            answer_text=answer_text,
            score=pq.get("score", 5.0),
            comment=pq.get("comment", ""),
            missed_elements=pq.get("missed_elements", []),
        ).model_dump())

    return _success({
        "id": str(report.id),
        "session_id": str(report.session_id),
        "clarity_score": report.clarity_score,
        "depth_score": report.depth_score,
        "structure_score": report.structure_score,
        "relevance_score": report.relevance_score,
        "overall_score": report.overall_score,
        "strengths": report.strengths or [],
        "improvements": report.improvements or [],
        "key_tip": report.key_tip,
        "per_question": hydrated_pq,
        "share_token": report.share_token,
        "is_public": report.is_public,
        "created_at": report.created_at.isoformat(),
        "role": session.role,
        "level": session.level,
        "interview_type": session.interview_type,
    })


@router.get("/")
async def list_feedback(
    page: int = 1,
    page_size: int = 10,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    offset = get_offset(page, page_size)

    # Join feedback with sessions to verify ownership
    count_result = await db.execute(
        select(func.count(FeedbackReport.id))
        .join(InterviewSession, FeedbackReport.session_id == InterviewSession.id)
        .where(InterviewSession.user_id == current_user.id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(FeedbackReport, InterviewSession)
        .join(InterviewSession, FeedbackReport.session_id == InterviewSession.id)
        .where(InterviewSession.user_id == current_user.id)
        .order_by(FeedbackReport.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    rows = result.all()

    items = []
    for fb, sess in rows:
        items.append({
            "id": str(fb.id),
            "session_id": str(fb.session_id),
            "overall_score": fb.overall_score,
            "role": sess.role,
            "interview_type": sess.interview_type,
            "created_at": fb.created_at.isoformat(),
        })

    return {
        "success": True,
        "data": items,
        "pagination": paginate(total, page, page_size).model_dump(),
    }
