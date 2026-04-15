from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserResponse, UpdateProfileRequest
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/v1/users", tags=["users"])


def _success(data: dict, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


@router.get("/profile")
async def get_profile(current_user: User = Depends(get_current_user)):
    return _success(UserResponse.model_validate(current_user).model_dump())


@router.put("/profile")
async def update_profile(
    body: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if body.full_name is not None:
        current_user.full_name = body.full_name
    if body.target_role is not None:
        current_user.target_role = body.target_role
    if body.target_company is not None:
        current_user.target_company = body.target_company
    if body.interview_date is not None:
        current_user.interview_date = body.interview_date
    if body.is_hired is not None:
        current_user.is_hired = body.is_hired
    if body.hired_company is not None:
        current_user.hired_company = body.hired_company

    await db.commit()
    await db.refresh(current_user)
    return _success(
        UserResponse.model_validate(current_user).model_dump(),
        "Profile updated",
    )
