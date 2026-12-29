"""Luồng gợi ý căn hộ: F1 hội -> chuẩn hóa -> F2 trội -> F3 trọng số -> F4 WSM/TOPSIS -> F5 luật cảnh báo."""
from __future__ import annotations

import json
import operator
from dataclasses import dataclass

import numpy as np
import pandas as pd

from . import mcdm
from .db import ROOT

CODES = ["c1", "c2", "c3", "c4", "c5", "c6"]
# 15 cặp so sánh AHP theo thứ tự (c1,c2), (c1,c3), ..., (c5,c6)
PAIRS = [(i, j) for i in range(len(CODES)) for j in range(i + 1, len(CODES))]
_KIND = {"cost": mcdm.COST, "benefit": mcdm.BENEFIT, "ordinal": mcdm.BENEFIT, "target": mcdm.NONMONO}
_OPS = {"<": operator.lt, "<=": operator.le, ">": operator.gt, ">=": operator.ge, "==": operator.eq}


@dataclass(frozen=True)
class Place:
    """Một nơi người mua (hoặc người nhà) phải đi tới thường xuyên."""
    name: str
    kind: str  # work | school
    lat: float
    lon: float
    days_per_week: int
    max_km: float | None = None  # bán kính mong muốn; None = không giới hạn


@dataclass(frozen=True)
class Buyer:
    budget_vnd: int
    monthly_expense_vnd: int
    places: tuple[Place, ...]
    min_bedrooms: int
    ideal_size_m2: float
    min_legal_level: int
    area_ids: tuple[int, ...]
    zone_only: bool = True  # R6: chỉ giữ căn trong vùng giao tốt nhất


def load_config(name: str):
    return json.loads((ROOT / "config" / name).read_text(encoding="utf-8"))


def haversine_km(lat1, lon1, lat2, lon2):
    lat1, lon1, lat2, lon2 = (np.radians(np.asarray(v, dtype=float)) for v in (lat1, lon1, lat2, lon2))
    a = np.sin((lat2 - lat1) / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371.0 * np.arcsin(np.sqrt(a))


def place_distances(apartments: pd.DataFrame, places: tuple[Place, ...], params: dict) -> np.ndarray:
    """Ma trận (số căn x số địa điểm) khoảng cách ước tính, km."""
    return np.column_stack([haversine_km(apartments["lat"], apartments["lon"], p.lat, p.lon)
                            for p in places]) * params["road_factor"]


def features(apartments: pd.DataFrame, amenities: pd.DataFrame, buyer: Buyer, params: dict,
             dist: np.ndarray) -> pd.DataFrame:
    """Giá trị gốc c1..c6 của từng căn, theo đúng người mua. `dist` lấy từ place_distances."""
    # c2: trung bình theo số ngày đi mỗi tuần, tức tỷ lệ với tổng quãng đường đi lại cả tuần
    km = np.average(dist, axis=1, weights=[p.days_per_week for p in buyer.places])
    lat, lon = (apartments[c].to_numpy()[:, None] for c in ("lat", "lon"))
    near = haversine_km(lat, lon, amenities["lat"].to_numpy()[None, :], amenities["lon"].to_numpy()[None, :])
    return pd.DataFrame({
        "c1": apartments["price_vnd"].astype(float),
        "c2": np.maximum(km, params["min_distance_km"]),  # chặn dưới để 1/x không lấn át
        "c3": apartments["size_m2"].astype(float),
        "c4": apartments["legal_level"].astype(float),
        "c5": apartments["security_level"].astype(float),
        "c6": (near <= params["amenity_radius_km"]).sum(axis=1).astype(float),
    }, index=apartments.index)


def _ty(vnd: float) -> str:
    return f"{vnd / 1e9:.2f}".replace(".", ",") + " tỷ"


def violations(apartments: pd.DataFrame, total_cost: pd.Series, buyer: Buyer, params: dict) -> dict[str, list]:
    """F1: với mỗi ràng buộc, (mask vi phạm, hàm mô tả lý do)."""
    legal = params["legal_levels"]
    return {
        "R1": [total_cost > buyer.budget_vnd,
               lambda r: f"Tổng chi {_ty(total_cost[r.name])} vượt ngân sách {_ty(buyer.budget_vnd)}"],
        "R3": [apartments["bedrooms"] < buyer.min_bedrooms,
               lambda r: f"Có {r['bedrooms']} phòng ngủ, cần ít nhất {buyer.min_bedrooms}"],
        "R4": [apartments["legal_level"] < buyer.min_legal_level,
               lambda r: f"Pháp lý chưa đạt: {legal[str(r['legal_level'])]}"],
        "R5": [~apartments["area_id"].isin(buyer.area_ids),
               lambda r: f"{r['area_name']} không nằm trong khu vực bạn chọn"],
    }


def zone(dist: np.ndarray, places: tuple[Place, ...], base_ok: np.ndarray) -> dict:
    """Vùng giao tốt nhất: số vòng tròn nhiều nhất mà một căn đạt các ràng buộc khác nằm trong.

    Mức `best` lấy từ chính các căn trong `base_ok`, nên lọc theo nó không bao giờ làm rỗng tập khả thi.
    """
    limit = np.array([np.inf if p.max_km is None else p.max_km for p in places])
    circle = np.isfinite(limit)
    inside = dist <= limit
    hits = (inside & circle).sum(axis=1)
    n, any_ok = int(circle.sum()), bool(base_ok.any())
    best = int(hits[base_ok].max()) if any_ok else 0
    # nới đều mọi vòng thêm bao nhiêu km thì có ít nhất một căn nằm trong tất cả
    excess = np.maximum(dist - limit, 0).max(axis=1)
    return {"inside": inside, "hits": hits, "circles": n, "best": best,
            "expand_km": float(excess[base_ok].min()) if any_ok else None}


def _zone_reason(dist_row, z: dict, i: int, places: tuple[Place, ...]) -> str:
    far = [f"{p.name} {d:.1f} km (muốn {p.max_km:g} km)".replace(".", ",")
           for p, d, ok in zip(places, dist_row, z["inside"][i]) if not ok]
    return f"Nằm trong {z['hits'][i]}/{z['circles']} vòng, căn tốt nhất đạt {z['best']}. Quá xa: {'; '.join(far)}"


def weights_from_pairs(values) -> tuple[np.ndarray, float]:
    """F3 (AHP): 15 giá trị so sánh cặp -> trọng số và CR."""
    Q = np.ones((len(CODES), len(CODES)))
    for (i, j), v in zip(PAIRS, values, strict=True):
        Q[i, j], Q[j, i] = v, 1 / v
    w, cr = mcdm.ahp_weights(Q)
    return w, max(0.0, float(cr))


def most_inconsistent_pair(values, w) -> int:
    """Chỉ số (theo PAIRS) của câu trả lời lệch nhất so với tỷ lệ w_i/w_j mà AHP suy ra từ cả 15 câu."""
    gap = [abs(np.log(v * w[j] / w[i])) for (i, j), v in zip(PAIRS, values, strict=True)]
    return int(np.argmax(gap))


def warnings_for(facts: dict, rules: list[dict]) -> list[dict]:
    """F5: áp các luật trong config/rules.json lên một căn."""
    out = []
    for r in rules:
        if not _OPS[r["op"]](facts[r["left"]], facts[r["right"]] * r.get("factor", 1)):
            continue
        ex = r.get("unless")
        if ex and _OPS[ex["op"]](facts[ex["left"]], ex["value"]):
            continue
        out.append({"code": r["code"], "message": r["message"]})
    return out


def _relax_hint(viol: dict[str, list], total_cost: pd.Series) -> dict:
    """Khi không còn căn nào: nên nới ràng buộc nào?"""
    masks = pd.DataFrame({k: v[0] for k, v in viol.items()})
    count = masks.sum(axis=1)
    unlocked = {k: int((masks[k] & (count == 1)).sum()) for k in masks}
    best = max(unlocked, key=unlocked.get)
    if unlocked[best] == 0:  # phải nới từ hai ràng buộc trở lên
        best = str(masks.sum().idxmax())
    others_ok = ~masks.drop(columns="R1").any(axis=1)
    return {
        "constraint": best,
        "unlocks": unlocked[best],
        "violated": {k: int(masks[k].sum()) for k in masks},
        "min_budget_vnd": int(np.ceil(total_cost[others_ok].min())) if others_ok.any() else None,
    }


def recommend(tables: dict[str, pd.DataFrame], buyer: Buyer, weights, params: dict, rules: list[dict],
              cr: float | None = None) -> dict:
    apts = tables["apartments"]
    kind_of = tables["criteria"].set_index("code")["kind"]
    w = mcdm.normalize_weights(weights)
    total = (apts["price_vnd"] * (1 + params["transaction_fee_rate"])).round()
    dist = place_distances(apts, buyer.places, params)
    raw = features(apts, tables["amenities"], buyer, params, dist)

    # F1
    viol = violations(apts, total, buyer, params)
    bad = pd.concat([v[0] for v in viol.values()], axis=1).any(axis=1)
    base_bad = bad
    z = zone(dist, buyer.places, ~base_bad.to_numpy())
    outside = pd.Series((z["hits"] < z["best"]) & buyer.zone_only, index=apts.index)
    bad = base_bad | outside
    infeasible = []
    for n, (i, row) in enumerate(apts.iterrows()):
        if bad[i]:
            reasons = [{"code": k, "detail": say(row)} for k, (m, say) in viol.items() if m[i]]
            if outside[i]:
                reasons.append({"code": "R6", "detail": _zone_reason(dist[n], z, n, buyer.places)})
            infeasible.append({"id": int(row["id"]), "reasons": reasons})
    out = {
        "weights": dict(zip(CODES, map(float, w))), "consistency_ratio": cr,
        "counts": {"total": len(apts), "feasible": int((~base_bad).sum()),
                   "in_zone": int((~bad).sum()), "ranked": 0},
        "zone": {k: z[k] for k in ("circles", "best", "expand_km")},
        "ranked": [], "dominated": [], "infeasible": infeasible, "agreement": None, "relax": None,
    }
    feas = apts[~bad]
    if feas.empty:
        out["relax"] = _relax_hint(viol, total)
        return out

    # Chuẩn hóa một lần trên tập khả thi, rồi F2
    kinds = [_KIND[kind_of[c]] for c in CODES]
    ideals = [buyer.ideal_size_m2 if k == mcdm.NONMONO else None for k in kinds]
    R = mcdm.normalize_matrix(raw.loc[feas.index, CODES], kinds, ideals, "linear")
    dom = mcdm.dominated_by(R)
    ids = feas["id"].to_numpy()
    out["dominated"] = [{"id": int(ids[i]), "dominated_by": int(ids[d])} for i, d in enumerate(dom) if d >= 0]

    # F4
    keep = np.flatnonzero(dom < 0)
    s, t = mcdm.wsm(R[keep], w), mcdm.topsis(R[keep], w)
    # một căn duy nhất vừa là lý tưởng vừa là tệ nhất, C* = 0/0: quy ước là 1
    c_star = t["C"] if len(keep) > 1 else np.ones(1)
    r_wsm, r_top = mcdm.rank_from_scores(s["D"]), mcdm.rank_from_scores(c_star)
    diff = s["V"] - s["V"].mean(axis=0)  # hơn/kém mức trung bình của các căn được xếp hạng
    for n in np.argsort(r_wsm):
        idx = feas.index[keep[n]]
        order = np.argsort(-diff[n])
        facts = {"remaining_vnd": buyer.budget_vnd - total[idx], "monthly_expense_vnd": buyer.monthly_expense_vnd,
                 "legal_level": int(apts.at[idx, "legal_level"]), "min_legal_level": buyer.min_legal_level}
        out["ranked"].append({
            "id": int(apts.at[idx, "id"]),
            "wsm_score": float(s["D"][n]), "wsm_rank": int(r_wsm[n]),
            "topsis_score": float(c_star[n]), "topsis_rank": int(r_top[n]),
            "total_cost_vnd": int(total[idx]), "remaining_vnd": int(facts["remaining_vnd"]),
            "distances_km": [float(d) for d in dist[apts.index.get_loc(idx)]],  # cùng thứ tự buyer.places
            "inside": [None if p.max_km is None else bool(ok)
                       for p, ok in zip(buyer.places, z["inside"][apts.index.get_loc(idx)])],
            "raw": {c: float(raw.at[idx, c]) for c in CODES},
            "normalized": dict(zip(CODES, map(float, R[keep[n]]))),
            "contributions": dict(zip(CODES, map(float, s["V"][n]))),
            "strengths": [CODES[j] for j in order[:2] if diff[n, j] > 1e-9],
            "weaknesses": [CODES[j] for j in order[::-1][:1] if diff[n, j] < -1e-9],
            "warnings": warnings_for(facts, rules),
        })
    out["counts"]["ranked"] = len(keep)
    if len(keep) > 1:
        out["agreement"] = mcdm.spearman(r_wsm, r_top)
    return out
