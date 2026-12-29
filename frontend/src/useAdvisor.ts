import { useEffect, useMemo, useState } from "react";
import { CODES, KINDS } from "./labels";
import type { Form, Meta, Place, Result } from "./types";

const STORE = "hpdss-v2";
export const MAX_PLACES = 8;
export const DEFAULT_KM = 7;
export const placeName = (p: Place) => p.name.trim() || KINDS[p.kind];
export const newId = () => Math.random().toString(36).slice(2);

function defaults(meta: Meta): Form {
  return {
    budget_ty: 5, expense_tr: 20, min_bedrooms: 2, ideal_size_m2: 70, min_legal_level: 3,
    area_ids: meta.areas.map((a) => a.id),
    places: [{ id: newId(), name: "Nơi làm", kind: "work", lat: 21.0285, lon: 105.8542, days: 5, max_km: DEFAULT_KM }],
    zone_only: true, mode: "ahp",
    importance: { c1: 9, c2: 6, c3: 5, c4: 8, c5: 4, c6: 4 },
    pairs: meta.pairs.map(() => null),
  };
}

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

/** Khôi phục form đã lưu; trường nào sai kiểu thì dùng mặc định, tránh dữ liệu cũ làm hỏng trang. */
function restore(meta: Meta): Form {
  const d = defaults(meta);
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "null");
    if (!s || typeof s !== "object") return d;
    const n = (k: "budget_ty" | "expense_tr" | "ideal_size_m2" | "min_bedrooms" | "min_legal_level") => (isNum(s[k]) ? s[k] : d[k]);
    const known = new Set(meta.areas.map((a) => a.id));
    return {
      budget_ty: n("budget_ty"), expense_tr: n("expense_tr"), ideal_size_m2: n("ideal_size_m2"),
      min_bedrooms: n("min_bedrooms")!, min_legal_level: n("min_legal_level")!,
      area_ids: Array.isArray(s.area_ids) ? s.area_ids.filter((i: number) => known.has(i)) : d.area_ids,
      places: Array.isArray(s.places)
        ? s.places.filter((p: Place) => p && p.kind in KINDS && isNum(p.lat) && isNum(p.lon)).slice(0, MAX_PLACES).map((p: Place) => ({
          id: newId(), name: String(p.name ?? "").slice(0, 60), kind: p.kind, lat: p.lat, lon: p.lon,
          days: isNum(p.days) && p.days >= 1 && p.days <= 7 ? Math.round(p.days) : 5,
          max_km: p.max_km === null || (isNum(p.max_km) && p.max_km > 0 && p.max_km <= 100) ? p.max_km : DEFAULT_KM,
        }))
        : d.places,
      zone_only: typeof s.zone_only === "boolean" ? s.zone_only : d.zone_only,
      mode: s.mode === "quick" ? "quick" : "ahp",
      importance: CODES.every((c) => isNum(s.importance?.[c])) ? s.importance : d.importance,
      pairs: Array.isArray(s.pairs) && s.pairs.length === meta.pairs.length
        ? s.pairs.map((v: unknown) => (isNum(v) && v > 0 ? v : null)) : d.pairs,
    };
  } catch {
    return d;
  }
}

function problemIn(f: Form): string | null {
  if (!f.budget_ty || f.budget_ty <= 0 || f.budget_ty > 1000) return "Nhập ngân sách lớn hơn 0.";
  if (f.expense_tr === null || f.expense_tr < 0 || f.expense_tr > 10000) return "Nhập chi tiêu mỗi tháng, từ 0 trở lên.";
  if (!f.ideal_size_m2 || f.ideal_size_m2 <= 0 || f.ideal_size_m2 > 1000) return "Nhập diện tích mong muốn lớn hơn 0.";
  if (!f.places.length) return "Thêm ít nhất một nơi làm hoặc nơi học.";
  if (f.places.some((p) => p.max_km !== null && !(p.max_km > 0 && p.max_km <= 100))) return "Số km phải lớn hơn 0 và không quá 100, hoặc để trống.";
  if (!f.area_ids.length) return "Chọn ít nhất một khu vực.";
  return null;
}
/** Đã đủ thông tin để có trọng số chưa? */
export const hasWeights = (f: Form) =>
  f.mode === "quick" ? CODES.some((c) => f.importance[c] > 0) : f.pairs.every((v) => v !== null);

export function useAdvisor(meta: Meta) {
  const [form, setForm] = useState(() => restore(meta));
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const problem = problemIn(form);
  const update = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const body = useMemo(() => {
    if (problem) return null;
    const ready = hasWeights(form);
    return JSON.stringify({
      budget_vnd: Math.round(form.budget_ty! * 1e9), monthly_expense_vnd: Math.round(form.expense_tr! * 1e6),
      places: form.places.map((p) => ({ name: placeName(p), kind: p.kind, lat: p.lat, lon: p.lon, days_per_week: p.days, max_km: p.max_km })),
      min_bedrooms: form.min_bedrooms, ideal_size_m2: form.ideal_size_m2, min_legal_level: form.min_legal_level,
      area_ids: form.area_ids, zone_only: form.zone_only,
      // chưa có trọng số thì gửi trọng số bằng nhau, chỉ để đếm số căn đạt điều kiện
      ...(!ready ? { importance: Object.fromEntries(CODES.map((c) => [c, 1])) }
        : form.mode === "ahp" ? { pairs: form.pairs } : { importance: form.importance }),
    });
  }, [form, problem]);

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(form)); } catch { /* không lưu được cũng không sao */ }
  }, [form]);

  useEffect(() => {
    if (!body) { setResult(null); setError(null); setBusy(false); return; }
    const ctl = new AbortController();
    const places = form.places.map((p) => ({ ...p, name: placeName(p) }));
    const provisional = !hasWeights(form);
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("api/recommend", {
          method: "POST", headers: { "Content-Type": "application/json" }, body, signal: ctl.signal,
        });
        if (!res.ok) throw new Error(`máy chủ trả lỗi ${res.status}`);
        const data = await res.json();
        if (ctl.signal.aborted) return;
        setResult({ ...data, places, provisional }); setError(null);
      } catch (e) {
        if (ctl.signal.aborted) return;
        setResult(null); setError(`Chưa tính được gợi ý: ${(e as Error).message}. Kiểm tra máy chủ rồi thử lại.`);
      }
      setBusy(false);
    }, 250);
    return () => { ctl.abort(); clearTimeout(timer); };
    // body đã chứa mọi thứ ảnh hưởng tới kết quả
  }, [body]);

  return { form, update, result, error, busy, problem };
}
