from typing import Optional, List
from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import uuid


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    role: Mapped[str] = mapped_column(String(100), nullable=False)
    level: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    interview_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(
        String(30), server_default="in_progress", nullable=False
    )
    total_questions: Mapped[int] = mapped_column(Integer, server_default="5", nullable=False)
    duration_seconds: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    overall_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    started_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    completed_at: Mapped[Optional[DateTime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    user: Mapped["User"] = relationship("User", back_populates="sessions")
    responses: Mapped[List["SessionResponse"]] = relationship(
        "SessionResponse", back_populates="session", cascade="all, delete-orphan",
        order_by="SessionResponse.question_order",
    )
    feedback_report: Mapped[Optional["FeedbackReport"]] = relationship(
        "FeedbackReport", back_populates="session", cascade="all, delete-orphan",
        uselist=False,
    )
    benchmark_score: Mapped[Optional["BenchmarkScore"]] = relationship(
        "BenchmarkScore", back_populates="session", cascade="all, delete-orphan",
        uselist=False,
    )
