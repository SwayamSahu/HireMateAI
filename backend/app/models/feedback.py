from typing import Optional, List
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from app.database import Base
import uuid


class FeedbackReport(Base):
    __tablename__ = "feedback_reports"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("interview_sessions.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    clarity_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    depth_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    structure_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    relevance_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    overall_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    strengths: Mapped[Optional[List[str]]] = mapped_column(ARRAY(Text), nullable=True)
    improvements: Mapped[Optional[List[str]]] = mapped_column(ARRAY(Text), nullable=True)
    key_tip: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    detailed_feedback: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    share_token: Mapped[Optional[str]] = mapped_column(
        String(64), unique=True, nullable=True
    )
    is_public: Mapped[bool] = mapped_column(
        Boolean, server_default="false", nullable=False
    )
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    session: Mapped["InterviewSession"] = relationship(
        "InterviewSession", back_populates="feedback_report"
    )
