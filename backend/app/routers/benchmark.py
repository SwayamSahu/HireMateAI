from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text, desc
import uuid

from app.database import get_db
from app.models.user import User
from app.models.benchmark import BenchmarkScore
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/v1/benchmark", tags=["benchmark"])


def _success(data, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


@router.get("/me")
async def get_my_benchmark_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(BenchmarkScore)
        .where(BenchmarkScore.user_id == current_user.id)
        .order_by(BenchmarkScore.snapshot_date.desc())
        .limit(20)
    )
    scores = result.scalars().all()

    items = [
        {
            "id": str(s.id),
            "session_id": str(s.session_id),
            "role": s.role,
            "overall_score": s.overall_score,
            "percentile": s.percentile,
            "peer_count": s.peer_count,
            "snapshot_date": s.snapshot_date.isoformat() if s.snapshot_date else None,
        }
        for s in scores
    ]

    latest_percentile = scores[0].percentile if scores else None
    latest_score = scores[0].overall_score if scores else None

    return _success({
        "scores": items,
        "latest_percentile": latest_percentile,
        "latest_score": latest_score,
    })


@router.get("/percentile")
async def get_my_percentile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    role = current_user.target_role or "product_manager"

    result = await db.execute(
        select(BenchmarkScore)
        .where(
            BenchmarkScore.user_id == current_user.id,
            BenchmarkScore.role == role,
        )
        .order_by(BenchmarkScore.snapshot_date.desc())
        .limit(1)
    )
    latest = result.scalar_one_or_none()

    if not latest:
        return _success({
            "role": role,
            "percentile": 50.0,
            "overall_score": None,
            "peer_count": 0,
        })

    return _success({
        "role": role,
        "percentile": latest.percentile,
        "overall_score": latest.overall_score,
        "peer_count": latest.peer_count or 0,
    })


@router.get("/leaderboard")
async def get_leaderboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    role = current_user.target_role or "product_manager"

    result = await db.execute(
        text("""
            SELECT bs.user_id, u.full_name, u.email,
                   MAX(bs.overall_score) as best_score
            FROM benchmark_scores bs
            JOIN users u ON bs.user_id = u.id
            WHERE bs.role = :role
              AND bs.snapshot_date >= CURRENT_DATE - INTERVAL '30 days'
            GROUP BY bs.user_id, u.full_name, u.email
            ORDER BY best_score DESC
            LIMIT 10
        """),
        {"role": role},
    )
    rows = result.fetchall()

    leaderboard = []
    for i, row in enumerate(rows):
        name = row.full_name or row.email.split("@")[0]
        parts = name.strip().split()
        if len(parts) >= 2:
            display_name = f"{parts[0]} {parts[-1][0]}."
        else:
            display_name = parts[0] if parts else "User"

        leaderboard.append({
            "rank": i + 1,
            "display_name": display_name,
            "overall_score": round(row.best_score, 1),
            "is_current_user": str(row.user_id) == str(current_user.id),
        })

    return _success({"role": role, "leaderboard": leaderboard})
