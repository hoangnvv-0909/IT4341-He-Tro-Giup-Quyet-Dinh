"""Sinh dữ liệu căn hộ GIẢ LẬP cho HP-DSS (không phải giá thị trường thật).

Chạy: python scripts/make_apartments.py  ->  data/hpdss.sqlite (ghi đè file cũ)
Tâm khu vực gần đúng theo Hà Nội; căn hộ, tiện ích và giá đều do script sinh ra.
"""
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backend.db import DB_PATH, DDL  # noqa: E402

N_APARTMENTS = 150
# tên, vùng, an ninh, lat, lon, đơn giá (triệu/m2), số tiện ích
AREAS = [
    ("Ba Đình", "trung_tam", 5, 21.0340, 105.8230, 88, 20),
    ("Đống Đa", "trung_tam", 4, 21.0130, 105.8270, 82, 20),
    ("Hai Bà Trưng", "trung_tam", 4, 21.0060, 105.8560, 78, 18),
    ("Cầu Giấy", "vong_giua", 4, 21.0320, 105.7900, 72, 18),
    ("Thanh Xuân", "vong_giua", 4, 20.9950, 105.8080, 66, 16),
    ("Nam Từ Liêm", "vong_giua", 4, 21.0150, 105.7650, 60, 13),
    ("Hoàng Mai", "vong_giua", 3, 20.9780, 105.8480, 48, 12),
    ("Long Biên", "ngoai_thanh", 3, 21.0370, 105.8900, 50, 11),
    ("Hà Đông", "ngoai_thanh", 3, 20.9650, 105.7700, 44, 12),
    ("Bắc Từ Liêm", "ngoai_thanh", 3, 21.0600, 105.7650, 46, 9),
]
KINDS = ["Trường học", "Chợ / siêu thị", "Bệnh viện / phòng khám", "Công viên", "Bến xe buýt / metro"]
SPREAD = 0.0075  # độ lệch chuẩn vị trí, khoảng 0,8 km


def build(path=DB_PATH, seed: int = 42) -> None:
    rng = np.random.default_rng(seed)

    def near(lat, lon):
        dlat, dlon = np.clip(rng.normal(0, SPREAD, 2), -2 * SPREAD, 2 * SPREAD)
        return round(float(lat + dlat), 6), round(float(lon + dlon), 6)

    amenities, apartments = [], []
    for name, _, _, lat, lon, _, n in AREAS:
        for k in range(n):
            kind = KINDS[k % len(KINDS)]
            amenities.append((f"{kind} {name} {k // len(KINDS) + 1}", kind, *near(lat, lon)))
    for i in range(N_APARTMENTS):
        area_id = i % len(AREAS) + 1
        name, _, _, lat, lon, unit, _ = AREAS[area_id - 1]
        size = round(float(np.clip(rng.lognormal(np.log(70), 0.28), 35, 150)), 1)
        bedrooms = 1 if size < 45 else int(np.clip(round(size / 32 + rng.normal(0, 0.4)), 1, 4))
        legal = int(rng.choice([1, 2, 3, 4, 5], p=[0.05, 0.10, 0.25, 0.25, 0.35]))
        # giấy tờ yếu thì rẻ hơn, tạo đánh đổi giữa giá và pháp lý
        price = size * unit * (0.75 + 0.0625 * legal) * rng.lognormal(0, 0.10)
        apartments.append((area_id, f"Căn hộ {name} {i // len(AREAS) + 1:02d}", *near(lat, lon),
                           int(round(price / 10) * 10_000_000), size, bedrooms, legal))

    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.unlink(missing_ok=True)
    with closing(sqlite3.connect(path)) as con, con:
        con.execute("PRAGMA foreign_keys = ON")
        con.executescript(DDL)
        con.executemany("INSERT INTO areas (name, zone, security_level) VALUES (?,?,?)", [a[:3] for a in AREAS])
        con.executemany("INSERT INTO amenities (name, kind, lat, lon) VALUES (?,?,?,?)", amenities)
        con.executemany("INSERT INTO apartments (area_id, title, lat, lon, price_vnd, size_m2, bedrooms, legal_level)"
                        " VALUES (?,?,?,?,?,?,?,?)", apartments)


if __name__ == "__main__":
    build()
    sys.stdout.reconfigure(encoding="utf-8")
    print(f"Đã tạo {DB_PATH}")
