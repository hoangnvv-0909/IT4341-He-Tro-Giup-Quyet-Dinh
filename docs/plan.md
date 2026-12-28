# Plan: web gợi ý mua căn hộ (HP-DSS)

Mô tả đúng code hiện tại (cập nhật 28/12/2026). Kế hoạch chung của đề tài: `KeHoach_DSS_MuaNha.md`. Thiết kế dữ liệu: `db_schema.md`.

## 1. Mục tiêu
App trợ giúp chọn căn hộ, gồm bản đồ, ô nhập nhu cầu và màn gợi ý có giải thích. Người dùng tự quyết định; app chỉ xếp hạng và nêu lý do.

**Đã chốt**
- FastAPI + web JS thuần + Leaflet, không cần bước build.
- 6 tiêu chí c1-c6, không xét vay nợ (theo `db_schema.md`).
- Trọng số nhập bằng thanh trượt, hoặc AHP ở mục nâng cao.
- WSM là phương pháp chính, vì điểm tách được thành đóng góp từng tiêu chí; TOPSIS để đối chứng.
- Dữ liệu giả lập: 150 căn, 10 khu vực Hà Nội, seed cố định.

## 2. Trải nghiệm người dùng
1. **Nhu cầu:** ghim 1-8 nơi làm/nơi học trên bản đồ, mỗi nơi có số ngày đi mỗi tuần và số km mong muốn (có thể bỏ trống); nhập ngân sách, chi tiêu tháng, phòng ngủ, diện tích, giấy tờ, khu vực.
2. **Ưu tiên:** 6 thanh trượt 0-9, hoặc 15 câu so sánh cặp AHP kèm CR (cảnh báo khi CR ≥ 0,1).
3. **Gợi ý:** các căn đứng đầu, điểm mạnh/yếu, cảnh báo, so sánh 2-3 căn, lý do các căn khác bị loại. Không còn căn nào thì gợi ý ràng buộc nên nới.

## 3. Luồng tính toán
| Bước | Cách làm |
|---|---|
| Đặc trưng | Khoảng cách = haversine × 1,3. c2 = trung bình tới các nơi, trọng số là số ngày/tuần, sàn 0,5 km. c6 = số tiện ích trong 1 km |
| F1 Hội | R1 tổng chi gồm phí 2% ≤ ngân sách; R3 phòng ngủ; R4 pháp lý; R5 khu vực. Ghi mọi lý do vi phạm |
| R6 Vùng giao | Trong các căn đạt R1, R3-R5, giữ căn nằm trong nhiều vòng tròn nhất. Có thể tắt |
| Chuẩn hóa | Tuyến tính, một lần trên tập còn lại. c1, c2 càng thấp càng tốt; c3 gần diện tích lý tưởng; c4-c6 càng cao càng tốt |
| F2 Trội | Loại căn bị trội, ghi căn trội hơn nó |
| F3 Trọng số | Thanh trượt chia tổng, hoặc AHP |
| F4 Xếp hạng | WSM; TOPSIS và hệ số Spearman để đối chứng |
| F5 Cảnh báo | Luật trong `config/rules.json`: tiền còn lại dưới 6 tháng chi tiêu; giấy tờ ở đúng mức tối thiểu |

**Quy ước của R6**
- Mức "nhiều vòng nhất" lấy từ chính các căn đang xét, nên R6 không bao giờ làm rỗng danh sách.
- Các vòng có giá trị như nhau, không phụ thuộc số ngày đi.
- Bán kính vẽ trên bản đồ = số km mong muốn / 1,3, để hình vẽ khớp với kết quả lọc.
- Khi không căn nào nằm trong mọi vòng, API trả `expand_km`: số km cần nới thêm cho mỗi vòng.

## 4. Thành phần
| File | Vai trò |
|---|---|
| `web/index.html`, `app.js`, `style.css` | Giao diện 3 bước và bản đồ; input lưu ở `localStorage` |
| `nhatro/api.py` | `GET /api/meta`, `POST /api/recommend`, kiểm tra input, phục vụ `web/` |
| `nhatro/recommend.py` | Toàn bộ luồng ở mục 3, không phụ thuộc web |
| `nhatro/mcdm.py` | Chuẩn hóa, AHP, WSM, TOPSIS, lọc trội |
| `nhatro/engine.py` | Dùng hàm `spearman`; phần còn lại là bản 8 tiêu chí ban đầu |
| `nhatro/db.py`, `scripts/make_apartments.py` | Lược đồ SQLite, đọc và sinh dữ liệu |
| `config/params.json`, `config/rules.json` | Tham số giả định và luật cảnh báo |

## 5. Tiến độ
- [x] Dữ liệu giả lập và SQLite
- [x] Luồng F1-F5, API
- [x] Giao diện 3 bước và bản đồ
- [x] Nhiều nơi làm/nơi học
- [x] Số km mong muốn, vòng tròn, R6
- [x] README, đưa lên GitHub
- [ ] Vẽ lại `db_schema.png` (chưa có `buyer_places`, R6)
- [ ] Sửa báo cáo cho khớp code (báo cáo còn phần vay nợ, một nơi làm, chưa có R6)
- [ ] Thay dữ liệu giả lập bằng dữ liệu thật, nếu đề tài yêu cầu

**Ngoài phạm vi hiện tại:** đăng nhập, lưu lịch sử chạy (`buyers`, `runs`, `run_*` mới có trong thiết kế), tìm địa chỉ bằng chữ, khoảng cách theo đường thật, vay nợ, Monte Carlo.

## 6. Kiểm chứng
`.venv\Scripts\python -m pytest -q` kiểm tra:
- WSM khớp ví dụ 4 căn trong `KeHoach_DSS_MuaNha.md`; sinh dữ liệu hai lần cho kết quả giống nhau.
- Mỗi căn thuộc đúng một nhóm: xếp hạng, bị trội hoặc bị loại; căn được xếp hạng thỏa mọi ràng buộc.
- c2 đúng trung bình theo số ngày; R6 giữ đúng vùng giao, không làm rỗng danh sách, tắt được.
- Gợi ý nới ràng buộc dùng được; AHP và CR; luật cảnh báo; API từ chối input sai.

Kiểm tra tay sau khi sửa giao diện: thêm/kéo/xóa địa điểm, đổi số km, bật/tắt R6, đổi trọng số, bấm thẻ và marker, so sánh căn, ngân sách quá thấp, màn hình hẹp.
