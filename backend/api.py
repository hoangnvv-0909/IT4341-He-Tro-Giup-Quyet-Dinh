"""Web API + giao diện. Chạy: python -m uvicorn backend.api:app"""
from __future__ import annotations

from functools import lru_cache
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, model_validator

from . import db
from .recommend import CODES, PAIRS, Buyer, Place, load_config, most_inconsistent_pair, recommend, weights_from_pairs

app = FastAPI(title="HP-DSS")


@lru_cache(maxsize=1)
def _data():
    return db.load(), load_config("params.json"), load_config("rules.json")


class PlaceIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    kind: Literal["work", "school"]
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    days_per_week: int = Field(ge=1, le=7)
    max_km: float | None = Field(default=None, gt=0, le=100)


class Request(BaseModel):
    budget_vnd: int = Field(gt=0, le=10**12)
    monthly_expense_vnd: int = Field(ge=0, le=10**10)
    places: list[PlaceIn] = Field(min_length=1, max_length=8)
    min_bedrooms: int = Field(ge=0, le=10)
    ideal_size_m2: float = Field(gt=0, le=1000)
    min_legal_level: int = Field(ge=1, le=5)
    area_ids: list[int] = Field(min_length=1)
    zone_only: bool = True
    importance: dict[str, Annotated[float, Field(ge=0, le=9)]] | None = None
    pairs: list[Annotated[float, Field(ge=1 / 9 - 1e-9, le=9)]] | None = Field(
        default=None, min_length=len(PAIRS), max_length=len(PAIRS))

    @model_validator(mode="after")
    def _weights(self):
        if (self.importance is None) == (self.pairs is None):
            raise ValueError("Cần đúng một trong hai: importance hoặc pairs")
        if self.importance is not None:
            if set(self.importance) != set(CODES):
                raise ValueError(f"importance phải có đủ {', '.join(CODES)}")
            if sum(self.importance.values()) == 0:
                raise ValueError("Cần ít nhất một tiêu chí có mức quan trọng lớn hơn 0")
        return self


@app.get("/api/meta")
def meta():
    tables, params, _ = _data()
    return {**{k: t.to_dict("records") for k, t in tables.items()},
            "params": params, "pairs": [[CODES[i], CODES[j]] for i, j in PAIRS]}


@app.post("/api/recommend")
def post_recommend(req: Request):
    tables, params, rules = _data()
    if unknown := set(req.area_ids) - set(tables["areas"]["id"]):
        raise HTTPException(422, f"Khu vực không tồn tại: {sorted(unknown)}")
    if req.pairs is not None:
        w, cr = weights_from_pairs(req.pairs)
    else:
        w, cr = [req.importance[c] for c in CODES], None
    data = req.model_dump(exclude={"importance", "pairs", "places", "area_ids"})
    buyer = Buyer(**data, area_ids=tuple(req.area_ids), places=tuple(Place(**p.model_dump()) for p in req.places))
    out = recommend(tables, buyer, w, params, rules, cr)
    # chỉ số trong meta.pairs của câu nên xem lại, None khi các so sánh đủ nhất quán
    out["inconsistent_pair"] = (most_inconsistent_pair(req.pairs, w)
                                if cr is not None and cr >= params["cr_threshold"] else None)
    return out


app.mount("/", StaticFiles(directory=db.ROOT / "web", html=True), name="web")
