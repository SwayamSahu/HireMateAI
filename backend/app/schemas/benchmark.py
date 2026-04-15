from pydantic import BaseModel
from typing import Optional, List
from datetime import date
import uuid


class BenchmarkScoreOut(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    role: Optional[str]
    overall_score: Optional[float]
    percentile: Optional[float]
    peer_count: Optional[int]
    snapshot_date: date

    model_config = {"from_attributes": True}


class PercentileResponse(BaseModel):
    role: str
    percentile: float
    overall_score: Optional[float]
    peer_count: int


class LeaderboardEntry(BaseModel):
    rank: int
    display_name: str
    overall_score: float
    is_current_user: bool = False


class BenchmarkHistoryResponse(BaseModel):
    scores: List[BenchmarkScoreOut]
    latest_percentile: Optional[float]
    latest_score: Optional[float]
