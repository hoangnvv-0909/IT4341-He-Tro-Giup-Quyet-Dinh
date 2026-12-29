# Thiết kế CSDL HP-DSS

CSDL: SQLite, file `data/hpdss.sqlite`, tạo bởi `scripts/make_apartments.py`. Tài liệu này chỉ mô tả **các bảng thực sự được lưu**. Ảnh sơ đồ: `db_schema.png`.

## 1. Sơ đồ

```mermaid
erDiagram
    areas ||--o{ apartments : "chứa"

    areas {
        int id PK
        text name UK
        text zone "trung_tam, vong_giua, ngoai_thanh"
        int security_level "c5, 1-5"
    }
    apartments {
        int id PK
        int area_id FK "R5"
        text title
        real lat "c2, c6, R6"
        real lon "c2, c6, R6"
        int price_vnd "c1, R1"
        real size_m2 "c3"
        int bedrooms "R3"
        int legal_level "c4, R4, 1-5"
    }
    amenities {
        int id PK
        text name
        text kind "5 loại"
        real lat "c6"
        real lon "c6"
    }
    criteria {
        text code PK "c1-c6"
        text name
        text unit
        text kind "benefit, cost, target, ordinal"
    }
```

## 2. Vai trò từng bảng

| Bảng | Số dòng | Vai trò |
|---|---|---|
| `areas` | 10 | Khu vực. `security_level` là c5; `zone` chỉ mô tả phạm vi 3 vùng, chưa dùng để tính |
| `apartments` | 150 | Phương án cần chọn |
| `amenities` | 149 | Tiện ích có tọa độ, dùng để đếm c6 |
| `criteria` | 6 | Danh mục tiêu chí. `kind` quyết định cách chuẩn hóa |

## 3. Vì sao thiết kế như vậy

- **An ninh nằm ở `areas`, không ở `apartments`.** An ninh phụ thuộc khu vực; lưu ở từng căn sẽ lặp lại dữ liệu và dễ sai lệch khi sửa.
- **`amenities` không có khóa ngoại.** Một tiện ích ở gần nhiều căn và một căn gần nhiều tiện ích, nhưng quan hệ này suy ra được từ tọa độ và bán kính. Lưu lại sẽ sai ngay khi đổi bán kính.
- **`criteria` không nối với `apartments`.** Đây là danh mục dữ liệu: mô tả tiêu chí, không chứa giá trị của từng căn.
- **Không lưu c2, c6 ở `apartments`.** c2 phụ thuộc nơi làm, nơi học của người mua; c6 phụ thuộc bán kính trong `config/params.json`. Cả hai được tính khi chạy.
- **Miền giá trị kiểm tra bằng `CHECK`** (giá > 0, thang 1-5, tọa độ, các loại cho phép), nên dữ liệu sai không vào được CSDL.

## 4. Dữ liệu không lưu trong CSDL

| Dữ liệu | Nằm ở đâu |
|---|---|
| Hồ sơ người mua: ngân sách, chi tiêu, địa điểm, phòng ngủ, diện tích, giấy tờ, khu vực | Trình duyệt (`localStorage`), gửi kèm mỗi lần gọi `POST /api/recommend` |
| Ưu tiên: 15 câu so sánh cặp hoặc điểm thanh trượt | Như trên |
| Kết quả: trọng số, CR, điểm, hạng, lý do loại, cảnh báo | Tính lại mỗi lần gọi, trả về trong response |
| Tham số giả định, luật cảnh báo | `config/params.json`, `config/rules.json` |

Lưu hồ sơ và lịch sử chạy vào CSDL là hướng mở rộng, ngoài phạm vi demo.

## 5. Quy ước

- Tiền lưu bằng số nguyên VND, giao diện đổi sang tỷ đồng.
- Tọa độ theo chuẩn WGS 84 (EPSG:4326), độ thập phân, 6 chữ số lẻ; `lat` là vĩ độ, `lon` là kinh độ.
- Thang pháp lý và an ninh: 1 thấp nhất, 5 cao nhất; tên từng mức ở `config/params.json`.
- SQLite chỉ kiểm tra khóa ngoại khi bật `PRAGMA foreign_keys = ON`; script tạo dữ liệu bật lệnh này trước khi ghi.

## 6. DDL

Bản gốc ở `backend/db.py`.

```sql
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
    kind TEXT NOT NULL CHECK (kind IN ('Trường học', 'Chợ / siêu thị', 'Bệnh viện / phòng khám',
                                       'Công viên', 'Bến xe buýt / metro')),
    lat  REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lon  REAL NOT NULL CHECK (lon BETWEEN -180 AND 180)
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
```
