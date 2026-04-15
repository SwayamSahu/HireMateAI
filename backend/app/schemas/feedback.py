from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime
import uuid


class PerQuestionFeedback(BaseModel):
    question_id: str
    question_text: Optional[str] = None
    answer_text: Optional[str] = None
    score: float
    comment: str
    missed_elements: List[str]


class FeedbackReportResponse(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    clarity_score: Optional[float]
    depth_score: Optional[float]
    structure_score: Optional[float]
    relevance_score: Optional[float]
    overall_score: Optional[float]
    strengths: Optional[List[str]]
    improvements: Optional[List[str]]
    key_tip: Optional[str]
    per_question: List[PerQuestionFeedback]
    share_token: Optional[str]
    is_public: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class FeedbackListItem(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    overall_score: Optional[float]
    role: Optional[str] = None
    interview_type: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}
