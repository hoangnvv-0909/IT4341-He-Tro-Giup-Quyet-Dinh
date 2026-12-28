"use strict";

// ---------- Tiện ích ----------
const $ = (id) => document.getElementById(id);
/** Tạo phần tử DOM. Chuỗi luôn thành text node nên không chèn được HTML. */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== "list") el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}
const num = (x, d = 0) => x.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
const ty = (vnd) => `${num(vnd / 1e9, 2)} tỷ`;
const pct = (x) => `${num(x * 100)}%`;

// ---------- Trạng thái ----------
const STORE = "hpdss-v1";
const NAMES = { c1: "Giá", c2: "Đi lại", c3: "Diện tích", c4: "Pháp lý", c5: "An ninh", c6: "Tiện ích" };
const HELP = {
  c1: "Càng rẻ càng tốt", c2: "Nơi làm, nơi học càng gần càng tốt", c3: "Càng sát diện tích lý tưởng càng tốt",
  c4: "Giấy tờ càng đầy đủ càng tốt", c5: "Khu vực càng an ninh càng tốt", c6: "Càng nhiều tiện ích quanh nhà càng tốt",
};
const KINDS = { work: "Nơi làm", school: "Nơi học" };
const MAX_PLACES = 8, DEFAULT_KM = 7;
const COLORS = { work: "#b3261e", school: "#7a3e9d" };
const CODES = Object.keys(NAMES);
const PAIR_OPTIONS = [[7, "hơn rất nhiều"], [5, "hơn nhiều"], [3, "hơn"], [1, ""], [1 / 3, "hơn"], [1 / 5, "hơn nhiều"], [1 / 7, "hơn rất nhiều"]];
let meta, apt;             // dữ liệu nền
let step = 1, result = null, selected = null, showAll = false, stale = false;
let compare = new Set();
let adding = null;               // "work" | "school" khi đang chờ bấm lên bản đồ
let form = {
  budget_ty: 5, expense_tr: 20, min_bedrooms: 2, ideal_size_m2: 70, min_legal_level: 3, area_ids: null,
  places: [{ name: "Nơi làm", kind: "work", lat: 21.0285, lon: 105.8542, days: 5, max_km: DEFAULT_KM }], zone_only: true, importance: { c1: 9, c2: 6, c3: 5, c4: 8, c5: 4, c6: 4 },
  useAhp: false, pairs: Array(15).fill(1), method: "wsm",
};

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE)) || {};
    // chỉ nhận các trường đúng kiểu, tránh dữ liệu cũ làm hỏng trang
    if (!saved.places && Array.isArray(saved.work)) // bản trước chỉ có một nơi làm việc
      saved.places = [{ name: "Nơi làm", kind: "work", lat: saved.work[0], lon: saved.work[1], days: 5 }];
    if (!Array.isArray(saved.places)) delete saved.places;
    else saved.places = saved.places.filter((p) => p && KINDS[p.kind] && Number.isFinite(p.lat) && Number.isFinite(p.lon))
      .slice(0, MAX_PLACES).map((p) => ({ ...p, name: String(p.name ?? ""), days: p.days >= 1 && p.days <= 7 ? Math.round(p.days) : 5,
        max_km: p.max_km === null || (p.max_km > 0 && p.max_km <= 100) ? p.max_km : DEFAULT_KM }));
    for (const k of Object.keys(form))
      if (k in saved && (form[k] === null || typeof saved[k] === typeof form[k])) form[k] = saved[k];
  } catch { /* localStorage bị chặn hoặc hỏng: dùng mặc định */ }
  const known = meta.areas.map((a) => a.id);
  form.area_ids = Array.isArray(form.area_ids) ? form.area_ids.filter((i) => known.includes(i)) : known;
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(form)); } catch { /* không lưu được cũng không sao */ }
}

// ---------- Gọi API ----------
function problem() {
  if (!(form.budget_ty > 0 && form.budget_ty <= 1000)) return "Nhập tổng ngân sách lớn hơn 0.";
  if (!(form.expense_tr >= 0 && form.expense_tr <= 10000)) return "Nhập chi tiêu mỗi tháng từ 0 trở lên.";
  if (!(form.ideal_size_m2 > 0 && form.ideal_size_m2 <= 1000)) return "Nhập diện tích lý tưởng lớn hơn 0.";
  if (!form.places.length) return "Thêm ít nhất một nơi làm hoặc nơi học.";
  if (form.places.some((p) => p.max_km !== null && !(p.max_km > 0 && p.max_km <= 100))) return "Số km mong muốn phải lớn hơn 0 và không quá 100, hoặc để trống.";
  if (!form.area_ids.length) return "Chọn ít nhất một khu vực.";
  if (!form.useAhp && CODES.every((c) => form.importance[c] === 0)) return "Đặt ít nhất một ưu tiên lớn hơn 0.";
  return null;
}
let seq = 0, timer;
function changed() { save(); stale = true; clearTimeout(timer); timer = setTimeout(compute, 250); }

async function compute() {
  clearTimeout(timer);
  const mine = ++seq; // chỉ nhận câu trả lời của lần gọi mới nhất
  const bad = problem();
  if (bad) { result = null; fail(bad); refresh(); return; }
  const body = {
    budget_vnd: Math.round(form.budget_ty * 1e9), monthly_expense_vnd: Math.round(form.expense_tr * 1e6),
    places: form.places.map((p) => ({ name: placeName(p), kind: p.kind, lat: p.lat, lon: p.lon, days_per_week: p.days, max_km: p.max_km })),
    zone_only: form.zone_only,
    min_bedrooms: form.min_bedrooms,
    ideal_size_m2: form.ideal_size_m2, min_legal_level: form.min_legal_level, area_ids: form.area_ids,
    ...(form.useAhp ? { pairs: form.pairs } : { importance: form.importance }),
  };
  const places = form.places.map((p) => ({ ...p, name: placeName(p) })); // đi kèm kết quả, phòng khi form đổi tiếp
  try {
    const res = await fetch("api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`Máy chủ trả lỗi ${res.status}`);
    const data = await res.json();
    if (mine !== seq) return;
    result = { ...data, places }; fail(null);
  } catch (e) {
    if (mine !== seq) return;
    result = null; fail(`Chưa tính được gợi ý: ${e.message}. Kiểm tra máy chủ rồi thử lại.`);
  }
  stale = false;
  const ids = new Set(result?.ranked.map((r) => r.id));
  compare = new Set([...compare].filter((i) => ids.has(i)));
  if (!ids.has(selected)) selected = null;
  refresh();
}
function fail(msg) { $("error").hidden = !msg; $("error").textContent = msg || ""; }

const rankOf = (r) => r[`${form.method}_rank`];
const scoreOf = (r) => r[`${form.method}_score`];
const ranked = () => (result ? [...result.ranked].sort((a, b) => rankOf(a) - rankOf(b)) : []);

/** Cập nhật phần phụ thuộc kết quả. Bước 1-2 không vẽ lại form để không mất focus. */
function refresh() {
  const top = ranked()[0];
  $("live").textContent = !result ? "" : top
    ? (step === 3 ? "" : `${result.counts.in_zone} căn phù hợp. Dẫn đầu: ${apt.get(top.id).title}`)
    : "Chưa có căn nào phù hợp.";
  if (step === 2) weightInfo();
  if (step === 3) renderResults();
  drawMarkers();
}

// ---------- Bước 1 ----------
const placeName = (p) => p.name.trim() || KINDS[p.kind];
function setAdding(kind) {
  adding = adding === kind ? null : kind;
  $("map").classList.toggle("adding", !!adding);
  if (step === 1) renderPlaces();
}
function addPlace(latlng) {
  const q = latlng.wrap(), same = form.places.filter((p) => p.kind === adding).length;
  form.places.push({ name: KINDS[adding] + (same ? ` ${same + 1}` : ""), kind: adding, lat: q.lat, lon: q.lng, days: 5, max_km: DEFAULT_KM });
  setAdding(null); drawPlaces(); changed();
  [...$("places").querySelectorAll(".place input[type=text]")].at(-1).select();
}
function renderPlaces() {
  const full = form.places.length >= MAX_PLACES;
  $("places").replaceChildren(
    ...form.places.map((p) => h("div", { className: `place ${p.kind}` },
      h("input", { type: "text", maxLength: 60, value: p.name, placeholder: KINDS[p.kind], "aria-label": `Tên ${KINDS[p.kind].toLowerCase()}`,
        oninput: (e) => { p.name = e.target.value; drawPlaces(); changed(); } }),
      h("button", { type: "button", className: "link", "aria-label": `Xóa ${placeName(p)}`,
        onclick: () => { form.places.splice(form.places.indexOf(p), 1); renderPlaces(); drawPlaces(); changed(); } }, "Xóa"),
      h("div", { className: "place-more" }, h("label", {}, "Trong ", h("input", { type: "number", min: 0.1, max: 100, step: "any",
        value: p.max_km ?? "", placeholder: "bất kỳ",
        oninput: (e) => { p.max_km = e.target.value === "" ? null : e.target.valueAsNumber; drawPlaces(); changed(); } }), " km"),
      h("select", { "aria-label": `Số ngày đi ${placeName(p)} mỗi tuần`, onchange: (e) => { p.days = Number(e.target.value); changed(); } },
        [1, 2, 3, 4, 5, 6, 7].map((n) => h("option", { value: n, selected: n === p.days }, `${n} ngày/tuần`)))))),
    h("div", { className: "add" }, Object.entries(KINDS).map(([k, t]) => h("button", { type: "button", className: "secondary",
      disabled: full, "aria-pressed": adding === k, onclick: () => setAdding(k) }, `Thêm ${t.toLowerCase()}`))),
    h("p", { className: adding ? "note" : "muted", role: "status" }, adding
      ? `Bấm lên bản đồ để đặt ${KINDS[adding].toLowerCase()}. Nhấn Esc để hủy.`
      : full ? `Tối đa ${MAX_PLACES} địa điểm.` : "Kéo ghim trên bản đồ để đổi vị trí. Để trống số km nếu không giới hạn."),
    h("label", { className: "check" }, h("input", { type: "checkbox", checked: form.zone_only,
      onchange: (e) => { form.zone_only = e.target.checked; changed(); } }), "Chỉ gợi ý căn nằm trong nhiều vòng tròn nhất"));
}
function numberField(label, key, attrs) {
  return h("label", { className: "field" }, h("span", {}, label),
    h("input", { type: "number", required: true, value: form[key], ...attrs,
      oninput: (e) => { form[key] = e.target.valueAsNumber; changed(); } }));
}
function selectField(label, key, options) {
  return h("label", { className: "field" }, h("span", {}, label),
    h("select", { onchange: (e) => { form[key] = Number(e.target.value); changed(); } },
      options.map(([v, t]) => h("option", { value: v, selected: v === form[key] }, t))));
}
function renderNeeds() {
  const boxes = meta.areas.map((a) => h("input", {
    type: "checkbox", checked: form.area_ids.includes(a.id), value: a.id,
    onchange: () => { form.area_ids = boxes.filter((b) => b.checked).map((b) => Number(b.value)); changed(); },
  }));
  const setAll = (on) => () => { boxes.forEach((b) => { b.checked = on; }); form.area_ids = on ? meta.areas.map((a) => a.id) : []; changed(); };
  return [
    h("h2", {}, "Bạn cần căn hộ thế nào?"),
    h("fieldset", {}, h("legend", {}, "Nơi làm, nơi học của gia đình"), h("div", { id: "places" })),
    h("div", { className: "two" },
      numberField("Tổng ngân sách (tỷ đồng)", "budget_ty", { min: 0.1, max: 1000, step: "any" }),
      numberField("Chi tiêu mỗi tháng (triệu)", "expense_tr", { min: 0, max: 10000, step: "any" })),
    h("p", { className: "muted" }, `Ngân sách là toàn bộ tiền bạn có để mua, gồm cả phí giao dịch ${num(meta.params.transaction_fee_rate * 100)}% giá căn.`),
    h("div", { className: "two" },
      selectField("Phòng ngủ tối thiểu", "min_bedrooms", [1, 2, 3, 4].map((n) => [n, `${n} phòng`])),
      numberField("Diện tích lý tưởng (m²)", "ideal_size_m2", { min: 1, max: 1000, step: "any" })),
    selectField("Giấy tờ tối thiểu chấp nhận", "min_legal_level", [5, 4, 3, 2, 1].map((n) => [n, meta.params.legal_levels[n]])),
    h("fieldset", {}, h("legend", {}, "Khu vực chấp nhận"),
      h("button", { type: "button", className: "link", onclick: setAll(true) }, "Chọn tất cả"), " · ",
      h("button", { type: "button", className: "link", onclick: setAll(false) }, "Bỏ chọn"),
      h("div", { className: "areas" }, meta.areas.map((a, i) => h("label", { className: "check" }, boxes[i], a.name)))),
  ];
}

// ---------- Bước 2 ----------
function renderPriorities() {
  const sliders = h("fieldset", { id: "sliders", disabled: form.useAhp }, h("legend", { className: "muted" }, "0 là bỏ qua, 9 là rất quan trọng"),
    CODES.map((c) => h("label", { className: "slider", style: "display:block" },
      h("div", {}, h("span", {}, h("b", {}, NAMES[c]), h("span", { className: "muted" }, ` ${HELP[c]}`)), h("output", { id: `w-${c}` })),
      h("input", { type: "range", min: 0, max: 9, step: 1, value: form.importance[c],
        oninput: (e) => { form.importance[c] = Number(e.target.value); weightInfo(); changed(); } }))));
  const pairs = h("div", { id: "pairs", hidden: !form.useAhp },
    h("p", { className: "muted" }, "Với mỗi cặp, chọn bên quan trọng hơn. Kết quả này thay cho thanh trượt."),
    meta.pairs.map(([a, b], i) => h("label", { className: "pair" }, `${NAMES[a]} so với ${NAMES[b]}`,
      h("select", { onchange: (e) => { form.pairs[i] = PAIR_OPTIONS[e.target.value][0]; changed(); } },
        PAIR_OPTIONS.map(([v, t], k) => h("option", { value: k, selected: Math.abs(v - form.pairs[i]) < 1e-9 },
          v === 1 ? "Quan trọng ngang nhau" : `${NAMES[v > 1 ? a : b]} quan trọng ${t}`))))));
  return [
    h("h2", {}, "Điều gì quan trọng với bạn?"), sliders,
    h("details", { open: form.useAhp }, h("summary", {}, "Nâng cao: so sánh từng cặp (AHP)"),
      h("label", { className: "check" }, h("input", { type: "checkbox", checked: form.useAhp, onchange: (e) => {
        form.useAhp = e.target.checked; sliders.disabled = form.useAhp; pairs.hidden = !form.useAhp; weightInfo(); changed();
      } }), "Dùng so sánh cặp thay cho thanh trượt"),
      h("div", { id: "cr" }), pairs),
  ];
}
function weightInfo() {
  const sum = CODES.reduce((s, c) => s + form.importance[c], 0);
  for (const c of CODES) {
    const w = form.useAhp ? result?.weights[c] : sum ? form.importance[c] / sum : 0;
    $(`w-${c}`).textContent = w == null ? "" : w === 0 ? "Bỏ qua" : pct(w);
  }
  const cr = form.useAhp ? result?.consistency_ratio : null, limit = meta.params.cr_threshold;
  $("cr").replaceChildren(...(cr == null ? [] : [cr < limit
    ? h("p", { className: "note" }, `Các so sánh nhất quán (CR = ${num(cr, 3)}).`)
    : h("p", { className: "warn" }, `Các so sánh đang mâu thuẫn nhau (CR = ${num(cr, 3)}, nên dưới ${num(limit, 1)}). Ví dụ: A hơn B, B hơn C nhưng C lại hơn A. Hãy xem lại vài cặp.`)]));
}

// ---------- Bước 3 ----------
const names = (codes) => codes.map((c) => NAMES[c].toLowerCase()).join(", ");
function rawText(c, r) {
  const v = r.raw[c];
  return { c1: () => ty(v), c2: () => `${num(v, 2)} km`, c3: () => `${num(v, 1)} m²`,
    c4: () => meta.params.legal_levels[v], c5: () => meta.params.security_levels[v], c6: () => `${num(v)} điểm` }[c]();
}
const travelText = (r) => (result.places.length === 1
  ? `cách ${result.places[0].name} ${num(r.raw.c2, 1)} km` : `đi lại trung bình ${num(r.raw.c2, 1)} km`);
/** "trong 2/3 vòng, ngoài: Trường" */
function zoneText(r) {
  const n = result.zone.circles, far = result.places.filter((_, i) => r.inside[i] === false).map((p) => p.name);
  return `Nằm trong ${n - far.length}/${n} vòng mong muốn${far.length ? `. Ngoài vòng: ${far.join(", ")}` : ""}`;
}
function zoneNote() {
  const { circles, best, expand_km } = result.zone;
  if (!circles) return null;
  const all = best === circles;
  return h("p", { className: all ? "note" : "warn" }, all
    ? (circles === 1 ? "Có căn nằm trong vòng tròn mong muốn." : `Có căn nằm trong cả ${circles} vòng tròn.`)
    : `${circles === 1 ? "Không có căn nào nằm trong vòng tròn" : `Không có căn nào nằm trong cả ${circles} vòng tròn, nhiều nhất là ${best}`}. Tăng mỗi vòng thêm khoảng ${num(Math.ceil(expand_km * 10) / 10, 1)} km thì sẽ có.`,
    !form.zone_only && " Bạn đang xem cả căn ngoài vùng giao.");
}
function select(id, fromMap = false) {
  selected = selected === id && !fromMap ? null : id;
  if (fromMap && ranked().findIndex((r) => r.id === id) >= 5) showAll = true;
  refresh();
  const card = $(`card-${id}`);
  if (fromMap) card?.scrollIntoView({ block: "nearest" });
  card?.querySelector("button").focus({ preventScroll: true });
}
function card(r) {
  const a = apt.get(r.id), on = r.id === selected;
  const scale = Math.max(...Object.values(result.weights));
  return h("article", { className: `card${on ? " on" : ""}`, id: `card-${r.id}` },
    h("button", { className: "card-head", "aria-expanded": on, onclick: () => select(r.id) },
      h("span", { className: "rank" }, rankOf(r)),
      h("span", {}, h("b", {}, a.title),
        h("span", { className: "muted" }, `${num(a.size_m2)} m², ${a.bedrooms} phòng ngủ, ${travelText(r)}`)),
      h("span", { className: "price" }, ty(a.price_vnd), h("small", {}, `${num(scoreOf(r) * 100)}/100 điểm`))),
    h("div", { className: "card-body" },
      result.zone.circles > 0 && h("div", {}, zoneText(r)),
      r.strengths.length > 0 && h("div", {}, h("b", {}, "Mạnh: "), names(r.strengths)),
      r.weaknesses.length > 0 && h("div", {}, h("b", {}, "Yếu: "), names(r.weaknesses)),
      r.warnings.map((w) => h("p", { className: "warn" }, w.message)),
      on && [
        h("h3", {}, "Vì sao căn này có hạng đó?"),
        h("p", { className: "muted" }, "Phần xanh là điểm đạt được, cả thanh là điểm tối đa theo ưu tiên của bạn."
          + (form.method === "topsis" ? " Các thanh tính theo tổng có trọng số, không phải TOPSIS." : "")),
        CODES.filter((c) => result.weights[c] > 0).map((c) => h("div", { className: "bar" }, h("span", {}, NAMES[c]),
          h("span", {}, h("i", { style: `width:${result.weights[c] / scale * 100}%` }, h("i", { style: `width:${r.normalized[c] * 100}%` }))),
          h("span", {}, `${num(r.contributions[c] * 100, 1)}/${num(result.weights[c] * 100, 1)}`))),
        result.places.length > 1 && h("p", {}, "Khoảng cách: " + result.places.map((p, i) => `${p.name} ${num(r.distances_km[i], 1)} km (${p.max_km === null ? "" : `muốn ${num(p.max_km, p.max_km % 1 ? 1 : 0)} km, `}${p.days} ngày/tuần)`).join("; ") + "."),
        h("p", {}, `Tổng chi gồm phí: ${ty(r.total_cost_vnd)}. Còn lại: ${ty(r.remaining_vnd)}.`),
        h("p", {}, `Giấy tờ: ${rawText("c4", r)}. An ninh: ${rawText("c5", r).toLowerCase()}. Có ${num(r.raw.c6)} tiện ích trong ${num(meta.params.amenity_radius_km)} km.`),
      ],
      h("label", { className: "check" }, h("input", { type: "checkbox", checked: compare.has(r.id),
        disabled: !compare.has(r.id) && compare.size >= 3,
        onchange: (e) => { e.target.checked ? compare.add(r.id) : compare.delete(r.id); refresh(); $(`card-${r.id}`)?.querySelector("input").focus({ preventScroll: true }); } }), "So sánh")));
}
function compareTable(list) {
  const rows = list.filter((r) => compare.has(r.id));
  if (rows.length < 2) return compare.size ? h("p", { className: "muted" }, "Chọn thêm 1 hoặc 2 căn để so sánh.") : null;
  return h("section", {}, h("h3", {}, "So sánh"), h("div", { className: "scroll" }, h("table", {},
    h("thead", {}, h("tr", {}, h("th", {}, "Tiêu chí"), rows.map((r) => h("th", { scope: "col" }, `#${rankOf(r)} ${apt.get(r.id).title}`)))),
    h("tbody", {}, CODES.map((c) => {
      const best = Math.max(...rows.map((r) => r.normalized[c]));
      const differ = rows.some((r) => best - r.normalized[c] > 1e-9);
      const many = c === "c2" && result.places.length > 1;
      return [h("tr", {}, h("th", { scope: "row" }, many ? "Đi lại trung bình" : NAMES[c]),
        rows.map((r) => h("td", { className: differ && best - r.normalized[c] < 1e-9 ? "best" : "" }, rawText(c, r)))),
      many && result.places.map((p, i) => h("tr", { className: "sub" }, h("th", { scope: "row" }, p.name),
        rows.map((r) => h("td", { className: r.inside[i] ? "best" : "" }, `${num(r.distances_km[i], 2)} km`))))];
    })))), h("p", { className: "muted" }, "Ô tô màu là căn tốt nhất ở tiêu chí đó; ở từng địa điểm là căn nằm trong vòng tròn mong muốn."));
}
const RELAX = {
  R1: "tăng ngân sách", R3: "giảm số phòng ngủ tối thiểu", R4: "chấp nhận mức giấy tờ thấp hơn", R5: "chọn thêm khu vực",
};
function emptyState() {
  const x = result.relax;
  return [h("h2", {}, "Chưa có căn nào phù hợp"),
    h("p", {}, x.unlocks ? `Cách nhanh nhất là ${RELAX[x.constraint]}: riêng điều kiện này đang loại ${x.unlocks} căn đã đạt mọi điều kiện khác.`
      : `Cần nới từ hai điều kiện trở lên. Nên bắt đầu bằng cách ${RELAX[x.constraint]}, vì điều kiện này loại nhiều căn nhất (${x.violated[x.constraint]} căn).`),
    x.min_budget_vnd > form.budget_ty * 1e9 && h("p", {}, `Nếu giữ nguyên các điều kiện khác, bạn cần khoảng ${num(Math.ceil(x.min_budget_vnd / 1e7) / 100, 2)} tỷ.`),
    h("button", { className: "primary", onclick: () => go(1) }, "Sửa nhu cầu")];
}
function renderResults() {
  const box = $("content"), scroll = box.scrollTop;
  const opened = [...box.querySelectorAll("details")].map((d) => d.open);
  if (!result) { box.replaceChildren(h("p", {}, stale ? "Đang tính…" : "Chưa có kết quả. Hãy kiểm tra lại các bước trước.")); return; }
  const list = ranked(), k = result.counts, shown = showAll ? list : list.slice(0, 5);
  const out = [
    h("details", { open: opened[0] ?? false }, h("summary", {}, `Căn kém hơn hẳn căn khác (${result.dominated.length})`),
      h("p", { className: "muted" }, "Mỗi căn dưới đây thua hoặc chỉ bằng một căn khác ở mọi tiêu chí, nên không được xếp hạng."),
      h("ul", { className: "out" }, result.dominated.map((d) => h("li", {}, h("b", {}, apt.get(d.id).title), " thua ",
        h("button", { className: "link", onclick: () => select(d.dominated_by, true) }, apt.get(d.dominated_by).title))))),
    h("details", { open: opened[1] ?? false }, h("summary", {}, `Căn không đạt điều kiện (${result.infeasible.length})`),
      h("ul", { className: "out" }, result.infeasible.map((d) => h("li", {}, h("b", {}, apt.get(d.id).title),
        d.reasons.map((r) => h("div", {}, r.detail)))))),
  ];
  const view = list.length ? [
    h("h2", {}, showAll && list.length > 5 ? `Tất cả ${list.length} căn được xếp hạng` : `${shown.length} căn nên xem trước`),
    h("p", {}, `Từ ${k.total} căn, ${k.feasible} căn đạt điều kiện, ${k.in_zone < k.feasible ? `${k.in_zone} căn trong vùng giao tốt nhất, ` : ""}${k.ranked} căn được xếp hạng.`),
    zoneNote(),
    h("div", { className: "tools" }, h("label", {}, "Cách chấm điểm ", h("select", { id: "method", onchange: (e) => { form.method = e.target.value; save(); refresh(); $("method").focus(); } },
      h("option", { value: "wsm", selected: form.method === "wsm" }, "Tổng có trọng số (WSM)"),
      h("option", { value: "topsis", selected: form.method === "topsis" }, "Gần lý tưởng (TOPSIS)"))),
      result.agreement != null && h("span", { className: "muted", title: "Tương quan hạng Spearman giữa WSM và TOPSIS. Gần 1 là hai cách xếp hạng giống nhau." }, `Hai cách khớp ${num(result.agreement, 2)}`)),
    compareTable(list), shown.map(card),
    list.length > 5 && h("button", { className: "link", onclick: () => { showAll = !showAll; refresh(); } }, showAll ? "Chỉ xem 5 căn đầu" : `Xem tất cả ${list.length} căn`),
    h("p", { className: "muted" }, `Khoảng cách là đường chim bay nhân ${num(meta.params.road_factor, 1)}; vòng tròn trên bản đồ đã thu nhỏ theo hệ số này. Bạn là người quyết định cuối cùng; hãy xem nhà và kiểm tra giấy tờ trước khi đặt cọc.`),
  ] : emptyState();
  box.replaceChildren(...[...view, ...out].flat().filter(Boolean));
  box.scrollTop = scroll;
}

// ---------- Bản đồ ----------
let map, layer, placeLayer;
function initMap() {
  map = L.map("map").fitBounds(meta.apartments.map((a) => [a.lat, a.lon]), { padding: [20, 20] });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
  placeLayer = L.layerGroup().addTo(map);
  map.on("click", (e) => { if (adding) addPlace(e.latlng); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && adding) setAdding(adding); });
  drawPlaces();
}
function drawPlaces() {
  placeLayer.clearLayers();
  for (const p of form.places) {
    const pin = L.marker([p.lat, p.lon], { draggable: true, zIndexOffset: 2000, title: placeName(p), alt: placeName(p),
      icon: L.divIcon({ className: "place-pin", html: h("span", { className: p.kind }, placeName(p)), iconSize: [0, 0] }) }).addTo(placeLayer);
    // khoảng cách ước tính = chim bay x hệ số, nên bán kính vẽ phải chia lại cho hệ số để khớp với kết quả
    const ring = p.max_km > 0 && p.max_km <= 100 && L.circle([p.lat, p.lon], { radius: p.max_km / meta.params.road_factor * 1000,
      color: COLORS[p.kind], weight: 2, fillOpacity: .1, interactive: false }).addTo(placeLayer).bringToBack();
    if (ring) pin.on("drag", () => ring.setLatLng(pin.getLatLng()));
    pin.on("dragend", () => { const q = pin.getLatLng().wrap(); p.lat = q.lat; p.lon = q.lng; pin.setLatLng(q); changed(); });
  }
}
function tip(title, detail) { return h("div", {}, h("b", {}, title), h("br"), detail); }
function drawMarkers() {
  layer.clearLayers();
  const dot = (id, color, detail, opacity) => {
    const a = apt.get(id);
    return L.circleMarker([a.lat, a.lon], { radius: 5, color: "#fff", weight: 1, fillColor: color, fillOpacity: opacity, bubblingMouseEvents: true })
      .bindTooltip(tip(`${a.title}, ${ty(a.price_vnd)}`, detail)).addTo(layer);
  };
  if (!result) { meta.apartments.forEach((a) => dot(a.id, "#5b6b72", `${num(a.size_m2)} m²`, .7)); legend([["#5b6b72", "Căn hộ"]]); return; }
  result.infeasible.forEach((d) => dot(d.id, "#a9b4b8", d.reasons.map((r) => r.detail).join("; "), .7));
  result.dominated.forEach((d) => dot(d.id, "#c58b1b", `Thua ${apt.get(d.dominated_by).title}`, .9));
  const sel = result.ranked.find((r) => r.id === selected);
  if (sel && step === 3) {
    const a = apt.get(sel.id), here = [a.lat, a.lon], km = meta.params.amenity_radius_km;
    for (const p of form.places)
      L.polyline([here, [p.lat, p.lon]], { color: COLORS[p.kind], weight: 2, dashArray: "6 6", interactive: false }).addTo(layer);
    L.circle(here, { radius: km * 1000, color: "#0b6b5d", weight: 1, fillOpacity: .06, interactive: false }).addTo(layer);
    for (const m of meta.amenities)
      if (map.distance(here, [m.lat, m.lon]) <= km * 1000)
        L.circleMarker([m.lat, m.lon], { radius: 5, color: "#3b5bb5", weight: 2, fillColor: "#fff", fillOpacity: 1 }).bindTooltip(tip(m.name, m.kind)).addTo(layer);
  }
  ranked().forEach((r) => {
    const a = apt.get(r.id), n = rankOf(r), on = r.id === selected && step === 3;
    const size = n <= 5 || on ? 30 : 22;
    L.marker([a.lat, a.lon], { zIndexOffset: on ? 1500 : 1000 - n, alt: `Hạng ${n}: ${a.title}`,
      icon: L.divIcon({ className: `pin${on ? " on" : ""}`, html: String(n), iconSize: [size, size] }) })
      .bindTooltip(tip(`${a.title}, ${ty(a.price_vnd)}`, `Hạng ${n}, ${num(a.size_m2)} m²`))
      .on("click", (e) => { if (adding) return addPlace(e.latlng); if (step !== 3) go(3); select(r.id, true); }).addTo(layer);
  });
  legend([["#0b6b5d", "Được xếp hạng (số là hạng)"], ["#c58b1b", "Kém hơn hẳn căn khác"], ["#a9b4b8", "Không đạt điều kiện"],
    ...(sel && step === 3 ? [["#3b5bb5", "Tiện ích gần căn đang chọn"]] : [])]);
}
function legend(items) {
  $("legend").replaceChildren(...items.map(([c, t]) => h("div", {}, h("span", { className: "dot", style: `background:${c}` }), t)));
}

// ---------- Điều hướng ----------
function go(n) {
  if (adding) setAdding(adding); // rời bước thì hủy thao tác thêm địa điểm
  step = n;
  document.querySelectorAll("nav button").forEach((b) => {
    if (Number(b.dataset.step) === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
  });
  $("next").textContent = ["Tiếp: ưu tiên", "Xem gợi ý", "Đổi ưu tiên"][n - 1];
  $("content").replaceChildren(...(n === 1 ? renderNeeds() : n === 2 ? renderPriorities() : []));
  if (n === 1) renderPlaces();
  $("content").scrollTop = 0;
  if (n === 3 && stale) compute();
  refresh();
  $("content").focus({ preventScroll: true });
}

(async function start() {
  try {
    const res = await fetch("api/meta");
    if (!res.ok) throw new Error(res.status);
    meta = await res.json();
  } catch (e) {
    fail("Không tải được dữ liệu. Hãy chạy scripts/make_apartments.py rồi khởi động lại máy chủ."); return;
  }
  apt = new Map(meta.apartments.map((a) => [a.id, a]));
  restore();
  initMap();
  document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.step))));
  $("next").addEventListener("click", () => go([2, 3, 2][step - 1]));
  go(1);
  compute();
})();
