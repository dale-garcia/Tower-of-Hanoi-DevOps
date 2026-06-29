from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.score import Score
from app.schemas import ScoreCreate, ScoreOut, StatsOut, DiskCountStat

router = APIRouter(prefix="/api/scores", tags=["scores"])


@router.post("", response_model=ScoreOut, status_code=201)
@router.post("/", response_model=ScoreOut, status_code=201, include_in_schema=False)
async def submit_score(
    payload: ScoreCreate, db: AsyncSession = Depends(get_db)
) -> Score:
    record = Score(
        name=payload.name,
        disk_count=payload.disk_count,
        moves=payload.moves,
        optimal_moves=payload.optimal_moves,
        time_seconds=payload.time_seconds,
        score=payload.score,
        rank_label=payload.rank_label,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


@router.get("", response_model=list[ScoreOut])
@router.get("/", response_model=list[ScoreOut], include_in_schema=False)
async def list_scores(
    disk_count: Optional[int] = Query(default=None, ge=3, le=64),
    db: AsyncSession = Depends(get_db),
) -> list[Score]:
    stmt = select(Score).order_by(Score.score.desc()).limit(20)
    if disk_count is not None:
        stmt = stmt.where(Score.disk_count == disk_count)
    result = await db.execute(stmt)
    return list(result.scalars().all())


@router.get("/stats", response_model=StatsOut)
async def score_stats(db: AsyncSession = Depends(get_db)) -> StatsOut:
    total_games_stmt = select(func.count(Score.id))
    total_games = (await db.execute(total_games_stmt)).scalar() or 0

    highest_stmt = select(func.max(Score.score))
    highest_score = (await db.execute(highest_stmt)).scalar() or 0

    by_disk_stmt = (
        select(
            Score.disk_count,
            func.count(Score.id),
            func.avg(Score.score),
        )
        .group_by(Score.disk_count)
        .order_by(Score.disk_count)
    )
    rows = (await db.execute(by_disk_stmt)).all()
    by_disk_count = [
        DiskCountStat(
            disk_count=row[0],
            games_played=row[1],
            average_score=round(float(row[2]), 2) if row[2] is not None else 0.0,
        )
        for row in rows
    ]

    return StatsOut(
        total_games=total_games,
        highest_score=highest_score,
        by_disk_count=by_disk_count,
    )
