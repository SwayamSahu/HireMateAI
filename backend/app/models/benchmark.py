from typing import Optional
from sqlalchemy import Date, Float, ForeignKey, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import uuid


class BenchmarkScore(Base):
    __tablename__ = "benchmark_scores"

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
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("interview_sessions.id", ondelete="CASCADE"),
        nullable=False,
    )
    role: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    overall_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    percentile: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    peer_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    snapshot_date: Mapped[Date] = mapped_column(
        Date, server_default=text("CURRENT_DATE"), nullable=False
    )

    user: Mapped["User"] = relationship(
        "User", back_populates="benchmark_scores", foreign_keys=[user_id]
    )
    session: Mapped["InterviewSession"] = relationship(
        "InterviewSession", back_populates="benchmark_score"
    )
