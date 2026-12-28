# DB schema HP-DSS (bản nháp 1)

CSDL: SQLite. Bám theo báo cáo giữa kỳ, **bỏ toàn bộ phần vay nợ**.

## 1. Sơ đồ

```mermaid
erDiagram
    areas ||--o{ apartments : "chứa"
    areas ||--o{ buyer_areas : "được chấp nhận"
    buyers ||--o{ buyer_areas : "chấp nhận"
    buyers ||--o{ ahp_judgments : "so sánh cặp"
    buyers ||--|{ buyer_places : "đi lại"
    criteria ||--o{ ahp_judgments : "tiêu chí a, b"
    buyers ||--o{ runs : "chạy"
    runs ||--o{ run_weights : "trọng số"
    criteria ||--o{ run_weights : ""
    runs ||--o{ run_results : "kết quả"
    apartments ||--o{ run_results : ""
    run_results ||--o{ run_scores : "điểm tiêu chí"
    criteria ||--o{ run_scores : ""
    run_results ||--o{ run_violations : "lý do loại"
    run_results ||--o{ run_warnings : "cảnh báo"

    areas {
        int id PK
        text name
        text zone "trung_tam, vong_giua, ngoai_thanh"
        int security_level "c5, 1-5"
    }
    apartments {
        int id PK
        int area_id FK
        text title
        real lat
        real lon
        int price_vnd "c1"
        real size_m2 "c3"
        int bedrooms "R3"
        int legal_level "c4 và R4, 1-5"
    }
    amenities {
        int id PK
        text name
        text kind
        real lat
        real lon
    }
    buyers {
        int id PK
        text name
        int budget_vnd "R1"
        int monthly_expense_vnd "luật quỹ dự phòng"
        int min_bedrooms "R3"
        real ideal_size_m2 "x0 của c3"
        int min_legal_level "R4"
        int zone_only "R6, bật/tắt"
    }
    buyer_places {
        int id PK
        int buyer_id FK
        text name
        text kind "work, school"
        real lat
        real lon
        int days_per_week "trọng số của c2, 1-7"
        real max_km "R6, bán kính mong muốn, NULL = không giới hạn"
    }
    buyer_areas {
        int buyer_id PK, FK
        int area_id PK, FK
    }
    criteria {
        text code PK "c1-c6"
        text name
        text unit
        text kind "benefit, cost, target, ordinal"
    }
    ahp_judgments {
        int buyer_id PK, FK
        text criterion_a PK, FK
        text criterion_b PK, FK
        real value "a so với b"
    }
    runs {
        int id PK
        int buyer_id FK
        text created_at
        text inputs_json "bản chụp hồ sơ và tham số"
        real consistency_ratio
    }
    run_weights {
        int run_id PK, FK
        text criterion_code PK, FK
        real weight
    }
    run_results {
        int run_id PK, FK
        int apartment_id PK, FK
        text status "infeasible, dominated, ranked"
        int dominated_by FK
        int total_cost_vnd
        real wsm_score
        int wsm_rank
        real topsis_score
        int topsis_rank
    }
    run_scores {
        int run_id PK, FK
        int apartment_id PK, FK
        text criterion_code PK, FK
        real raw_value
        real normalized_value
    }
    run_violations {
        int run_id PK, FK
        int apartment_id PK, FK
        text constraint_code PK "R1, R3, R4, R5, R6"
        text detail
    }
    run_warnings {
        int run_id PK, FK
        int apartment_id PK, FK
        text rule_code PK
        text message
    }
```

`amenities` không có khóa ngoại: số tiện ích (c6) được đếm theo bán kính từ tọa độ căn hộ.

## 2. Bảng nào phục vụ bước nào

| Bước | Đọc | Ghi |
|---|---|---|
| F1 Lọc hội | `apartments`, `buyers`, `buyer_areas` | `run_results`, `run_violations` |
| F2 Lọc trội | `apartments`, `areas`, `amenities`, `buyers`, `buyer_places`, `criteria` | `run_scores`, `run_results.dominated_by` |
| F3 AHP | `ahp_judgments` | `run_weights`, `runs.consistency_ratio` |
| F4 Xếp hạng | `run_scores`, `run_weights` | điểm và hạng trong `run_results` |
| F5 Cảnh báo | `run_results`, `apartments`, `buyers` | `run_warnings` |

## 3. Phần vay nợ đã bỏ

- Không lưu: tỷ lệ vay λ, kỳ hạn T, lãi suất r, λ_max, ngưỡng θ, thu nhập I, khoản trả góp M.
- Bỏ ràng buộc R2 và luật "Trả góp sát ngưỡng".
- R1 còn `giá + phí giao dịch ≤ budget_vnd`, trong đó `budget_vnd` là tổng tiền người mua có.
- Luật "Quỹ dự phòng mỏng" còn `budget_vnd − total_cost_vnd < 6 × monthly_expense_vnd`.

## 4. Quy ước

- Tiền lưu bằng số nguyên VND, giao diện đổi sang tỷ đồng.
- Tọa độ theo chuẩn WGS 84 (EPSG:4326), độ thập phân, 6 chữ số lẻ; `lat` là vĩ độ, `lon` là kinh độ. Leaflet/Folium nhận `[lat, lon]`, còn GeoJSON (RFC 7946) dùng `[lon, lat]`.
- c2 là khoảng cách trung bình tới các nơi làm, nơi học của người mua (`buyer_places`), trọng số là số ngày đi mỗi tuần.
- R6 (vùng giao tốt nhất): mỗi địa điểm có một vòng tròn bán kính `max_km`. Trong các căn đạt R1, R3-R5, chỉ giữ căn nằm trong nhiều vòng nhất; mức này tính theo từng lần chạy nên không làm rỗng tập khả thi.
- Khoảng cách (c2) và số tiện ích (c6) phụ thuộc người mua hoặc tham số, nên không lưu ở `apartments` mà tính khi chạy và ghi vào `run_scores.raw_value`.
- Mỗi cặp tiêu chí chỉ lưu một dòng (`criterion_a < criterion_b`), 6 tiêu chí là 15 dòng. Chiều ngược lại là `1/value`.
- Đóng góp của tiêu chí trong WSM = `weight × normalized_value`, không lưu riêng.
- Phí giao dịch, bán kính tiện ích, danh mục mô hình và nội dung luật nằm ở file cấu hình. Giá trị đã dùng được chụp lại trong `runs.inputs_json`.

## 5. DDL

```sql
PRAGMA foreign_keys = ON;  -- phải bật lại ở mỗi kết nối SQLite

CREATE TABLE areas (
    id             INTEGER PRIMARY KEY,
    name           TEXT NOT NULL UNIQUE,
    zone           TEXT NOT NULL CHECK (zone IN ('trung_tam', 'vong_giua', 'ngoai_thanh')),
    security_level INTEGER NOT NULL CHECK (security_level BETWEEN 1 AND 5)
);

CREATE TABLE apartments (
    id          INTEGER PRIMARY KEY,
    area_id     INTEGER NOT NULL REFERENCES areas(id),
    title       TEXT NOT NULL,
    lat         REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lon         REAL NOT NULL CHECK (lon BETWEEN -180 AND 180),
    price_vnd   INTEGER NOT NULL CHECK (price_vnd > 0),
    size_m2     REAL NOT NULL CHECK (size_m2 > 0),
    bedrooms    INTEGER NOT NULL CHECK (bedrooms >= 0),
    legal_level INTEGER NOT NULL CHECK (legal_level BETWEEN 1 AND 5)
);
CREATE INDEX idx_apartments_area ON apartments(area_id);

CREATE TABLE amenities (
    id   INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    lat  REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lon  REAL NOT NULL CHECK (lon BETWEEN -180 AND 180)
);

CREATE TABLE buyers (
    id                  INTEGER PRIMARY KEY,
    name                TEXT NOT NULL,
    budget_vnd          INTEGER NOT NULL CHECK (budget_vnd > 0),
    monthly_expense_vnd INTEGER NOT NULL CHECK (monthly_expense_vnd >= 0),
    min_bedrooms        INTEGER NOT NULL CHECK (min_bedrooms >= 0),
    ideal_size_m2       REAL NOT NULL CHECK (ideal_size_m2 > 0),
    min_legal_level     INTEGER NOT NULL DEFAULT 3 CHECK (min_legal_level BETWEEN 1 AND 5),
    zone_only           INTEGER NOT NULL DEFAULT 1 CHECK (zone_only IN (0, 1))
);

CREATE TABLE buyer_places (
    id            INTEGER PRIMARY KEY,
    buyer_id      INTEGER NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    kind          TEXT NOT NULL CHECK (kind IN ('work', 'school')),
    lat           REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lon           REAL NOT NULL CHECK (lon BETWEEN -180 AND 180),
    days_per_week INTEGER NOT NULL CHECK (days_per_week BETWEEN 1 AND 7),
    max_km        REAL CHECK (max_km > 0)
);
CREATE INDEX idx_buyer_places_buyer ON buyer_places(buyer_id);

CREATE TABLE buyer_areas (
    buyer_id INTEGER NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
    area_id  INTEGER NOT NULL REFERENCES areas(id),
    PRIMARY KEY (buyer_id, area_id)
);

CREATE TABLE criteria (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    unit TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('benefit', 'cost', 'target', 'ordinal'))
);

INSERT INTO criteria (code, name, unit, kind) VALUES
    ('c1', 'Giá bán', 'VND', 'cost'),
    ('c2', 'Khoảng cách tới nơi làm, nơi học', 'km', 'cost'),
    ('c3', 'Diện tích sử dụng', 'm2', 'target'),
    ('c4', 'Tình trạng pháp lý', 'thang 1-5', 'ordinal'),
    ('c5', 'An ninh khu vực', 'thang 1-5', 'ordinal'),
    ('c6', 'Số tiện ích xung quanh', 'điểm', 'benefit');

CREATE TABLE ahp_judgments (
    buyer_id    INTEGER NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
    criterion_a TEXT NOT NULL REFERENCES criteria(code),
    criterion_b TEXT NOT NULL REFERENCES criteria(code),
    value       REAL NOT NULL CHECK (value > 0),
    PRIMARY KEY (buyer_id, criterion_a, criterion_b),
    CHECK (criterion_a < criterion_b)
);

CREATE TABLE runs (
    id                INTEGER PRIMARY KEY,
    buyer_id          INTEGER NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
    created_at        TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    inputs_json       TEXT NOT NULL,
    consistency_ratio REAL
);
CREATE INDEX idx_runs_buyer ON runs(buyer_id);

CREATE TABLE run_weights (
    run_id         INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
    criterion_code TEXT NOT NULL REFERENCES criteria(code),
    weight         REAL NOT NULL CHECK (weight BETWEEN 0 AND 1),
    PRIMARY KEY (run_id, criterion_code)
);

CREATE TABLE run_results (
    run_id         INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
    apartment_id   INTEGER NOT NULL REFERENCES apartments(id),
    status         TEXT NOT NULL CHECK (status IN ('infeasible', 'dominated', 'ranked')),
    dominated_by   INTEGER REFERENCES apartments(id),
    total_cost_vnd INTEGER NOT NULL,
    wsm_score      REAL,
    wsm_rank       INTEGER,
    topsis_score   REAL,
    topsis_rank    INTEGER,
    PRIMARY KEY (run_id, apartment_id),
    CHECK ((status = 'dominated') = (dominated_by IS NOT NULL)),
    CHECK (dominated_by <> apartment_id)
);

CREATE TABLE run_scores (
    run_id           INTEGER NOT NULL,
    apartment_id     INTEGER NOT NULL,
    criterion_code   TEXT NOT NULL REFERENCES criteria(code),
    raw_value        REAL NOT NULL,
    normalized_value REAL NOT NULL,
    PRIMARY KEY (run_id, apartment_id, criterion_code),
    FOREIGN KEY (run_id, apartment_id) REFERENCES run_results(run_id, apartment_id) ON DELETE CASCADE
);

CREATE TABLE run_violations (
    run_id          INTEGER NOT NULL,
    apartment_id    INTEGER NOT NULL,
    constraint_code TEXT NOT NULL CHECK (constraint_code IN ('R1', 'R3', 'R4', 'R5', 'R6')),
    detail          TEXT NOT NULL,
    PRIMARY KEY (run_id, apartment_id, constraint_code),
    FOREIGN KEY (run_id, apartment_id) REFERENCES run_results(run_id, apartment_id) ON DELETE CASCADE
);

CREATE TABLE run_warnings (
    run_id       INTEGER NOT NULL,
    apartment_id INTEGER NOT NULL,
    rule_code    TEXT NOT NULL,
    message      TEXT NOT NULL,
    PRIMARY KEY (run_id, apartment_id, rule_code),
    FOREIGN KEY (run_id, apartment_id) REFERENCES run_results(run_id, apartment_id) ON DELETE CASCADE
);
```
