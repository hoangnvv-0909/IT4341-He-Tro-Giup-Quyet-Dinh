"""Mô hình ra quyết định đa thuộc tính (slide chương 3.3).

Bảng quyết định X (m phương án x n thuộc tính) -> chuẩn hóa -> trọng số
-> TOPSIS / PROMETHEE II / AHP / trội / hội-tuyển.
"""
from __future__ import annotations

import numpy as np

BENEFIT, COST, NONMONO = "benefit", "cost", "nonmono"

# Chỉ số ngẫu nhiên RI của Saaty, dùng tính tỷ số nhất quán CR (n = 1..10)
_RI = {1: 0.0, 2: 0.0, 3: 0.58, 4: 0.90, 5: 1.12, 6: 1.24, 7: 1.32, 8: 1.41, 9: 1.45, 10: 1.49}


def normalize_column(x, kind: str = BENEFIT, ideal: float | None = None, method: str = "vector"):
    """Chuẩn hóa một cột thuộc tính về [0,1] theo slide 'Chuẩn hóa miền trị'.

    benefit: lợi ích (cao thì tốt); cost: giá (thấp thì tốt, lấy x' = 1/x);
    nonmono: không đơn điệu, r = exp(-z^2/2) với z = (x - x0)/sigma.
    method: 'vector' (x/sqrt(sum x^2)) hoặc 'linear' (x/max).
    """
    x = np.asarray(x, dtype=float)
    if kind == NONMONO:
        if ideal is None:
            raise ValueError("Thuộc tính không đơn điệu cần giá trị lý tưởng x0")
        m = len(x)
        sigma = np.sqrt(np.sum((x - ideal) ** 2) / (m - 1)) if m > 1 else 0.0
        if sigma == 0:
            return np.ones_like(x)
        z = (x - ideal) / sigma
        return np.exp(-z ** 2 / 2)
    if kind == COST:
        if np.any(x <= 0):
            raise ValueError("Thuộc tính giá phải dương để lấy 1/x")
        x = 1.0 / x
    elif kind != BENEFIT:
        raise ValueError(f"Loại thuộc tính không hợp lệ: {kind}")
    if method == "linear":
        top = x.max()
        return x / top if top else x
    norm = np.sqrt(np.sum(x ** 2))
    return x / norm if norm else x


def normalize_matrix(X, kinds, ideals=None, method: str = "vector"):
    """Chuẩn hóa từng cột của bảng quyết định."""
    X = np.asarray(X, dtype=float)
    ideals = ideals or [None] * X.shape[1]
    cols = [normalize_column(X[:, j], kinds[j], ideals[j], method) for j in range(X.shape[1])]
    return np.column_stack(cols)


def normalize_weights(w):
    w = np.asarray(w, dtype=float)
    if np.any(w < 0) or w.sum() == 0:
        raise ValueError("Trọng số phải không âm và có tổng > 0")
    return w / w.sum()


def topsis(R, w):
    """TOPSIS trên ma trận đã chuẩn hóa R. Trả về dict: V, A_pos, A_neg, S_pos, S_neg, C."""
    R = np.asarray(R, dtype=float)
    w = normalize_weights(w)
    V = R * w
    a_pos, a_neg = V.max(axis=0), V.min(axis=0)  # R đã quy về dạng 'lợi ích'
    s_pos = np.sqrt(((V - a_pos) ** 2).sum(axis=1))
    s_neg = np.sqrt(((V - a_neg) ** 2).sum(axis=1))
    denom = s_pos + s_neg
    c = np.divide(s_neg, denom, out=np.zeros_like(s_neg), where=denom > 0)
    return {"V": V, "A_pos": a_pos, "A_neg": a_neg, "S_pos": s_pos, "S_neg": s_neg, "C": c}


def promethee2(R, w, q: float = 0.0, p: float | None = None, p_frac: float | None = None):
    """PROMETHEE II. Mặc định tiêu chuẩn 'thông thường' (P=1 nếu d>0) như slide.

    q, p: ngưỡng bàng quan/ưa thích tuyến tính tuyệt đối (tùy chọn, tính trên R đã chuẩn hóa).
    p_frac: thay cho p, đặt p_j = p_frac * (max_j - min_j) riêng từng tiêu chuẩn (ưa thích tuyến tính),
    tránh việc chênh lệch rất nhỏ cũng được tính là ưa thích hoàn toàn.
    Trả về dict: phi_pos, phi_neg, phi (dòng hơn cấp dương, âm, thuần).
    """
    R = np.asarray(R, dtype=float)
    w = normalize_weights(w)
    m = R.shape[0]
    pi = np.zeros((m, m))
    if p_frac is not None:
        p = p_frac * (R.max(axis=0) - R.min(axis=0))
    for a in range(m):
        for b in range(m):
            if a == b:
                continue
            d = R[a] - R[b]
            if p is None:
                pref = (d > q).astype(float)
            else:
                pref = np.clip((d - q) / np.maximum(p - q, 1e-12), 0.0, 1.0)
            pi[a, b] = float((pref * w).sum())
    denom = max(m - 1, 1)
    phi_pos = pi.sum(axis=1) / denom
    phi_neg = pi.sum(axis=0) / denom
    return {"pi": pi, "phi_pos": phi_pos, "phi_neg": phi_neg, "phi": phi_pos - phi_neg}


def ahp_weights(Q):
    """Vector trọng số từ ma trận so sánh cặp Q (vector riêng chính) + tỷ số nhất quán CR."""
    Q = np.asarray(Q, dtype=float)
    n = Q.shape[0]
    if Q.shape != (n, n):
        raise ValueError("Ma trận so sánh cặp phải vuông")
    vals, vecs = np.linalg.eig(Q)
    k = int(np.argmax(vals.real))
    w = np.abs(vecs[:, k].real)
    w = w / w.sum()
    lam = vals[k].real
    ci = (lam - n) / (n - 1) if n > 1 else 0.0
    ri = _RI.get(n, 1.49)
    cr = ci / ri if ri else 0.0
    return w, cr


def ahp_matrix_from_importance(scores):
    """Dựng ma trận so sánh cặp từ điểm quan trọng (thang 1-9): Q_ij = s_i / s_j."""
    s = np.asarray(scores, dtype=float)
    return s[:, None] / s[None, :]


def ahp_rank(criteria_Q, alt_Qs):
    """AHP đầy đủ: ma trận tiêu chuẩn + mỗi tiêu chuẩn một ma trận so sánh phương án."""
    wc, cr_c = ahp_weights(criteria_Q)
    locals_ = []
    crs = [cr_c]
    for Q in alt_Qs:
        wa, cr = ahp_weights(Q)
        locals_.append(wa)
        crs.append(cr)
    scores = np.column_stack(locals_) @ wc
    return scores, wc, crs


def dominance(X, kinds):
    """Phương pháp trội. Trả về mảng bool: True nếu phương án KHÔNG bị phương án nào khác trội hơn."""
    X = np.asarray(X, dtype=float)
    sign = np.array([-1.0 if k == COST else 1.0 for k in kinds])
    Y = X * sign
    m = len(Y)
    keep = np.ones(m, dtype=bool)
    for i in range(m):
        for j in range(m):
            if i != j and np.all(Y[j] >= Y[i]) and np.any(Y[j] > Y[i]):
                keep[i] = False
                break
    return keep


def conjunctive(X, kinds, thresholds):
    """Phương pháp hội: chọn phương án mà MỌI thuộc tính đều tốt hơn/bằng ngưỡng.

    thresholds[j] = None nghĩa là không ràng buộc. Với cost: giá trị phải <= ngưỡng.
    """
    X = np.asarray(X, dtype=float)
    ok = np.ones(len(X), dtype=bool)
    for j, t in enumerate(thresholds):
        if t is None:
            continue
        ok &= (X[:, j] <= t) if kinds[j] == COST else (X[:, j] >= t)
    return ok


def rank_from_scores(scores, higher_is_better: bool = True):
    """Thứ hạng 1..m (1 = tốt nhất)."""
    s = np.asarray(scores, dtype=float)
    order = np.argsort(-s if higher_is_better else s, kind="stable")
    rank = np.empty(len(s), dtype=int)
    rank[order] = np.arange(1, len(s) + 1)
    return rank


def wsm(R, w):
    """Tổng có trọng số d_i = sum_j w_j r_ij. Trả về dict: V (đóng góp từng tiêu chí), D (điểm)."""
    V = np.asarray(R, dtype=float) * normalize_weights(w)
    return {"V": V, "D": V.sum(axis=1)}


def dominated_by(R):
    """Với R đã cùng chiều 'lợi ích': chỉ số một phương án KHÔNG bị trội mà trội hơn i, hoặc -1 nếu i không bị trội."""
    R = np.asarray(R, dtype=float)
    keep = dominance(R, [BENEFIT] * R.shape[1])
    out = np.full(len(R), -1, dtype=int)
    for i in np.flatnonzero(~keep):
        better = keep & np.all(R >= R[i], axis=1) & np.any(R > R[i], axis=1)
        out[i] = int(np.flatnonzero(better)[0])  # quan hệ trội bắc cầu nên luôn có ít nhất một
    return out
