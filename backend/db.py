"""Hệ con dữ liệu: lược đồ SQLite (theo docs/db_schema.md) và hàm đọc ra DataFrame."""
from __future__ import annotations

import sqlite3
from contextlib import closing
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "data" / "hpdss.sqlite"
TABLES = ("areas", "apartments", "amenities", "criteria")

DDL = """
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
"""


def load(path: Path = DB_PATH) -> dict[str, pd.DataFrame]:
    """Đọc toàn bộ bảng. `apartments` được nối sẵn tên khu vực và mức an ninh."""
    if not Path(path).exists():
        raise FileNotFoundError(f"Chưa có {path}. Hãy chạy: python scripts/make_apartments.py")
    with closing(sqlite3.connect(path)) as con:
        t = {name: pd.read_sql(f"SELECT * FROM {name} ORDER BY 1", con) for name in TABLES}
        t["apartments"] = pd.read_sql(
            "SELECT a.*, r.name AS area_name, r.security_level FROM apartments a "
            "JOIN areas r ON r.id = a.area_id ORDER BY a.id", con)
    return t
