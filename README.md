# Hệ trợ giúp quyết định mua căn hộ (HP-DSS)

Đồ án học phần IT4341 - Hệ trợ giúp quyết định. App web gợi ý căn hộ theo nhiều tiêu chí, có bản đồ, nơi làm/nơi học và giải thích kết quả.
Dữ liệu trong `data/hpdss.sqlite` là **giả lập** (sinh bởi `scripts/make_apartments.py`), không phải giá thị trường thật.

## Chạy (Windows, Python 3.12)
```
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn nhatro.api:app
```
Mở http://127.0.0.1:8000. Trên Linux/macOS thay `.venv\Scripts\python` bằng `.venv/bin/python`.
Nền bản đồ OpenStreetMap cần Internet; phần còn lại chạy offline.

```
.venv\Scripts\python -m pytest -q                      # chạy test
.venv\Scripts\python scripts\make_apartments.py        # tạo lại dữ liệu (ghi đè file cũ)
```

## Cách dùng
1. **Nhu cầu:** thêm nơi làm, nơi học trên bản đồ kèm số km mong muốn; nhập ngân sách, phòng ngủ, diện tích, giấy tờ, khu vực.
2. **Ưu tiên:** kéo thanh trượt, hoặc so sánh từng cặp (AHP, có kiểm tra nhất quán CR).
3. **Gợi ý:** xem các căn đứng đầu, lý do, cảnh báo, so sánh 2-3 căn và lý do các căn khác bị loại.

## Mô hình
Hội (R1, R3-R6) -> chuẩn hóa -> trội -> trọng số (thanh trượt/AHP) -> WSM, TOPSIS đối chứng -> luật cảnh báo.

- 6 tiêu chí: giá, đi lại, diện tích, pháp lý, an ninh, tiện ích. Không xét vay nợ.
- Đi lại (c2) = khoảng cách trung bình tới các nơi làm, nơi học, trọng số là số ngày đi mỗi tuần.
- Khoảng cách ước tính = đường chim bay x 1,3; vòng tròn trên bản đồ đã chia lại cho hệ số này.
- R6 = vùng giao tốt nhất: chỉ xếp hạng căn nằm trong nhiều vòng tròn nhất có thể.

## Cấu trúc
- `web/` giao diện (JS thuần, Leaflet trong `web/vendor/`)
- `nhatro/api.py` `GET /api/meta`, `POST /api/recommend`
- `nhatro/recommend.py` luồng gợi ý; `nhatro/mcdm.py` các phương pháp MCDM; `nhatro/engine.py` hệ số Spearman và bản xếp hạng 8 tiêu chí ban đầu
- `nhatro/db.py` lược đồ SQLite và hàm đọc
- `config/params.json` tham số giả định; `config/rules.json` luật cảnh báo (đổi xong cần khởi động lại máy chủ)
- `docs/` plan của web (`plan.md`), kế hoạch đề tài, lược đồ CSDL, báo cáo giữa kỳ. Ảnh `db_schema.png` và báo cáo giữa kỳ là bản cũ hơn code: chưa có nhiều nơi làm/học và R6; báo cáo còn phần vay nợ.
