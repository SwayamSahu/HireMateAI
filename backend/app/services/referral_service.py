from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.referral import Referral
from app.models.user import User
import uuid


async def get_referral_stats(db: AsyncSession, user: User) -> dict:
    result = await db.execute(
        select(Referral).where(Referral.referrer_id == user.id)
    )
    referrals = result.scalars().all()

    total = len(referrals)
    signed_up = sum(1 for r in referrals if r.status in ("signed_up", "converted"))
    converted = sum(1 for r in referrals if r.status == "converted")
    rewards = sum(1 for r in referrals if r.reward_granted)

    return {
        "referral_code": user.referral_code,
        "total_invited": total,
        "total_signed_up": signed_up,
        "total_converted": converted,
        "rewards_earned": rewards,
    }
