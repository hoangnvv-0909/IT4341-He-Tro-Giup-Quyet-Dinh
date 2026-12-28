"""Quy trình xếp hạng nhà: lọc cứng (hội) -> chuẩn hóa -> TOPSIS & PROMETHEE II -> độ nhạy."""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from . import mcdm

BENEFIT, COST, NONMONO = mcdm.BENEFIT, mcdm.COST, mcdm.NONMONO


@dataclass(frozen=True)
class Criterion:
    col: str
    label: str
    kind: str
    default_importance: int  # thang 1-9 (AHP)
    help: str = ""


CRITERIA = [
    Criterion("gia_ty", "Giá (tỷ đồng)", COST, 9, "Thấp thì tốt"),
    Criterion("dien_tich_m2", "Diện tích (m²)", BENEFIT, 6, "Cao thì tốt"),
    Criterion("khoang_cach_km", "Khoảng cách tới trung tâm (km)", COST, 5, "Gần thì tốt"),
    Criterion("phap_ly", "Pháp lý (1-5)", BENEFIT, 8, "5 = sổ đỏ chính chủ"),
    Criterion("tien_ich", "Tiện ích xung quanh (1-10)", BENEFIT, 5, "Trường, chợ, y tế..."),
    Criterion("so_phong_ngu", "Số phòng ngủ", NONMONO, 4, "Gần số phòng lý tưởng thì tốt"),
    Criterion("tuoi_nha_nam", "Tuổi nhà (năm)", COST, 3, "Mới thì tốt"),
    Criterion("muc_ngap", "Mức ngập úng (1-5)", COST, 4, "Thấp thì tốt"),
]
COL = {c.col: c for c in CRITERIA}


def _prepare_matrix(df: pd.DataFrame, cols: list[str]) -> np.ndarray:
    X = df[cols].to_numpy(dtype=float).copy()
    for j, c in enumerate(cols):
        if COL[c].kind == COST and X[:, j].min() <= 0:  # 1/x cần dương (vd nhà mới xây tuổi = 0)
            X[:, j] += 1 - X[:, j].min()
    return X


def hard_filter(df: pd.DataFrame, max_price=None, min_area=None, max_distance=None,
                min_legal=None, max_flood=None, districts=None) -> pd.Series:
    """Phương pháp HỘI: giữ phương án thỏa mọi ngưỡng cứng."""
    ok = pd.Series(True, index=df.index)
    if max_price is not None:
        ok &= df["gia_ty"] <= max_price
    if min_area is not None:
        ok &= df["dien_tich_m2"] >= min_area
    if max_distance is not None:
        ok &= df["khoang_cach_km"] <= max_distance
    if min_legal is not None:
        ok &= df["phap_ly"] >= min_legal
    if max_flood is not None:
        ok &= df["muc_ngap"] <= max_flood
    if districts:
        ok &= df["quan"].isin(districts)
    return ok


# Mặc định chuẩn hóa tuyến tính (x/max). Chuẩn hóa vector làm các cột lợi ích/giá chỉ còn độ phân tán ~0.03-0.09
# trong khi cột không đơn điệu (exp) phân tán ~0.29, khiến "số phòng ngủ" lấn át TOPSIS bất kể trọng số.

# PROMETHEE dùng ưa thích tuyến tính (V-shape) với p = 30% miền giá trị mỗi tiêu chuẩn.
# Tiêu chuẩn 'thông thường' của slide coi mọi chênh lệch > 0 là ưa thích hoàn toàn, quá nhạy với nhiễu nhỏ.
PROMETHEE_P_FRAC = 0.3


def _score(df: pd.DataFrame, weights: dict[str, float], ideal_bedrooms: float, method: str):
    cols = [c for c in weights if weights[c] > 0]
    X = _prepare_matrix(df, cols)
    kinds = [COL[c].kind for c in cols]
    ideals = [ideal_bedrooms if k == NONMONO else None for k in kinds]
    R = mcdm.normalize_matrix(X, kinds, ideals, method)
    w = np.array([weights[c] for c in cols], dtype=float)
    return cols, R, w


def rank_houses(df: pd.DataFrame, weights: dict[str, float], ideal_bedrooms: float = 2,
                method: str = "linear") -> pd.DataFrame:
    """Trả về bản sao df kèm TOPSIS (C*), PROMETHEE (phi) và thứ hạng của từng phương pháp."""
    if len(df) == 0 or not any(v > 0 for v in weights.values()):
        return df.assign(topsis=np.nan, promethee=np.nan, rank_topsis=0, rank_promethee=0)
    _, R, w = _score(df, weights, ideal_bedrooms, method)
    t = mcdm.topsis(R, w)
    p = mcdm.promethee2(R, w, p_frac=PROMETHEE_P_FRAC)
    out = df.copy()
    out["topsis"] = t["C"]
    out["promethee"] = p["phi"]
    out["rank_topsis"] = mcdm.rank_from_scores(t["C"])
    out["rank_promethee"] = mcdm.rank_from_scores(p["phi"])
    return out


def contributions(df: pd.DataFrame, weights: dict[str, float], ideal_bedrooms: float = 2,
                  method: str = "linear") -> pd.DataFrame:
    """Giá trị chuẩn hóa có trọng số v_ij của từng căn theo từng tiêu chí (dùng để giải thích)."""
    cols, R, w = _score(df, weights, ideal_bedrooms, method)
    return pd.DataFrame(R * mcdm.normalize_weights(w), index=df.index, columns=cols)


def explain(contrib: pd.DataFrame, idx, top: int = 3) -> list[str]:
    """Giải thích: tiêu chí đóng góp lớn nhất và nhỏ nhất của một căn so với trung bình các căn khác."""
    if contrib is None or len(contrib) < 2:
        return []
    diff = contrib.loc[idx] - contrib.drop(index=idx).mean()
    best = diff.sort_values(ascending=False).head(top)
    worst = diff.sort_values().head(1)
    lines = [f"Điểm mạnh: {COL[c].label}" for c, v in best.items() if v > 0]
    lines += [f"Điểm yếu: {COL[c].label}" for c, v in worst.items() if v < 0]
    return lines


def sensitivity(df: pd.DataFrame, weights: dict[str, float], target: str, ideal_bedrooms: float = 2,
                steps: int = 11, score: str = "topsis") -> pd.DataFrame:
    """Đổi trọng số của tiêu chí `target` từ 0 -> 1 (các tiêu chí khác giữ tỷ lệ), ghi lại thứ hạng.

    Trả về DataFrame (steps x m) thứ hạng, index = trọng số của target.
    """
    base = {c: w for c, w in weights.items() if c != target and w > 0}
    base_sum = sum(base.values()) or 1.0
    rows = {}
    for s in np.linspace(0, 1, steps):
        w = {c: (1 - s) * v / base_sum for c, v in base.items()}
        w[target] = s
        r = rank_houses(df, w, ideal_bedrooms)
        rows[round(float(s), 3)] = r["rank_" + score].to_numpy()
    return pd.DataFrame(rows, index=df.index).T


def spearman(a, b) -> float:
    """Hệ số tương quan hạng Spearman giữa hai bảng xếp hạng (không cần scipy)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if len(a) < 2 or a.std() == 0 or b.std() == 0:
        return 1.0
    return float(np.corrcoef(a, b)[0, 1])
