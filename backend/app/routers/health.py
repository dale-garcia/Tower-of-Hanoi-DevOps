from datetime import datetime, timezone

from fastapi import APIRouter

from app.schemas import HealthOut

router = APIRouter()


@router.get("/health", response_model=HealthOut)
async def health() -> HealthOut:
    return HealthOut(
        status="ok",
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
