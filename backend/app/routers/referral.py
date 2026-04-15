from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional

from app.database import get_db
from app.models.user import User
from app.models.referral import Referral
from app.dependencies import get_current_user
from app.config import settings
from app.services.referral_service import get_referral_stats
from app.utils.pagination import paginate, get_offset

router = APIRouter(prefix="/api/v1/referral", tags=["referral"])


def _success(data, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


class InviteRequest(BaseModel):
    email: Optional[str] = None


@router.get("/stats")
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stats = await get_referral_stats(db, current_user)
    stats["referral_link"] = f"{settings.FRONTEND_URL}/register?ref={current_user.referral_code}"
    return _success(stats)


@router.get("/list")
async def list_referrals(
    page: int = 1,
    page_size: int = 10,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    offset = get_offset(page, page_size)
    count_result = await db.execute(
        select(func.count(Referral.id)).where(Referral.referrer_id == current_user.id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(Referral)
        .where(Referral.referrer_id == current_user.id)
        .order_by(Referral.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    referrals = result.scalars().all()

    items = [
        {
            "id": str(r.id),
            "referred_email": r.referred_email,
            "status": r.status,
            "reward_granted": r.reward_granted,
            "created_at": r.created_at.isoformat(),
        }
        for r in referrals
    ]
    return {
        "success": True,
        "data": items,
        "pagination": paginate(total, page, page_size).model_dump(),
    }


@router.post("/invite")
async def log_invite(
    body: InviteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    referral = Referral(
        referrer_id=current_user.id,
        referred_email=body.email,
        status="pending",
    )
    db.add(referral)
    await db.commit()
    return _success(
        {
            "message": "Invite logged",
            "referral_link": f"{settings.FRONTEND_URL}/register?ref={current_user.referral_code}",
        }
    )
