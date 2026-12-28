# Brainstorm: tham số đầu vào của người dùng

Ghi chú để thiết kế lại phần quản trị hội thoại. Trạng thái code tính đến ngày 2026-11-17.

## 1. Tham số hiện có (khoảng 35)

### A. Tài chính (sidebar, phần 2): dùng để tính giá nhà tối đa mua được
| Tham số | Mặc định | Vai trò |
|---|---|---|
| Vốn tự có | 1500 triệu | ràng buộc vốn và LTV |
| Thu nhập hộ/tháng | 60 triệu | ràng buộc khả năng trả nợ |
| Nợ đang trả/tháng | 0 | trừ vào ngân sách trả nợ |
| Lãi suất vay | 9.5%/năm | |
| Thời hạn vay | 20 năm | |
| Trả nợ / thu nhập tối đa (DTI) | 40% | |
| Vay tối đa / giá nhà (LTV) | 70% | |

Kết quả: `finance.affordability` trả về giá nhà tối đa và cho biết ràng buộc nào đang chặt (thu nhập hay vốn).

### B. Ràng buộc cứng: lọc theo phương pháp hội (`engine.hard_filter`)
- Có giới hạn theo khả năng chi trả hay không (checkbox)
- Diện tích tối thiểu (m²)
- Khoảng cách tối đa tới trung tâm (km)
- Pháp lý tối thiểu (1-5)
- Mức ngập tối đa (1-5)
- Chọn quận (multiselect)

### C. Mức quan trọng: trọng số cho TOPSIS/PROMETHEE
- 8 thanh trượt thang 0-9: giá, diện tích, khoảng cách, pháp lý, tiện ích, số phòng ngủ, tuổi nhà, mức ngập
- Số phòng ngủ lý tưởng (cho tiêu chí không đơn điệu)

### D. Phân tích
- Phương pháp xếp hạng: TOPSIS hay PROMETHEE II
- Căn cần giải thích "vì sao đứng đầu"
- Tiêu chí để chạy phân tích độ nhạy và top-N căn cần theo dõi

### E. Mua ngay, chờ hay thuê (tab rủi ro)
- Căn tham chiếu, kỳ hạn đánh giá (năm)
- Lãi tiết kiệm/đầu tư, tỷ lệ tiền thuê/năm so với giá nhà
- 3 kịch bản tăng giá (tăng, đi ngang, giảm) kèm 3 xác suất
- Monte Carlo: tăng giá trung bình và độ biến động

## 2. Vấn đề trong code liên quan tới tham số

1. **Thời hạn vay bị bỏ qua ở tab "Mua hay chờ?"**: `scenario.net_worth` luôn dùng `loan_years=20` mặc định; `payoff_table` và `monte_carlo` không truyền giá trị `years` từ sidebar vào.
2. **Không kiểm tra LTV ở tab Tài chính và tab rủi ro**: khoản vay được tính bằng giá trừ vốn, nên có thể vay tới 90% giá nhà dù người dùng đặt LTV là 70%.
3. **So sánh mua với thuê bị lệch**: phương án thuê trừ tiền thuê vào tài sản, còn phương án mua không trừ tiền trả nợ hằng tháng.
4. **Thông số "chờ 1 năm" đang cố định**: số năm chờ (`wait_years`) chưa cho người dùng chỉnh.
5. **Hai bộ tham số tăng giá dùng riêng**: 3 kịch bản và Monte Carlo có thể mâu thuẫn nhau (kỳ vọng của kịch bản khác giá trị trung bình nhập cho Monte Carlo).
6. **Chú thích nói thang 1-9 nhưng thanh trượt bắt đầu từ 0**, trong đó 0 nghĩa là bỏ tiêu chí. Cần ghi rõ.
7. Một số tham số mô hình đang cố định trong code: `PROMETHEE_P_FRAC = 0.3`, chuẩn hóa tuyến tính, Monte Carlo `n=1500` và `seed=42`. Có thể giữ cố định nhưng nên ghi rõ trong tab "Về hệ thống".

## 3. Gợi ý tham số nên thêm

### Thực tế ở Việt Nam
- **Lãi suất ưu đãi rồi thả nổi**: ví dụ 7% trong 2 năm, sau đó lãi tham chiếu cộng biên độ 3.5%. Đây thường là yếu tố quyết định nhất khi vay mua nhà.
- **Chi phí giao dịch**: lệ phí trước bạ 0.5%, công chứng, môi giới, sửa chữa ban đầu. Các khoản này làm giảm vốn thực có.
- **Tăng thu nhập theo năm**: giúp ràng buộc DTI ít khắt khe hơn theo thời gian.
- **Quỹ dự phòng**: giữ lại N tháng chi tiêu, không đưa hết vốn vào nhà.
- **Thời gian dự định ở**: dùng làm kỳ hạn đánh giá mặc định.

### Tiêu chí MCDM
- **Khoảng cách tới chỗ làm hoặc trường của con** thay cho khoảng cách tới trung tâm. Người dùng nhập 1-2 địa điểm.
- **Loại nhà** (chung cư hay nhà đất) làm ràng buộc cứng.
- **Số người trong hộ** để tự gợi ý số phòng ngủ lý tưởng.

### Khẩu vị rủi ro
- **Hệ số Hurwicz α (0-1)**: người dùng tự đặt mức lạc quan và nhận một khuyến nghị duy nhất, thay vì chỉ hiển thị riêng maximax/maximin.
- Nếu slide môn học có Savage (minimax regret) thì có thể thêm.

### Cách nhập trọng số
- **So sánh cặp kiểu AHP thật** ("Giá quan trọng hơn Diện tích bao nhiêu lần?"), có hiển thị CR.
- Hiện `mcdm.ahp_matrix_from_importance` tạo ma trận từ điểm 1-9 nên CR gần như luôn nhất quán; con số CR ít ý nghĩa.

## 4. Giảm gánh nặng nhập liệu

Khoảng 35 tham số là nhiều so với người dùng thật. Hướng đề xuất:
- **Hồ sơ mẫu** điền sẵn trọng số và ràng buộc: "Vợ chồng trẻ, chưa con", "Gia đình 4 người", "Mua để đầu tư".
- **Phần "Nâng cao"** (thu gọn) chứa DTI, LTV, xác suất kịch bản, tham số Monte Carlo.
- Gắn với phần **quản trị hội thoại** trong kiến trúc DSS (slide 1.4) khi trình bày đồ án.

## 5. Việc tiếp theo
- [ ] Sửa lỗi 1-3 ở mục 2 (thời hạn vay, LTV, so sánh mua với thuê)
- [ ] Chọn tham số mới cần thêm ở mục 3
- [ ] Thiết kế hồ sơ mẫu và phần nâng cao
