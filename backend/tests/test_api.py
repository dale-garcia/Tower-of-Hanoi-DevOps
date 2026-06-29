import pytest


@pytest.mark.asyncio
async def test_health(client):
    response = await client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert "timestamp" in body


@pytest.mark.asyncio
async def test_submit_score(client):
    payload = {
        "name": "DALE",
        "disk_count": 5,
        "moves": 31,
        "optimal_moves": 31,
        "time_seconds": 42,
        "score": 9500,
        "rank_label": "LEGENDARY",
    }
    response = await client.post("/api/scores", json=payload)
    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "DALE"
    assert body["disk_count"] == 5
    assert body["score"] == 9500
    assert body["id"] is not None


@pytest.mark.asyncio
async def test_get_scores(client):
    payload = {
        "name": "ACE",
        "disk_count": 5,
        "moves": 31,
        "optimal_moves": 31,
        "time_seconds": 20,
        "score": 9999,
        "rank_label": "LEGENDARY",
    }
    await client.post("/api/scores", json=payload)

    response = await client.get("/api/scores")
    assert response.status_code == 200
    body = response.json()
    assert isinstance(body, list)
    assert len(body) >= 1
    assert body[0]["name"] == "ACE"


@pytest.mark.asyncio
async def test_get_scores_filtered_by_disk_count(client):
    payload = {
        "name": "SEVEN",
        "disk_count": 7,
        "moves": 200,
        "optimal_moves": 127,
        "time_seconds": 90,
        "score": 5000,
        "rank_label": "SKILLED",
    }
    await client.post("/api/scores", json=payload)

    response = await client.get("/api/scores?disk_count=7")
    assert response.status_code == 200
    body = response.json()
    assert all(row["disk_count"] == 7 for row in body)


@pytest.mark.asyncio
async def test_stats_endpoint(client):
    payload = {
        "name": "STATS",
        "disk_count": 3,
        "moves": 7,
        "optimal_moves": 7,
        "time_seconds": 10,
        "score": 10000,
        "rank_label": "LEGENDARY",
    }
    await client.post("/api/scores", json=payload)

    response = await client.get("/api/scores/stats")
    assert response.status_code == 200
    body = response.json()
    assert body["total_games"] >= 1
    assert body["highest_score"] >= 10000 - 1
