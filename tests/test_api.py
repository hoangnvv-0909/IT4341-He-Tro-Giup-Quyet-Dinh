import pytest
from fastapi.testclient import TestClient

from backend.api import app

client = TestClient(app)
PLACE = dict(name="Cơ quan", kind="work", lat=21.0285, lon=105.8542, days_per_week=5)
BODY = dict(budget_vnd=5_000_000_000, monthly_expense_vnd=20_000_000, places=[PLACE],
            min_bedrooms=2, ideal_size_m2=70, min_legal_level=3, area_ids=list(range(1, 11)))
IMP = dict(c1=9, c2=6, c3=5, c4=8, c5=4, c6=4)


def post(**kw):
    return client.post("/api/recommend", json={**BODY, **kw})


def test_meta_and_page():
    m = client.get("/api/meta").json()
    assert len(m["apartments"]) == 150 and len(m["pairs"]) == 15
    assert 'id="root"' in client.get("/").text


def test_recommend_both_weight_modes():
    r = post(importance=IMP).json()
    assert r["ranked"] and r["consistency_ratio"] is None
    r = post(pairs=[1] * 15).json()
    assert r["ranked"] and r["consistency_ratio"] < .1 and r["inconsistent_pair"] is None


def test_inconsistent_pair_is_reported():
    r = post(pairs=[3, 3, 1, 5, 1 / 7, 1, 1 / 3, 3, 3, 1 / 3, 3, 3, 5, 5, 1]).json()
    assert r["consistency_ratio"] >= .1 and r["inconsistent_pair"] == 4
    assert post(importance=IMP).json()["inconsistent_pair"] is None


@pytest.mark.parametrize("bad", [
    {}, {"importance": dict.fromkeys(IMP, 0)}, {"importance": {"c1": 1}}, {"importance": IMP, "pairs": [1] * 15},
    {"pairs": [1] * 14}, {"pairs": [0] * 15}, {"importance": IMP, "area_ids": []},
    {"importance": IMP, "places": []}, {"importance": IMP, "places": [PLACE] * 9},
    {"importance": IMP, "places": [{**PLACE, "days_per_week": 0}]}, {"importance": IMP, "places": [{**PLACE, "kind": "gym"}]},
    {"importance": IMP, "places": [{**PLACE, "max_km": 0}]},
    {"importance": IMP, "area_ids": [99]}, {"importance": IMP, "budget_vnd": 0}])
def test_bad_input_rejected(bad):
    assert post(**bad).status_code == 422
