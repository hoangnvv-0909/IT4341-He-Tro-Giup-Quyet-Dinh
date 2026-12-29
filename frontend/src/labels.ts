import {
  IconBuildingStore, IconCertificate, IconCoins, IconRoute, IconRulerMeasure, IconShieldCheck,
} from "@tabler/icons-react";
import type { Code, Meta, Method, PlaceKind, Ranked } from "./types";

export const CODES: Code[] = ["c1", "c2", "c3", "c4", "c5", "c6"];
export const NAMES: Record<Code, string> = {
  c1: "Giá", c2: "Đi lại", c3: "Diện tích", c4: "Pháp lý", c5: "An ninh", c6: "Tiện ích",
};
export const HELP: Record<Code, string> = {
  c1: "Càng rẻ càng tốt", c2: "Gần nơi làm, nơi học", c3: "Sát diện tích bạn muốn",
  c4: "Giấy tờ đầy đủ", c5: "Khu vực an toàn", c6: "Trường, chợ, bệnh viện, công viên, xe buýt quanh nhà",
};
export const ICONS = {
  c1: IconCoins, c2: IconRoute, c3: IconRulerMeasure, c4: IconCertificate, c5: IconShieldCheck, c6: IconBuildingStore,
};
export const KINDS: Record<PlaceKind, string> = { work: "Nơi làm", school: "Nơi học" };
export const PLACE_COLORS: Record<PlaceKind, string> = { work: "#b3261e", school: "#7a3e9d" };

export const num = (x: number, d = 0) =>
  x.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
export const ty = (vnd: number) => `${num(vnd / 1e9, 2)} tỷ`;
export const pct = (x: number, d = 0) => `${num(x * 100, d)}%`;

export const rankOf = (r: Ranked, m: Method) => (m === "wsm" ? r.wsm_rank : r.topsis_rank);
export const scoreOf = (r: Ranked, m: Method) => (m === "wsm" ? r.wsm_score : r.topsis_score);

export function rawText(c: Code, r: Ranked, meta: Meta): string {
  const v = r.raw[c];
  switch (c) {
    case "c1": return ty(v);
    case "c2": return `${num(v, 1)} km`;
    case "c3": return `${num(v, 1)} m²`;
    case "c4": return meta.params.legal_levels[v];
    case "c5": return meta.params.security_levels[v];
    case "c6": return `${num(v)} nơi`;
  }
}

/** Thang AHP theo slide: 1 ngang nhau, 3 hơn, 5 hơn nhiều, 7 hơn rất nhiều */
export const SCALE = [7, 5, 3, 1, 1 / 3, 1 / 5, 1 / 7];
const WORDS: Record<number, string> = { 3: "hơn", 5: "hơn nhiều so với", 7: "hơn rất nhiều so với" };
export function pairSentence([a, b]: [Code, Code], v: number): string {
  if (v === 1) return `${NAMES[a]} và ${NAMES[b].toLowerCase()} quan trọng ngang nhau`;
  const [win, lose] = v > 1 ? [a, b] : [b, a];
  return `${NAMES[win]} quan trọng ${WORDS[Math.round(v > 1 ? v : 1 / v)]} ${NAMES[lose].toLowerCase()}`;
}
