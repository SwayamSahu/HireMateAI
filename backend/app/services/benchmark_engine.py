from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.models.benchmark import BenchmarkScore
import uuid


async def calculate_and_save_percentile(
    db: AsyncSession,
    user_id: uuid.UUID,
    session_id: uuid.UUID,
    role: str,
    overall_score: float,
) -> BenchmarkScore:
    """
    Calculate the user's percentile among peers who completed sessions
    for the same role in the last 30 days, then save a BenchmarkScore record.
    """
    result = await db.execute(
        text("""
            SELECT
                ROUND(
                    (COUNT(*) FILTER (WHERE overall_score < :score) * 100.0
                     / NULLIF(COUNT(*), 0)),
                    1
                ) AS percentile,
                COUNT(*) AS peer_count
            FROM benchmark_scores
            WHERE role = :role
            AND snapshot_date >= CURRENT_DATE - INTERVAL '30 days'
        """),
        {"score": overall_score, "role": role},
    )
    row = result.fetchone()

    percentile = float(row.percentile) if row and row.percentile is not None else 50.0
    peer_count = int(row.peer_count) if row and row.peer_count else 0

    # Default to 50.0 when no peers yet
    if peer_count == 0:
        percentile = 50.0

    benchmark = BenchmarkScore(
        user_id=user_id,
        session_id=session_id,
        role=role,
        overall_score=overall_score,
        percentile=percentile,
        peer_count=peer_count,
    )
    db.add(benchmark)
    await db.commit()
    await db.refresh(benchmark)
    return benchmark
