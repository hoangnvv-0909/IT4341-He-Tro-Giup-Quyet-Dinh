export type Code = "c1" | "c2" | "c3" | "c4" | "c5" | "c6";
export type PlaceKind = "work" | "school";
export type Method = "wsm" | "topsis";

export interface Apartment {
  id: number; area_id: number; title: string; lat: number; lon: number; price_vnd: number;
  size_m2: number; bedrooms: number; legal_level: number; area_name: string; security_level: number;
}
interface Amenity { id: number; name: string; kind: string; lat: number; lon: number }
export interface Meta {
  areas: { id: number; name: string }[];
  apartments: Apartment[];
  amenities: Amenity[];
  params: {
    transaction_fee_rate: number; amenity_radius_km: number; road_factor: number; cr_threshold: number;
    legal_levels: Record<string, string>; security_levels: Record<string, string>;
  };
  pairs: [Code, Code][];
}

export interface Place { id: string; name: string; kind: PlaceKind; lat: number; lon: number; days: number; max_km: number | null }
export interface Form {
  budget_ty: number | null; expense_tr: number | null; min_bedrooms: number; ideal_size_m2: number | null;
  min_legal_level: number; area_ids: number[]; places: Place[]; zone_only: boolean;
  mode: "ahp" | "quick";
  importance: Record<Code, number>;
  /** 15 câu so sánh cặp theo thứ tự meta.pairs; null là chưa trả lời */
  pairs: (number | null)[];
}

export interface Ranked {
  id: number; wsm_score: number; wsm_rank: number; topsis_score: number; topsis_rank: number;
  total_cost_vnd: number; remaining_vnd: number; distances_km: number[]; inside: (boolean | null)[];
  raw: Record<Code, number>; normalized: Record<Code, number>; contributions: Record<Code, number>;
  strengths: Code[]; weaknesses: Code[]; warnings: { code: string; message: string }[];
}
export interface Result {
  weights: Record<Code, number>; consistency_ratio: number | null; inconsistent_pair: number | null;
  counts: { total: number; feasible: number; in_zone: number; ranked: number };
  zone: { circles: number; best: number; expand_km: number | null };
  ranked: Ranked[];
  dominated: { id: number; dominated_by: number }[];
  infeasible: { id: number; reasons: { code: string; detail: string }[] }[];
  agreement: number | null;
  relax: { constraint: string; unlocks: number; violated: Record<string, number>; min_budget_vnd: number | null } | null;
  /** Địa điểm đã dùng để tính, phòng khi form đổi tiếp */
  places: Place[];
  /** true khi chưa trả lời đủ AHP: chỉ số căn đạt điều kiện là có nghĩa, thứ hạng thì chưa */
  provisional: boolean;
}
