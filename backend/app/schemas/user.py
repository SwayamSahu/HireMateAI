from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import date, datetime
import uuid


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: Optional[str]
    target_role: Optional[str]
    target_company: Optional[str]
    interview_date: Optional[date]
    plan: str
    sessions_used: int
    referral_code: str
    is_hired: bool
    hired_company: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    target_role: Optional[str] = None
    target_company: Optional[str] = None
    interview_date: Optional[date] = None
    is_hired: Optional[bool] = None
    hired_company: Optional[str] = None
