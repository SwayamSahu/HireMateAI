from fastapi import APIRouter, Depends, HTTPException, Response, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import date

from app.database import get_db
from app.models.user import User
from app.models.referral import Referral
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, RefreshResponse
from app.schemas.user import UserResponse
from app.utils.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    decode_token, generate_referral_code,
)
from app.dependencies import get_current_user
from app.config import settings

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _success(data: dict, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


@router.post("/register", status_code=201)
async def register(
    body: RegisterRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    # Check email uniqueness
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail={"code": "EMAIL_TAKEN", "message": "Email already registered"},
        )

    # Build interview_date
    interview_date = None
    if body.interview_date:
        try:
            interview_date = date.fromisoformat(body.interview_date)
        except ValueError:
            pass

    # Resolve referrer
    referrer: User | None = None
    if body.referral_code:
        ref_result = await db.execute(
            select(User).where(User.referral_code == body.referral_code.upper())
        )
        referrer = ref_result.scalar_one_or_none()

    user = User(
        email=body.email,
        hashed_password=hash_password(body.password),
        full_name=body.full_name,
        target_role=body.target_role,
        target_company=body.target_company,
        interview_date=interview_date,
        referral_code=generate_referral_code(),
        referred_by=referrer.id if referrer else None,
    )
    db.add(user)
    await db.flush()  # get user.id

    # Handle referral reward
    if referrer:
        referral = Referral(
            referrer_id=referrer.id,
            referred_email=body.email,
            referred_user_id=user.id,
            status="signed_up",
        )
        db.add(referral)
        # Reward: subtract 2 from sessions_used (floor 0)
        referrer.sessions_used = max(0, referrer.sessions_used - 2)

    await db.commit()
    await db.refresh(user)

    access_token = create_access_token({"sub": str(user.id)})
    refresh_token = create_refresh_token({"sub": str(user.id)})

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        secure=settings.ENVIRONMENT == "production",
    )

    return _success(
        {
            "access_token": access_token,
            "token_type": "bearer",
            "user": UserResponse.model_validate(user).model_dump(),
        },
        "Registration successful",
    )


@router.post("/login")
async def login(
    body: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.email == body.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=401,
            detail={"code": "INVALID_CREDENTIALS", "message": "Invalid email or password"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=401,
            detail={"code": "ACCOUNT_DISABLED", "message": "Account is disabled"},
        )

    access_token = create_access_token({"sub": str(user.id)})
    refresh_token = create_refresh_token({"sub": str(user.id)})

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        secure=settings.ENVIRONMENT == "production",
    )

    return _success(
        {
            "access_token": access_token,
            "token_type": "bearer",
            "user": UserResponse.model_validate(user).model_dump(),
        },
        "Login successful",
    )


@router.post("/refresh")
async def refresh_token(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(
            status_code=401,
            detail={"code": "NO_REFRESH_TOKEN", "message": "No refresh token"},
        )

    payload = decode_token(token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=401,
            detail={"code": "INVALID_REFRESH_TOKEN", "message": "Invalid refresh token"},
        )

    import uuid as _uuid
    try:
        uid = _uuid.UUID(payload["sub"])
    except (ValueError, KeyError):
        raise HTTPException(status_code=401, detail={"code": "INVALID_TOKEN", "message": "Invalid token"})

    result = await db.execute(select(User).where(User.id == uid))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail={"code": "USER_NOT_FOUND", "message": "User not found"})

    access_token = create_access_token({"sub": str(user.id)})
    return _success({"access_token": access_token, "token_type": "bearer"})


@router.post("/logout", status_code=204)
async def logout(response: Response):
    response.delete_cookie("refresh_token")
    return None


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return _success(UserResponse.model_validate(current_user).model_dump())
