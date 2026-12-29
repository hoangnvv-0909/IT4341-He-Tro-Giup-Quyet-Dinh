# HP-DSS: Hệ trợ giúp quyết định mua căn hộ

Đồ án học phần IT4341 - Hệ trợ giúp quyết định, Đại học Bách khoa Hà Nội.

App web giúp một người mua chọn căn hộ chung cư để ở tại Hà Nội. Người mua nhập nhu cầu và mức ưu tiên; app loại các căn không đạt, xếp hạng các căn còn lại và giải thích lý do. Quyết định cuối cùng thuộc về người mua.

> Dữ liệu 150 căn hộ là **giả lập**, không phải giá thị trường thật.

## Chạy app

Cần Python 3.10 trở lên. Không cần Node, vì giao diện đã được build sẵn trong `web/`. Chạy các lệnh sau trong thư mục gốc của dự án.

macOS, Linux:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn backend.api:app
```

Windows:

```bat
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn backend.api:app
```

Mở http://127.0.0.1:8000. Nền bản đồ OpenStreetMap cần Internet; phần còn lại chạy được khi không có mạng.

## Cách dùng

1. **Nhu cầu:** ghim nơi làm, nơi học trên bản đồ; nhập ngân sách, phòng ngủ, diện tích, giấy tờ, khu vực.
2. **Ưu tiên:** trả lời 15 câu so sánh từng cặp tiêu chí, hoặc kéo thanh trượt ở chế độ nhanh.
3. **Gợi ý:** xem các căn đứng đầu, điểm mạnh/yếu, cảnh báo, so sánh 2-3 căn và lý do các căn khác bị loại. Nút **Cách tính** trình bày từng bước của mô hình với số liệu thật.

## Mô hình

| Bước | Việc                                                                                        | Phương pháp                                             |
| ------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| F1     | Loại căn không đạt ngân sách, phòng ngủ, giấy tờ, khu vực (R1, R3-R5)            | Phương pháp hội                                        |
| R6     | Giữ các căn nằm trong nhiều vòng tròn nhất quanh nơi làm, nơi học; có thể tắt | Vùng giao tốt nhất                                      |
| F2     | Loại căn thua hoặc chỉ bằng một căn khác ở mọi tiêu chí                          | Phương pháp trội                                       |
| F3     | Lấy trọng số của 6 tiêu chí                                                            | AHP, kiểm tra nhất quán bằng CR; hoặc cho trực tiếp |
| F4     | Xếp hạng                                                                                   | WSM; TOPSIS để đối chứng                              |
| F5     | Gắn cảnh báo về quỹ dự phòng và giấy tờ                                            | Luật nếu - thì                                          |

Sáu tiêu chí: giá (c1), đi lại (c2), diện tích (c3), pháp lý (c4), an ninh (c5), tiện ích (c6). App không xét vay nợ. R2 là ràng buộc trả góp trong báo cáo giữa kỳ, đã bỏ.

Khoảng cách được ước tính bằng đường chim bay nhân 1,3. Công thức và quy ước chi tiết ở [docs/plan.md](docs/plan.md).

## Cấu trúc thư mục

```
backend/     Mô hình và API (Python, FastAPI)
  api.py         GET /api/meta, POST /api/recommend, kiểm tra đầu vào, phục vụ web/
  recommend.py   Ghép các bước F1 đến F5
  mcdm.py        Công thức: chuẩn hóa, trội, AHP, WSM, TOPSIS, Spearman
  db.py          Lược đồ SQLite và hàm đọc
frontend/    Mã nguồn giao diện (React, TypeScript, Vite, Mantine, Leaflet)
web/         Bản build của frontend/, không sửa tay
config/      params.json: tham số giả định; rules.json: luật cảnh báo
data/        hpdss.sqlite: CSDL 4 bảng
scripts/     make_apartments.py: sinh dữ liệu giả lập
tests/       Test tự động
docs/        Tài liệu
```

## Phát triển

Các lệnh dưới đây viết cho macOS, Linux; trên Windows thay `.venv/bin/python` bằng `.venv\Scripts\python`.

**Chạy test**

```bash
.venv/bin/python -m pytest -q
```

**Sửa giao diện** (cần Node 20 trở lên): để máy chủ Python chạy ở cổng 8000, rồi mở một cửa sổ lệnh khác:

```bash
cd frontend
npm install
npm run dev      # xem thay đổi ngay khi sửa
npm run build    # ghi bản mới vào web/
```

Sau khi build, commit cả `frontend/` và `web/`.

**Tạo lại dữ liệu** (ghi đè `data/hpdss.sqlite`; seed cố định nên kết quả luôn giống nhau):

```bash
.venv/bin/python scripts/make_apartments.py
```

Sửa file trong `config/` hoặc tạo lại dữ liệu xong thì khởi động lại máy chủ.

## Tài liệu

- [docs/plan.md](docs/plan.md): thiết kế app, luồng tính toán, tiến độ
- [docs/db_schema.md](docs/db_schema.md): thiết kế CSDL
- [docs/KeHoach_DSS_MuaNha.md](docs/KeHoach_DSS_MuaNha.md), [docs/brainstorm_tham_so.md](docs/brainstorm_tham_so.md): ghi chép giai đoạn lên kế hoạch, không còn khớp hẳn với app
- `docs/Báo cáo giữa kỳ hệ trợ quyết định.docx`: cũ hơn app, còn phần vay nợ và chưa có R6
