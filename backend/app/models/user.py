from typing import Optional, List
from sqlalchemy import (
    Boolean, Date, DateTime, ForeignKey, Integer, String, text
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import uuid


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    target_role: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    target_company: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    interview_date: Mapped[Optional[Date]] = mapped_column(Date, nullable=True)
    plan: Mapped[str] = mapped_column(String(20), server_default="free", nullable=False)
    sessions_used: Mapped[int] = mapped_column(Integer, server_default="0", nullable=False)
    referral_code: Mapped[str] = mapped_column(
        String(20), unique=True, nullable=False, index=True
    )
    referred_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    is_hired: Mapped[bool] = mapped_column(Boolean, server_default="false", nullable=False)
    hired_company: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, server_default="true", nullable=False)
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        onupdate=text("now()"),
        nullable=False,
    )

    sessions: Mapped[List["InterviewSession"]] = relationship(
        "InterviewSession", back_populates="user", cascade="all, delete-orphan"
    )
    benchmark_scores: Mapped[List["BenchmarkScore"]] = relationship(
        "BenchmarkScore", back_populates="user", cascade="all, delete-orphan",
        foreign_keys="BenchmarkScore.user_id",
    )
    referrals_sent: Mapped[List["Referral"]] = relationship(
        "Referral", back_populates="referrer", foreign_keys="Referral.referrer_id"
    )
