from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime
import uuid


class SessionStartRequest(BaseModel):
    role: str
    level: str
    interview_type: str
    total_questions: int = 5


class QuestionOut(BaseModel):
    id: uuid.UUID
    question_text: str
    follow_up_hint: Optional[str]
    difficulty: int
    tags: Optional[List[str]]

    model_config = {"from_attributes": True}


class SessionStartResponse(BaseModel):
    session_id: uuid.UUID
    first_question: QuestionOut
    question_number: int
    total_questions: int


class RespondRequest(BaseModel):
    answer_text: str
    time_taken_seconds: Optional[int] = None


class RespondResult(BaseModel):
    type: str  # follow_up | next_question | session_complete
    follow_up_question: Optional[str] = None
    next_question: Optional[QuestionOut] = None
    question_number: Optional[int] = None
    total_questions: Optional[int] = None


class SessionResponseOut(BaseModel):
    id: uuid.UUID
    question_id: uuid.UUID
    question_order: int
    question_text: Optional[str] = None
    answer_text: str
    ai_follow_up: Optional[str]
    follow_up_answer: Optional[str]
    time_taken_seconds: Optional[int]

    model_config = {"from_attributes": True}


class SessionDetailResponse(BaseModel):
    id: uuid.UUID
    role: str
    level: Optional[str]
    interview_type: Optional[str]
    status: str
    total_questions: int
    overall_score: Optional[float]
    started_at: datetime
    completed_at: Optional[datetime]
    responses: List[SessionResponseOut]

    model_config = {"from_attributes": True}


class SessionListItem(BaseModel):
    id: uuid.UUID
    role: str
    level: Optional[str]
    interview_type: Optional[str]
    status: str
    total_questions: int
    overall_score: Optional[float]
    started_at: datetime
    completed_at: Optional[datetime]
    has_feedback: bool = False

    model_config = {"from_attributes": True}
