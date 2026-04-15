from datetime import datetime, timezone
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import uuid

from app.database import get_db, AsyncSessionLocal
from app.models.user import User
from app.models.session import InterviewSession
from app.models.response import SessionResponse
from app.models.question import Question
from app.models.feedback import FeedbackReport
from app.schemas.session import (
    SessionStartRequest, SessionStartResponse, QuestionOut,
    RespondRequest, RespondResult, SessionDetailResponse,
    SessionResponseOut, SessionListItem,
)
from app.dependencies import get_current_user
from app.services import question_service, ai_engine, benchmark_engine
from app.config import settings
from app.utils.pagination import paginate, get_offset

router = APIRouter(prefix="/api/v1/sessions", tags=["sessions"])


def _success(data, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


def _question_out(q: Question) -> dict:
    return {
        "id": str(q.id),
        "question_text": q.question_text,
        "follow_up_hint": q.follow_up_hint,
        "difficulty": q.difficulty,
        "tags": q.tags or [],
    }


@router.get("/config")
async def get_config():
    return _success({
        "roles": [
            {"value": "product_manager", "label": "Product Manager"},
            {"value": "software_engineer", "label": "Software Engineer"},
            {"value": "data_analyst", "label": "Data Analyst"},
            {"value": "business_analyst", "label": "Business Analyst"},
        ],
        "interview_types": [
            {"value": "behavioral", "label": "Behavioral"},
            {"value": "technical", "label": "Technical"},
            {"value": "product_sense", "label": "Product Sense"},
            {"value": "mixed", "label": "Mixed"},
        ],
        "levels": [
            {"value": "entry", "label": "Entry Level"},
            {"value": "mid", "label": "Mid Level"},
            {"value": "senior", "label": "Senior Level"},
        ],
        "question_counts": [3, 5, 7],
    })


@router.post("/start")
async def start_session(
    body: SessionStartRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Plan enforcement: count sessions this calendar month
    now = datetime.now(timezone.utc)
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    count_result = await db.execute(
        select(func.count(InterviewSession.id)).where(
            InterviewSession.user_id == current_user.id,
            InterviewSession.started_at >= first_of_month,
        )
    )
    sessions_this_month = count_result.scalar() or 0

    plan = current_user.plan or "free"
    limit = settings.PLAN_LIMITS.get(plan, {}).get("sessions_per_month", 5)
    if limit != -1 and sessions_this_month >= limit:
        raise HTTPException(
            status_code=402,
            detail={
                "code": "SESSION_LIMIT_EXCEEDED",
                "message": f"You have used all {limit} free sessions this month.",
            },
        )

    # Select questions
    questions = await question_service.select_questions_for_session(
        db=db,
        role=body.role,
        interview_type=body.interview_type,
        level=body.level,
        count=body.total_questions,
        user_id=current_user.id,
    )

    if not questions:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "NO_QUESTIONS",
                "message": "No questions found for the selected configuration.",
            },
        )

    # Create session
    session = InterviewSession(
        user_id=current_user.id,
        role=body.role,
        level=body.level,
        interview_type=body.interview_type,
        total_questions=len(questions),
        status="in_progress",
    )
    db.add(session)
    await db.flush()

    # Pre-create response rows
    for idx, q in enumerate(questions):
        response_row = SessionResponse(
            session_id=session.id,
            question_id=q.id,
            question_order=idx + 1,
            answer_text="",
        )
        db.add(response_row)

    # Increment sessions_used
    current_user.sessions_used += 1

    await db.commit()
    await db.refresh(session)

    first_q = questions[0]
    return _success({
        "session_id": str(session.id),
        "first_question": _question_out(first_q),
        "question_number": 1,
        "total_questions": len(questions),
    })


@router.get("/")
async def list_sessions(
    page: int = 1,
    page_size: int = 10,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    offset = get_offset(page, page_size)
    count_result = await db.execute(
        select(func.count(InterviewSession.id)).where(
            InterviewSession.user_id == current_user.id
        )
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(InterviewSession)
        .where(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.started_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    sessions = result.scalars().all()

    items = []
    for s in sessions:
        # Check if feedback exists
        fb_result = await db.execute(
            select(FeedbackReport).where(FeedbackReport.session_id == s.id)
        )
        has_feedback = fb_result.scalar_one_or_none() is not None
        item = SessionListItem.model_validate(s)
        item.has_feedback = has_feedback
        items.append(item.model_dump())

    return {
        "success": True,
        "data": items,
        "pagination": paginate(total, page, page_size).model_dump(),
    }


@router.get("/{session_id}")
async def get_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    if session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your session"})

    # Load responses with question text
    resp_result = await db.execute(
        select(SessionResponse)
        .where(SessionResponse.session_id == session_id)
        .order_by(SessionResponse.question_order)
    )
    responses = resp_result.scalars().all()

    response_items = []
    for r in responses:
        q_result = await db.execute(select(Question).where(Question.id == r.question_id))
        q = q_result.scalar_one_or_none()
        item = SessionResponseOut.model_validate(r)
        item.question_text = q.question_text if q else None
        response_items.append(item.model_dump())

    detail = SessionDetailResponse.model_validate(session)
    data = detail.model_dump()
    data["responses"] = response_items
    return _success(data)


@router.post("/{session_id}/respond")
async def respond_to_question(
    session_id: uuid.UUID,
    body: RespondRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify ownership
    sess_result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == session_id)
    )
    session = sess_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    if session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your session"})
    if session.status != "in_progress":
        raise HTTPException(
            status_code=400,
            detail={"code": "SESSION_NOT_ACTIVE", "message": "Session is not in progress"},
        )

    # Case 1: Check if there's a pending follow-up (primary answer given, follow-up asked, no follow-up answer yet)
    followup_row_result = await db.execute(
        select(SessionResponse)
        .where(
            SessionResponse.session_id == session_id,
            SessionResponse.ai_follow_up.isnot(None),
            SessionResponse.follow_up_answer.is_(None),
        )
        .order_by(SessionResponse.question_order)
        .limit(1)
    )
    followup_row = followup_row_result.scalar_one_or_none()

    if followup_row:
        # Receiving the follow-up answer
        followup_row.follow_up_answer = body.answer_text
        await db.flush()

        # Find next unanswered primary
        next_result = await db.execute(
            select(SessionResponse)
            .where(
                SessionResponse.session_id == session_id,
                SessionResponse.answer_text == "",
            )
            .order_by(SessionResponse.question_order)
            .limit(1)
        )
        next_row = next_result.scalar_one_or_none()
        await db.commit()

        if next_row:
            next_q_result = await db.execute(select(Question).where(Question.id == next_row.question_id))
            next_q = next_q_result.scalar_one_or_none()
            return _success({
                "type": "next_question",
                "next_question": _question_out(next_q),
                "question_number": next_row.question_order,
                "total_questions": session.total_questions,
            })
        else:
            return _success({"type": "session_complete"})

    # Case 2: Primary answer — find current unanswered row
    current_row_result = await db.execute(
        select(SessionResponse)
        .where(
            SessionResponse.session_id == session_id,
            SessionResponse.answer_text == "",
        )
        .order_by(SessionResponse.question_order)
        .limit(1)
    )
    current_row = current_row_result.scalar_one_or_none()

    if current_row is None:
        raise HTTPException(
            status_code=400,
            detail={"code": "NO_PENDING_QUESTION", "message": "No pending question found"},
        )

    # Load the question
    q_result = await db.execute(select(Question).where(Question.id == current_row.question_id))
    question = q_result.scalar_one_or_none()

    current_row.answer_text = body.answer_text
    if body.time_taken_seconds is not None:
        current_row.time_taken_seconds = body.time_taken_seconds

    # Call AI to decide follow-up or advance
    ai_result = await ai_engine.get_follow_up_or_advance(
        role=session.role,
        level=session.level or "entry",
        interview_type=session.interview_type or "behavioral",
        question_text=question.question_text if question else "",
        answer_text=body.answer_text,
    )

    if ai_result.strip() != "NEXT_QUESTION":
        # Follow-up needed — save it on this response row
        current_row.ai_follow_up = ai_result
        await db.commit()
        return _success({
            "type": "follow_up",
            "follow_up_question": ai_result,
        })
    else:
        # Advance to next question
        await db.flush()

        next_result = await db.execute(
            select(SessionResponse)
            .where(
                SessionResponse.session_id == session_id,
                SessionResponse.answer_text == "",
            )
            .order_by(SessionResponse.question_order)
            .limit(1)
        )
        next_row = next_result.scalar_one_or_none()
        await db.commit()

        if next_row:
            next_q_result = await db.execute(select(Question).where(Question.id == next_row.question_id))
            next_q = next_q_result.scalar_one_or_none()
            return _success({
                "type": "next_question",
                "next_question": _question_out(next_q),
                "question_number": next_row.question_order,
                "total_questions": session.total_questions,
            })
        else:
            return _success({"type": "session_complete"})


@router.post("/{session_id}/complete")
async def complete_session(
    session_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    sess_result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == session_id)
    )
    session = sess_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    if session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your session"})
    if session.status == "completed":
        return _success({"message": "Session already completed"})
    if session.status != "in_progress":
        raise HTTPException(
            status_code=400,
            detail={"code": "SESSION_NOT_ACTIVE", "message": "Session is not in progress"},
        )

    now = datetime.now(timezone.utc)
    session.status = "completed"
    session.completed_at = now
    duration = int((now - session.started_at.replace(tzinfo=timezone.utc) if session.started_at.tzinfo is None else now - session.started_at).total_seconds())
    session.duration_seconds = max(0, duration)
    await db.commit()

    # Background: generate feedback
    background_tasks.add_task(_generate_feedback, str(session_id))

    return _success({"message": "Session complete. Feedback generating."})


@router.post("/{session_id}/regenerate-feedback")
async def regenerate_feedback(
    session_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete any existing (possibly fallback) feedback and regenerate it."""
    sess_result = await db.execute(
        select(InterviewSession).where(InterviewSession.id == session_id)
    )
    session = sess_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    if session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail={"code": "FORBIDDEN", "message": "Not your session"})
    if session.status != "completed":
        raise HTTPException(
            status_code=400,
            detail={"code": "SESSION_NOT_COMPLETED", "message": "Session must be completed first"},
        )

    # Delete stale feedback so the GET returns 202 while regenerating
    fb_result = await db.execute(
        select(FeedbackReport).where(FeedbackReport.session_id == session_id)
    )
    existing = fb_result.scalar_one_or_none()
    if existing:
        await db.delete(existing)
        await db.commit()

    background_tasks.add_task(_generate_feedback, str(session_id))
    return _success({"message": "Feedback regeneration started."})


async def _generate_feedback(session_id_str: str):
    """Background task: generate AI feedback and save it."""
    session_id = uuid.UUID(session_id_str)
    async with AsyncSessionLocal() as db:
        try:
            sess_result = await db.execute(
                select(InterviewSession).where(InterviewSession.id == session_id)
            )
            session = sess_result.scalar_one_or_none()
            if not session:
                return

            resp_result = await db.execute(
                select(SessionResponse)
                .where(SessionResponse.session_id == session_id)
                .order_by(SessionResponse.question_order)
            )
            responses = resp_result.scalars().all()

            qa_pairs = []
            for r in responses:
                q_result = await db.execute(select(Question).where(Question.id == r.question_id))
                q = q_result.scalar_one_or_none()
                qa_pairs.append({
                    "question_id": str(r.question_id),
                    "question": q.question_text if q else "",
                    "answer": r.answer_text or "",
                    "follow_up": r.ai_follow_up,
                    "follow_up_answer": r.follow_up_answer or "",
                })

            feedback_data = await ai_engine.generate_feedback_report(
                role=session.role,
                level=session.level or "entry",
                interview_type=session.interview_type or "behavioral",
                qa_pairs=qa_pairs,
            )

            # Delete any stale fallback report before inserting fresh one
            stale = await db.execute(
                select(FeedbackReport).where(FeedbackReport.session_id == session_id)
            )
            stale_report = stale.scalar_one_or_none()
            if stale_report:
                await db.delete(stale_report)
                await db.flush()

            report = FeedbackReport(
                session_id=session_id,
                clarity_score=feedback_data.get("clarity_score"),
                depth_score=feedback_data.get("depth_score"),
                structure_score=feedback_data.get("structure_score"),
                relevance_score=feedback_data.get("relevance_score"),
                overall_score=feedback_data.get("overall_score"),
                strengths=feedback_data.get("strengths", []),
                improvements=feedback_data.get("improvements", []),
                key_tip=feedback_data.get("key_tip"),
                detailed_feedback={"per_question": feedback_data.get("per_question", [])},
            )
            db.add(report)

            # Update session overall_score
            session.overall_score = feedback_data.get("overall_score")

            # Commit feedback first — benchmark failure must not roll this back
            await db.commit()

        except Exception as e:
            print(f"Error generating feedback for session {session_id}: {e}")
            await db.rollback()
            return

    # Benchmark runs in a separate session so it can't undo the feedback commit
    async with AsyncSessionLocal() as db2:
        try:
            await benchmark_engine.calculate_and_save_percentile(
                db=db2,
                user_id=session.user_id,
                session_id=session_id,
                role=session.role,
                overall_score=feedback_data.get("overall_score", 50.0),
            )
            await db2.commit()
        except Exception as be:
            print(f"Benchmark calculation failed for session {session_id}: {be}")
