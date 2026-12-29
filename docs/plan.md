# Plan: web gợi ý mua căn hộ (HP-DSS)

Mô tả đúng code hiện tại (cập nhật 29/12/2026). Kế hoạch chung của đề tài: `KeHoach_DSS_MuaNha.md`. Thiết kế dữ liệu: `db_schema.md`.

## 1. Mục tiêu
App trợ giúp chọn căn hộ, gồm bản đồ, ô nhập nhu cầu và màn gợi ý có giải thích. Người dùng tự quyết định; app chỉ xếp hạng và nêu lý do.

**Đã chốt**
- FastAPI + React (TypeScript, Vite, Mantine) + Leaflet. Bản build nằm sẵn trong `web/`, nên chạy app chỉ cần Python; chỉ người sửa giao diện mới cần Node.
- 6 tiêu chí c1-c6, không xét vay nợ (theo `db_schema.md`).
- Trọng số lấy bằng AHP, 15 câu so sánh cặp. Thanh trượt là chế độ nhanh (cho trọng số trực tiếp).
- CSDL chỉ có 4 bảng dữ liệu nền; hồ sơ người mua và kết quả không lưu (xem `db_schema.md`).
- σ của diện tích tính quanh giá trị lý tưởng x₀, theo công thức slide tr. 82.
- WSM là phương pháp chính, vì điểm tách được thành đóng góp từng tiêu chí; TOPSIS để đối chứng.
- Dữ liệu giả lập: 150 căn, 10 khu vực Hà Nội, seed cố định.

## 2. Trải nghiệm người dùng
1. **Nhu cầu:** ghim 1-8 nơi làm/nơi học trên bản đồ, mỗi nơi có số ngày đi mỗi tuần và số km mong muốn (có thể bỏ trống); nhập ngân sách, chi tiêu tháng, phòng ngủ, diện tích, giấy tờ, khu vực.
2. **Ưu tiên:** 15 câu so sánh cặp AHP, hỏi từng câu; phải trả lời đủ mới tính. Khi CR ≥ 0,1 thì chỉ ra câu lệch nhất để sửa, vẫn cho xem gợi ý. Chế độ nhanh: 6 thanh trượt 0-9.
3. **Gợi ý:** các căn đứng đầu, điểm mạnh/yếu, cảnh báo, so sánh 2-3 căn, lý do các căn khác bị loại. Không còn căn nào thì gợi ý ràng buộc nên nới. Nút "Cách tính" mở ngăn trình bày F1 → R6 → F2 → F3 → F4 → F5 với số liệu thật.

## 3. Luồng tính toán
| Bước | Cách làm |
|---|---|
| Đặc trưng | Khoảng cách = haversine × 1,3. c2 = trung bình tới các nơi, trọng số là số ngày/tuần, sàn 0,5 km. c6 = số tiện ích trong 1 km |
| F1 Hội | R1 tổng chi gồm phí 2% ≤ ngân sách; R3 phòng ngủ; R4 pháp lý; R5 khu vực. Ghi mọi lý do vi phạm |
| R6 Vùng giao (không phải phép hội) | Trong các căn đạt R1, R3-R5, giữ căn nằm trong nhiều vòng tròn nhất. Có thể tắt |
| Chuẩn hóa | Tuyến tính, một lần trên tập còn lại. c1, c2 càng thấp càng tốt; c3 gần diện tích lý tưởng; c4-c6 càng cao càng tốt |
| F2 Trội | Loại căn bị trội, ghi căn trội hơn nó |
| F3 Trọng số | AHP (vector riêng chính, CR), hoặc điểm thanh trượt chia tổng. Câu mâu thuẫn nhất là câu có \|ln(a_ij · w_j / w_i)\| lớn nhất |
| F4 Xếp hạng | WSM; TOPSIS và hệ số Spearman để đối chứng |
| F5 Cảnh báo | Luật trong `config/rules.json`: tiền còn lại dưới 6 tháng chi tiêu; giấy tờ ở đúng mức tối thiểu |

**Quy ước của R6**
- Mức "nhiều vòng nhất" lấy từ chính các căn đang xét, nên R6 không bao giờ làm rỗng danh sách.
- Mức này không phải ngưỡng cố định: nới bán kính có thể làm danh sách **ngắn lại**, khi bắt đầu có căn nằm trong nhiều vòng hơn. Giao diện có nhắc điều này.
- Các vòng có giá trị như nhau, không phụ thuộc số ngày đi.
- Bán kính vẽ trên bản đồ = số km mong muốn / 1,3, để hình vẽ khớp với kết quả lọc.
- Khi không căn nào nằm trong mọi vòng, API trả `expand_km`: số km cần nới thêm cho mỗi vòng.

## 4. Thành phần
| File | Vai trò |
|---|---|
| `frontend/src/` | Mã nguồn giao diện React; input lưu ở `localStorage` |
| `web/` | Bản build của `frontend/`, không sửa tay |
| `backend/api.py` | `GET /api/meta`, `POST /api/recommend`, kiểm tra input, phục vụ `web/` |
| `backend/recommend.py` | Toàn bộ luồng ở mục 3, không phụ thuộc web |
| `backend/mcdm.py` | Chuẩn hóa, AHP, WSM, TOPSIS, lọc trội, hệ số Spearman |
| `backend/db.py`, `scripts/make_apartments.py` | Lược đồ SQLite, đọc và sinh dữ liệu |
| `config/params.json`, `config/rules.json` | Tham số giả định và luật cảnh báo |

## 5. Tiến độ
- [x] Dữ liệu giả lập và SQLite
- [x] Luồng F1-F5, API
- [x] Giao diện 3 bước và bản đồ
- [x] Nhiều nơi làm/nơi học
- [x] Số km mong muốn, vòng tròn, R6
- [x] README, đưa lên GitHub
- [x] Giao diện mới bằng React, AHP hỏi từng câu, ngăn "Cách tính"
- [x] Rút tài liệu CSDL và `db_schema.png` còn 4 bảng thực lưu
- [ ] Sửa báo cáo cho khớp code (báo cáo còn phần vay nợ, một nơi làm, chưa có R6)
- [ ] Thay dữ liệu giả lập bằng dữ liệu thật, nếu đề tài yêu cầu

**Ngoài phạm vi hiện tại:** đăng nhập, lưu hồ sơ và lịch sử chạy, phân tích độ nhạy, tìm địa chỉ bằng chữ, khoảng cách theo đường thật, vay nợ, Monte Carlo.

## 6. Kiểm chứng
`python -m pytest -q` (trong `.venv`) kiểm tra:
- AHP khớp ví dụ trong slide tr. 105-107; WSM khớp ví dụ 4 căn trong `KeHoach_DSS_MuaNha.md`; sinh dữ liệu hai lần cho kết quả giống nhau.
- Mỗi căn thuộc đúng một nhóm: xếp hạng, bị trội hoặc bị loại; căn được xếp hạng thỏa mọi ràng buộc.
- CSDL từ chối loại tiện ích lạ; c2 đúng trung bình theo số ngày; R6 giữ đúng vùng giao, không làm rỗng danh sách, tắt được.
- Gợi ý nới ràng buộc dùng được; AHP, CR và câu mâu thuẫn nhất; luật cảnh báo; API từ chối input sai.

Kiểm tra tay sau khi sửa giao diện: thêm/kéo/xóa địa điểm, đổi số km, bật/tắt R6, trả lời đủ 15 câu, sửa câu mâu thuẫn, chế độ nhanh, mở "Cách tính", bấm thẻ và marker, so sánh căn, ngân sách quá thấp, màn hình hẹp.
