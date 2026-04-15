import random
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from app.models.question import Question
from app.models.response import SessionResponse
from app.models.session import InterviewSession


async def select_questions_for_session(
    db: AsyncSession,
    role: str,
    interview_type: str,
    level: str,
    count: int,
    user_id,
) -> list[Question]:
    """
    Select questions for a new session:
    1. Fetch last-20 question IDs seen by this user
    2. Query matching questions excluding recently seen ones
    3. Fall back to all matching questions if not enough unseen
    4. Shuffle and return `count` questions ordered by difficulty ASC
    """
    # Get last 20 question IDs seen by this user
    recent_stmt = (
        select(SessionResponse.question_id)
        .join(InterviewSession, SessionResponse.session_id == InterviewSession.id)
        .where(InterviewSession.user_id == user_id)
        .order_by(SessionResponse.created_at.desc())
        .limit(20)
    )
    recent_result = await db.execute(recent_stmt)
    recent_ids = [row[0] for row in recent_result.fetchall()]

    # Query excluding recently seen
    base_stmt = (
        select(Question)
        .where(
            Question.role == role,
            Question.interview_type == interview_type,
            Question.level == level,
        )
    )

    if recent_ids:
        stmt = base_stmt.where(Question.id.notin_(recent_ids))
    else:
        stmt = base_stmt

    result = await db.execute(stmt)
    questions = result.scalars().all()

    # If not enough, relax the exclusion
    if len(questions) < count:
        result = await db.execute(base_stmt)
        questions = result.scalars().all()

    if not questions:
        # Last resort: fetch any questions for this role
        fallback_stmt = select(Question).where(Question.role == role)
        result = await db.execute(fallback_stmt)
        questions = result.scalars().all()

    # Shuffle then sort by difficulty (easy first)
    question_list = list(questions)
    random.shuffle(question_list)
    question_list.sort(key=lambda q: q.difficulty)

    return question_list[:count]
