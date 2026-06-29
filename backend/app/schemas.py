from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class ScoreCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=32)
    disk_count: int = Field(..., ge=3, le=64)
    moves: int = Field(..., ge=1)
    optimal_moves: int = Field(..., ge=1)
    time_seconds: int = Field(..., ge=0)
    score: int = Field(..., ge=0, le=100000)
    rank_label: str = Field(..., max_length=16)

    @field_validator("rank_label")
    @classmethod
    def validate_rank_label(cls, v: str) -> str:
        allowed = {"LEGENDARY", "EXPERT", "SKILLED", "APPRENTICE"}
        if v not in allowed:
            raise ValueError(f"rank_label must be one of {allowed}")
        return v

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("name must not be blank")
        return cleaned


class ScoreOut(BaseModel):
    id: int
    name: str
    disk_count: int
    moves: int
    optimal_moves: int
    time_seconds: int
    score: int
    rank_label: str
    created_at: datetime

    model_config = {"from_attributes": True}


class DiskCountStat(BaseModel):
    disk_count: int
    games_played: int
    average_score: float


class StatsOut(BaseModel):
    total_games: int
    highest_score: int
    by_disk_count: list[DiskCountStat]


class HealthOut(BaseModel):
    status: str
    timestamp: str
