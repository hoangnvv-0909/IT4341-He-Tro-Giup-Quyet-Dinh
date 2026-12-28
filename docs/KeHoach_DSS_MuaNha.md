# KẾ HOẠCH CHI TIẾT XÂY DỰNG HỆ TRỢ GIÚP QUYẾT ĐỊNH MUA NHÀ Ở

> **Đề tài:** Hệ thống hỗ trợ quyết định mua nhà ở (Housing Purchase Decision Support System — HP-DSS)
>
> **Cơ sở lý thuyết:** Giáo trình *Hệ trợ giúp quyết định* (Trần Đình Khang, NXB Bách khoa Hà Nội, 2016) và bản tổng hợp 4 chương. Mọi lựa chọn trong kế hoạch đều được dẫn chiếu tới mục tương ứng của giáo trình, ký hiệu **[GT §x.y]** theo đánh số của bản tổng hợp.
>
> **Flow thực hiện:** Tìm hiểu → Phân tích → Tạo dataset → Xác định mô hình → Cài đặt

---

## Mục lục

0. [Tổng quan kế hoạch](#0-tổng-quan-kế-hoạch)
1. [Giai đoạn 1 — Tìm hiểu (Báo cáo phân tích)](#1-giai-đoạn-1--tìm-hiểu-intelligence-phase)
2. [Giai đoạn 2 — Phân tích & thiết kế bài toán (Báo cáo phân tích)](#2-giai-đoạn-2--phân-tích--thiết-kế-bài-toán-design-phase)
3. [Giai đoạn 3 — Hướng dẫn tạo dataset giả lập](#3-giai-đoạn-3--hướng-dẫn-tạo-dataset-giả-lập)
4. [Giai đoạn 4 — Tổng hợp mô hình & guideline lựa chọn](#4-giai-đoạn-4--tổng-hợp-mô-hình--guideline-lựa-chọn)
5. [Giai đoạn 5 — Kế hoạch cài đặt](#5-giai-đoạn-5--kế-hoạch-cài-đặt)
6. [Lịch trình tổng thể & rủi ro dự án](#6-lịch-trình-tổng-thể--rủi-ro-dự-án)
7. [Phụ lục](#7-phụ-lục)

---

# 0. Tổng quan kế hoạch

## 0.1. Mục tiêu

Xây dựng một DSS **tương tác, linh hoạt, có khả năng thích nghi** [GT §2.3.1], giúp một người (hoặc một hộ gia đình) chọn ra căn nhà phù hợp nhất từ tập 100–200 căn ứng viên, dựa trên:

- **Dữ liệu** khách quan về các căn nhà (giá, diện tích, vị trí, pháp lý…);
- **Mô hình** định lượng: đa tiêu chí (MCDM), quyết định trong điều kiện rủi ro và không chắc chắn, mô phỏng;
- **Tri thức** dạng luật (pháp lý, tài chính, heuristic chuyên gia);
- **Giao diện hội thoại** cho phép người dùng điều chỉnh ưu tiên và xem giải thích.

Nguyên tắc xuyên suốt: **hệ thống hỗ trợ chứ không thay thế người quyết định**, và người dùng giữ quyền quyết định cuối cùng [GT §1.1, §2.4 đặc tính 10].

## 0.2. Ánh xạ flow đề tài với quy trình chuẩn của giáo trình

| Flow đề tài | Giai đoạn ra quyết định (Newell & Simon) [GT §3.3] | Bước mô hình hóa [GT §4.1.2] | Quy trình phát triển DSS [GT §5.2.3] |
|---|---|---|---|
| 1. Tìm hiểu | Tìm hiểu (Intelligence): mục tiêu, dữ liệu, nhận diện & phân loại vấn đề, phạm vi | — | Lập kế hoạch, Nghiên cứu khảo sát |
| 2. Phân tích | Phân tích/Thiết kế (Design): tiêu chuẩn, phương án, dự đoán hậu quả | Phân tích bài toán: thực thể, biến, ràng buộc | Phân tích |
| 3. Tạo dataset | (Thu thập & chuẩn hóa dữ liệu) [GT §1.3] | — | Thiết kế (hệ con dữ liệu) |
| 4. Xác định mô hình | Thiết kế → Lựa chọn | Phát triển mô hình ban đầu, đo hiệu quả, mô hình cuối | Thiết kế (hệ con mô hình) |
| 5. Cài đặt | Lựa chọn (Choice): tính toán, kiểm tra, chọn phương án | — | Xây dựng & thử nghiệm, Triển khai, Bảo trì, Thích ứng |

Quá trình là **lặp** [GT §3.3.3, §5.2.4]: kết quả của giai đoạn sau có thể đưa ta quay lại giai đoạn trước (ví dụ: khi chạy mô hình mới phát hiện thiếu một tiêu chí).

## 0.3. Sản phẩm bàn giao (deliverables)

| Mã | Sản phẩm | Giai đoạn |
|---|---|---|
| D1 | Báo cáo Tìm hiểu (problem statement, phân tích môi trường) | 1 |
| D2 | Báo cáo Phân tích (mô hình bài toán, hệ tiêu chí, lưu đồ ảnh hưởng, yêu cầu hệ thống) | 2 |
| D3 | Bộ dữ liệu giả lập 150 căn + data dictionary + script sinh dữ liệu | 3 |
| D4 | Báo cáo lựa chọn mô hình + notebook kiểm chứng | 4 |
| D5 | Mã nguồn DSS (4 hệ con) + giao diện + test | 5 |
| D6 | Báo cáo đánh giá (độ nhạy, so sánh phương pháp, đánh giá người dùng) | 5 |

---

# 1. Giai đoạn 1 — Tìm hiểu (Intelligence Phase)

> *Phần này được viết dưới dạng một báo cáo phân tích. Theo [GT §3.3.1], giai đoạn tìm hiểu gồm: xác định mục tiêu, thu thập dữ liệu, nhận diện và phân loại vấn đề, xác lập phạm vi và biểu diễn bài toán. Giáo trình nhấn mạnh: "Sai ở bước định hình bài toán sẽ làm mọi tính toán sau đó kém giá trị" [GT Kết luận Chương 2].*

## 1.1. Bối cảnh và động cơ

Mua nhà ở là một trong những quyết định tài chính lớn nhất trong đời của một cá nhân hay hộ gia đình. Quyết định này có những đặc điểm sau:

1. **Giá trị lớn, khó đảo ngược.** Giao dịch thường chiếm phần lớn tài sản tích lũy và kéo theo khoản vay dài hạn (10–25 năm). Chi phí giao dịch (thuế, phí, môi giới) khiến việc "mua sai rồi bán lại" rất tốn kém. Theo phân loại phạm vi ứng dụng [GT §2.8], đây là một **quyết định mang tính chiến lược** ở cấp cá nhân/hộ gia đình (đầu tư dài hạn), đồng thời có thành phần **chiến thuật** (lập ngân sách, cơ cấu khoản vay).
2. **Nhiều tiêu chí xung đột.** Giá thấp thường đi kèm vị trí xa trung tâm hoặc pháp lý kém; vị trí tốt thì giá cao, diện tích nhỏ. Không có phương án nào tốt nhất trên mọi tiêu chí → đây chính là bối cảnh của **ra quyết định đa thuộc tính** [GT §4.4].
3. **Thông tin bất đối xứng và không đầy đủ.** Tin rao có thể sai lệch; các thông tin về pháp lý, quy hoạch, chất lượng xây dựng khó kiểm chứng; giá tương lai và lãi suất là biến ngẫu nhiên.
4. **Ưu tiên chủ quan, mờ, thay đổi.** Người mua thường không phát biểu được trọng số chính xác ("vị trí quan trọng hơn diện tích nhiều"), và ưu tiên thay đổi trong quá trình tìm hiểu thị trường.
5. **Thường có nhiều người cùng quyết định** (vợ/chồng, cha mẹ hỗ trợ tài chính) với ưu tiên khác nhau → có yếu tố **quyết định nhóm** [GT §5.2.5].

## 1.2. Vì sao cần DSS, mà không phải TPS hay MIS?

Đối chiếu với bảng so sánh TPS – MIS – DSS [GT §2.1.2]:

| Tiêu chí [GT §2.1.2] | Đặc điểm bài toán mua nhà | Hệ phù hợp |
|---|---|---|
| Mục tiêu | Phân tích và **lựa chọn** một căn trong nhiều căn | DSS |
| Loại vấn đề | **Bán cấu trúc**: phần định lượng (giá, diện tích, khoảng cách) có cấu trúc; phần ưu tiên, rủi ro, pháp lý không có cấu trúc | DSS |
| Thời gian | Hiện tại (giá rao) và **tương lai** (khả năng trả nợ, tăng giá) | DSS |
| Người dùng | Cá nhân/hộ gia đình, có thể có tư vấn viên (môi giới, chuyên viên ngân hàng) | DSS (người trung gian [GT §5.1.5]) |
| Dữ liệu | **Bên ngoài** (thị trường), **cá nhân** (thu nhập, nơi làm việc, sở thích) | DSS |
| Mô hình | Cần MCDM, mô phỏng rủi ro tài chính | DSS |
| Linh hoạt | Cao: người dùng liên tục thay đổi ngân sách, trọng số | DSS |

Các website bất động sản hiện có chủ yếu hoạt động ở mức **MIS/hệ truy cập thông tin**: lọc theo giá, quận, số phòng và hiển thị danh sách. Theo phân lớp năng lực DSS [GT §2.9], đề tài hướng tới các mức cao hơn: **hệ dùng mô hình tính toán**, **hệ tối ưu hóa** và **hệ gợi ý có kết hợp tri thức**.

## 1.3. Nhận diện và phân loại vấn đề

### 1.3.1. Mức độ ra quyết định [GT §3.2]

| Mức | Mô tả | Áp dụng cho bài toán |
|---|---|---|
| Mức 1 | Tình huống quen thuộc | Không: đa số người mua nhà lần đầu |
| Mức 2 | Ít phương án, tương đối rõ | Không: có hàng trăm căn ứng viên |
| **Mức 3** | **Quan hệ giữa giá trị quyết định và phương án chưa rõ** | **Có**: người mua chưa biết đánh đổi giữa giá – vị trí – diện tích thế nào là "đáng" |
| Mức 4 | Phương án chưa biết, phải tạo ra | Một phần: cơ cấu tài chính (tỷ lệ vay, kỳ hạn) là phương án cần thiết kế |

→ Bài toán chủ yếu ở **mức 3**, có thành phần mức 4. Theo giáo trình, mức càng cao thì nhu cầu DSS càng lớn.

### 1.3.2. Mức cấu trúc

- **Phần có cấu trúc:** lọc theo ràng buộc cứng (ngân sách, số phòng ngủ tối thiểu), tính khoảng cách, tính khoản trả góp hàng tháng.
- **Phần bán cấu trúc:** xếp hạng đa tiêu chí với trọng số do người dùng cung cấp.
- **Phần phi cấu trúc:** đánh giá pháp lý, uy tín chủ đầu tư, "cảm nhận" về môi trường sống, rủi ro quy hoạch.

→ Kết luận: **vấn đề bán cấu trúc**, đúng đối tượng của DSS [GT §2.3.1, §2.4 đặc tính 1].

### 1.3.3. Kiểu quyết định

- Quyết định **cá nhân hoặc nhóm nhỏ** (hộ gia đình) [GT §2.4 đặc tính 3].
- Quyết định **liên tiếp** [GT §2.4 đặc tính 4]: (i) chọn khu vực → (ii) chọn căn → (iii) chọn cơ cấu tài chính → (iv) đàm phán/ký kết. Phạm vi đề tài tập trung vào (ii) và (iii), có hỗ trợ (i) ở mức lọc.

## 1.4. Người ra quyết định và các bên liên quan

| Vai trò | Ai | Nhu cầu đối với hệ thống | Phân loại người dùng [GT §5.1.5] |
|---|---|---|---|
| Người ra quyết định chính | Người mua / chủ hộ | Giao diện đơn giản, kết quả dễ hiểu, giải thích được | "Nhà quản lý": cần hệ thân thiện |
| Đồng quyết định | Vợ/chồng, cha mẹ | Đưa ý kiến ưu tiên riêng, xem kết quả tổng hợp | Nhóm (GDSS) [GT §5.2.5] |
| Người trung gian | Môi giới, chuyên viên tư vấn tài chính | Cấu hình mô hình, chạy phân tích độ nhạy | "Người trung gian/chuyên viên phân tích" |
| Chuyên gia | Luật sư BĐS, chuyên gia định giá | Cung cấp luật pháp lý, heuristic định giá | Nguồn tri thức cho hệ con tri thức |
| Người phát triển | Nhóm đề tài | Bảo trì dữ liệu, mô hình | "Người phát triển" [GT §2.7] |

**Phạm vi đề tài:** người dùng chính là người mua; hỗ trợ tùy chọn nhóm 2–3 người (tổng hợp trọng số).

## 1.5. Xác định mục tiêu

Theo [GT §3.5.5], mục tiêu được phân loại theo dạng (định lượng/định tính) và mức rõ ràng (rõ/mờ/ẩn).

| Mục tiêu | Dạng | Mức rõ ràng | Ghi chú |
|---|---|---|---|
| O1. Nằm trong khả năng tài chính, trả nợ an toàn | Định lượng | Rõ | Thành ràng buộc cứng + tiêu chí |
| O2. Tối thiểu hóa tổng chi phí sở hữu | Định lượng | Rõ | Giá + phí + lãi vay |
| O3. Thuận tiện đi lại (làm việc, học tập) | Định lượng | Rõ | Khoảng cách / thời gian di chuyển |
| O4. Không gian sống phù hợp nhu cầu gia đình | Định lượng + định tính | Tương đối rõ | Diện tích, số phòng: **không đơn điệu** (to quá cũng không tốt vì đắt, khó bảo trì) |
| O5. An toàn pháp lý | Định tính | Rõ về nguyên tắc | Sổ hồng > HĐMB > giấy tờ khác |
| O6. Môi trường sống tốt | Định tính | **Mờ** | An ninh, tiếng ồn, cộng đồng |
| O7. Giữ/tăng giá trị tài sản | Định lượng | **Mờ, không chắc chắn** | Phụ thuộc biến môi trường |
| O8. Cảm giác "hợp" (hướng nhà, phong thủy, view) | Định tính | **Ẩn** | Cần cơ chế để người dùng tự cho điểm |

**Phân biệt mục tiêu với tiêu chí đo lường** [GT §7.1 checklist]: mục tiêu là điều người mua muốn đạt (O1–O8); tiêu chí là thuộc tính đo được của từng căn nhà dùng để đánh giá mức đạt mục tiêu (xem §2.3).

## 1.6. Phân tích môi trường ra quyết định

Phân tích theo 5 nhóm yếu tố của [GT §3.5].

### 1.6.1. Yếu tố tác động trực tiếp [GT §3.5.1]

| Loại | Yếu tố cụ thể | Ảnh hưởng tới mô hình |
|---|---|---|
| Hạn chế tài nguyên | Vốn tự có, khả năng vay tối đa, thu nhập hàng tháng | Ràng buộc cứng (budget constraint) |
| Điều kiện vật lý | Khoảng cách tới nơi làm việc, trường học, bệnh viện; diện tích; tầng | Tiêu chí định lượng |
| Tham số chức năng | Chất lượng xây dựng, tuổi công trình, độ tin cậy của chủ đầu tư, chỉ số kinh tế (lãi suất) | Tiêu chí định tính / biến môi trường |

### 1.6.2. Yếu tố "tổ chức" (ở cấp hộ gia đình) [GT §3.5.2]

Giáo trình phân tích yếu tố tổ chức cho doanh nghiệp; với hộ gia đình, ta ánh xạ như sau:

| Yếu tố tổ chức | Ánh xạ sang hộ gia đình |
|---|---|
| Chính sách | Quy tắc ngầm của gia đình: "không vay quá X", "phải gần ông bà" |
| Cấu trúc | Ai có quyền quyết định cuối cùng; quyết định tập trung hay đồng thuận |
| Uy tín | Kỳ vọng xã hội về khu vực sống, trường học cho con |
| Con người | Thái độ rủi ro (lạc quan/bi quan), thói quen sinh hoạt |

→ **Thái độ rủi ro** của người dùng là yếu tố quan trọng, sẽ được mô hình hóa bằng tiêu chí Maximax/Maximin [GT §4.3.1] hoặc toán tử OWA với tham số ORness [GT §4.5.3].

### 1.6.3. Yếu tố ngoại cảnh [GT §3.5.3]

| Yếu tố | Biểu hiện | Biến điều khiển được? |
|---|---|---|
| Pháp luật & quy định | Luật Đất đai, Luật Nhà ở, Luật Kinh doanh BĐS; quy định về sổ hồng, sở hữu chung cư; thuế, phí trước bạ; quy định tín dụng | Không |
| Kinh tế | Lãi suất cho vay mua nhà (thả nổi sau ưu đãi), lạm phát, xu hướng giá | Không → **biến môi trường** |
| Tự nhiên | Nguy cơ ngập úng, ô nhiễm không khí/tiếng ồn | Không, nhưng chọn được căn ít rủi ro |
| Thị trường & cạnh tranh | Nguồn cung, thanh khoản, mức độ "sốt" giá | Không |
| Công nghệ | Hạ tầng mới (metro, đường vành đai) làm thay đổi khả năng tiếp cận và giá | Không |
| Nhu cầu "khách hàng" | Ở đây là nhu cầu của chính gia đình: sinh con, cha mẹ về ở cùng | Một phần |

*Ghi chú: các con số cụ thể về lãi suất, thuế phí, quy định pháp lý sẽ được cập nhật từ nguồn chính thức tại thời điểm làm đề tài; trong dataset giả lập chúng là tham số có thể cấu hình.*

### 1.6.4. Yếu tố thông tin [GT §3.5.4]

| Khía cạnh | Thực trạng | Hệ quả thiết kế |
|---|---|---|
| Nguồn và kênh | Tin rao, môi giới, chủ đầu tư, người quen, khảo sát thực địa | Mỗi bản ghi cần trường `source` và `confidence` |
| Độ chính xác | Giá rao ≠ giá giao dịch; diện tích thông thủy ≠ tim tường; "tin ảo" | Hệ con dữ liệu cần kiểm tra ngoại lai (outlier) và cảnh báo |
| Cập nhật | Tin rao hết hạn nhanh | Trường `posted_date`, cơ chế làm mới |
| Mức chi tiết | Nhiều tin thiếu pháp lý, tầng, hướng | Chiến lược xử lý giá trị thiếu |
| Chi phí thu thập | Khảo sát thực địa tốn thời gian | Cho phép người dùng bổ sung đánh giá cá nhân (dữ liệu riêng [GT §5.1.1]) |

### 1.6.5. Phân loại môi trường [GT §3.6]

| Chiều phân loại | Kết luận | Lý do |
|---|---|---|
| Truy nhập được / không | **Truy nhập được một phần** | Thuộc tính căn nhà quan sát được, nhưng chất lượng ẩn, quy hoạch tương lai thì không |
| Tất định / không tất định | **Không tất định** | Giá tương lai, lãi suất, thu nhập tương lai là ngẫu nhiên |
| Tĩnh / động | **Động** | Thị trường thay đổi trong thời gian tìm nhà |
| Rời rạc / liên tục | **Rời rạc** (tập căn hữu hạn) + **liên tục** (tỷ lệ vay, kỳ hạn) | Bài toán lai |
| Phân đoạn / không | **Phân đoạn** | Mỗi lần mua là một "episode" độc lập |
| Chắc chắn / không | **Hỗn hợp**: chắc chắn với thuộc tính hiện tại; **rủi ro** với lãi suất, giá tương lai | Dẫn đến kiến trúc mô hình 2 tầng (xem §4) |

## 1.7. Phạm vi bài toán và giả định

### Trong phạm vi

- Chọn **một** căn nhà để **ở** (không phải đầu tư cho thuê) trong một thành phố (giả lập theo mô hình Hà Nội, 8–10 quận/huyện).
- Hai loại hình: **căn hộ chung cư** và **nhà phố/nhà riêng trong ngõ**.
- Tập ứng viên: 100–200 căn (dataset giả lập).
- Hỗ trợ đánh giá khả năng tài chính và rủi ro trả nợ theo kịch bản lãi suất.
- Hỗ trợ tối đa 3 người cùng đánh giá trọng số.

### Ngoài phạm vi

- Đàm phán giá, thủ tục công chứng, sang tên.
- Định giá tự động bằng học máy trên dữ liệu thật (có thể là hướng mở rộng).
- Dữ liệu thời gian thực từ website BĐS.

### Giả định

- A1. Thuộc tính căn nhà trong dataset là chính xác (giai đoạn đầu); độ tin cậy của nguồn được mô phỏng ở giai đoạn sau.
- A2. Ưu tiên của người dùng ổn định trong một phiên làm việc; có thể thay đổi giữa các phiên.
- A3. Phân bố lãi suất và tốc độ tăng giá được mô tả bằng phân bố xác suất giả định, cấu hình được.
- A4. Người dùng chịu trách nhiệm quyết định cuối cùng.

## 1.8. Nguồn dữ liệu (theo [GT §5.1.1])

| Loại nguồn | Nội dung | Trong đề tài |
|---|---|---|
| **Nội bộ** | (Với doanh nghiệp môi giới: lịch sử giao dịch). Với đề tài: kho tin đăng do hệ thống lưu | Dataset giả lập `listings` |
| **Bên ngoài** | Giá thị trường theo quận, lãi suất, vị trí POI (trường, bệnh viện), bản đồ ngập | Bảng `districts`, `pois`, `market_params` |
| **Riêng (cá nhân)** | Thu nhập, vốn tự có, nơi làm việc, số thành viên, sở thích, đánh giá cảm tính | Bảng `user_profile`, `user_ratings` |

## 1.9. Kết luận giai đoạn Tìm hiểu — Phát biểu vấn đề (Problem Statement)

> **Vấn đề:** Một hộ gia đình với nguồn lực tài chính hữu hạn cần chọn một căn nhà để ở trong tập hàng trăm căn ứng viên. Các căn được mô tả bởi nhiều thuộc tính xung đột nhau (tài chính, vị trí, đặc điểm, pháp lý, môi trường sống), trong đó có thuộc tính định lượng, định tính, đơn điệu và không đơn điệu. Ưu tiên của người mua mang tính chủ quan, mờ và có thể khác nhau giữa các thành viên. Hậu quả tài chính dài hạn phụ thuộc vào các biến môi trường không điều khiển được (lãi suất, giá, thu nhập).
>
> **Loại vấn đề:** bán cấu trúc, mức 3–4, môi trường hỗn hợp chắc chắn/rủi ro.
>
> **Yêu cầu đối với DSS:** (i) loại bỏ phương án không khả thi; (ii) xếp hạng phương án khả thi theo ưu tiên của người dùng; (iii) đánh giá rủi ro tài chính của các phương án hàng đầu; (iv) giải thích và cho phép thử nghiệm "what-if"; (v) để người dùng quyết định cuối cùng.

---

# 2. Giai đoạn 2 — Phân tích & thiết kế bài toán (Design Phase)

> *Theo [GT §3.3.2], giai đoạn phân tích gồm: xây dựng mô hình, xác định tiêu chuẩn lựa chọn, tạo phương án, dự đoán kết quả và hậu quả. Theo [GT §4.1.2], bước "phân tích bài toán" cần xác định thực thể, mối quan hệ, biến điều khiển được, biến không điều khiển được và ràng buộc.*

## 2.1. Phát biểu bài toán quyết định dạng tổng quát

Theo [GT §3.7]:

$$
O = f(cv_1, \dots, cv_n, uv_1, \dots, uv_m)
$$

### 2.1.1. Biến quyết định (controllable variables, $cv$)

| Ký hiệu | Biến | Miền giá trị |
|---|---|---|
| $cv_1$ | Căn nhà được chọn | $A_i \in \mathcal{A} = \{A_1, \dots, A_m\}$, $m \in [100, 200]$ |
| $cv_2$ | Tỷ lệ vay $\lambda$ (khoản vay / giá) | $[0, \lambda_{max}]$, ví dụ $\lambda_{max}=0{,}7$ (tham số) |
| $cv_3$ | Kỳ hạn vay $T$ (năm) | $\{10, 15, 20, 25\}$ |
| $cv_4$ | Bộ trọng số $w$ (người dùng điều chỉnh khi phân tích) | $w_j \in [0,1]$, $\sum w_j = 1$ |

### 2.1.2. Biến môi trường (uncontrollable variables, $uv$)

| Ký hiệu | Biến | Mô hình hóa |
|---|---|---|
| $uv_1$ | Lãi suất vay sau thời gian ưu đãi $r$ | Phân bố xác suất (ví dụ tam giác/chuẩn cắt) |
| $uv_2$ | Tốc độ tăng giá BĐS hằng năm $g$ | Phân bố chuẩn theo quận |
| $uv_3$ | Tốc độ tăng thu nhập hộ $\gamma$ | Phân bố chuẩn |
| $uv_4$ | Cú sốc thu nhập (mất việc, ốm đau) | Biến Bernoulli, xác suất nhỏ |
| $uv_5$ | Rủi ro pháp lý/quy hoạch phát sinh | Xác suất gắn với mức pháp lý của căn |

### 2.1.3. Hàm mục tiêu

Bài toán là **đa mục tiêu**, được tách thành hai tầng:

- **Tầng 1 (chắc chắn — MCDM):** tối đa hóa mức độ phù hợp tổng hợp
$$
\max_{A_i \in \mathcal{A}_{feasible}} \; U(A_i) = Agg\big(r_{i1}, \dots, r_{in};\, w\big)
$$
trong đó $Agg$ là một phương pháp MCDM (TOPSIS, WSM, PROMETHEE…) [GT §4.4], [GT §4.5].

- **Tầng 2 (rủi ro — mô phỏng):** với top-K căn từ tầng 1, đánh giá
$$
\text{Risk}(A_i, \lambda, T) = P\left(\frac{\text{Trả góp tháng}_t}{\text{Thu nhập tháng}_t} > \theta \;\text{tại thời điểm nào đó}\right)
$$
và các độ đo kỳ vọng (tổng lãi phải trả, giá trị tài sản ròng sau N năm) bằng Monte Carlo [GT §4.8.4].

### 2.1.4. Ràng buộc

| Mã | Ràng buộc | Dạng | Ý nghĩa |
|---|---|---|---|
| R1 | $P_i \le E + L_{max}$ | Cứng | Giá ≤ vốn tự có + khoản vay tối đa |
| R2 | $(1-\lambda)P_i + F_i \le E$ | Cứng | Vốn tự có đủ trả phần đối ứng + chi phí giao dịch $F_i$ |
| R3 | $\dfrac{M(\lambda P_i, r_0, T)}{I} \le \theta$ | Cứng | Tỷ lệ trả góp/thu nhập (DTI) ≤ ngưỡng $\theta$ (ví dụ 0,4 — tham số) |
| R4 | $\text{bedrooms}_i \ge b_{min}$ | Cứng | Số phòng ngủ tối thiểu |
| R5 | $\text{legal}_i \ge \ell_{min}$ | Cứng | Pháp lý tối thiểu (ví dụ ≥ HĐMB với CĐT uy tín) |
| R6 | $\text{district}_i \in D_{pref}$ | Mềm/cứng tùy người dùng | Khu vực chấp nhận |

Công thức trả góp đều (annuity): $M = \dfrac{L \cdot r_m (1+r_m)^{n}}{(1+r_m)^{n}-1}$, với $r_m = r/12$, $n = 12T$.

## 2.2. Lưu đồ ảnh hưởng (Influence Diagram) [GT §3.7.1]

```mermaid
flowchart LR
    %% Nút quyết định (chữ nhật)
    D1[Chọn căn nhà A_i]
    D2[Tỷ lệ vay λ, kỳ hạn T]
    %% Nút không chắc chắn (oval)
    U1([Lãi suất r])
    U2([Tăng giá g])
    U3([Thu nhập tương lai])
    U4([Rủi ro pháp lý])
    %% Nút trung gian
    X1[/Thuộc tính căn: giá, DT, vị trí, pháp lý/]
    X2[/Trả góp hàng tháng/]
    X3[/Giá trị tài sản tương lai/]
    %% Nút giá trị (hình thoi)
    V1{{Mức phù hợp U}}
    V2{{Rủi ro tài chính}}
    V3{{Giá trị ròng}}

    D1 --> X1 --> V1
    D1 --> X2
    D2 --> X2
    U1 --> X2 --> V2
    U3 --> V2
    X1 --> X3
    U2 --> X3 --> V3
    U4 --> V1
    U4 --> X3
    X2 --> V3
```

- **Nút quyết định:** chọn căn, cơ cấu vay.
- **Nút không chắc chắn:** lãi suất, tăng giá, thu nhập, pháp lý.
- **Nút giá trị:** mức phù hợp (MCDM), rủi ro tài chính, giá trị ròng (mô phỏng).

## 2.3. Hệ tiêu chí (criteria hierarchy)

### 2.3.1. Cây phân cấp (dùng trực tiếp cho AHP [GT §4.4.8])

```text
MỤC TIÊU: Chọn căn nhà phù hợp nhất
├── C1. Tài chính
│   ├── c11 Giá bán (tỷ VNĐ)
│   ├── c12 Đơn giá (triệu/m²) so với trung bình quận
│   ├── c13 Tỷ lệ trả góp / thu nhập (DTI)
│   └── c14 Phí quản lý/bảo trì hằng tháng
├── C2. Vị trí & giao thông
│   ├── c21 Khoảng cách tới nơi làm việc (km)
│   ├── c22 Khoảng cách tới trường học gần nhất (km)
│   ├── c23 Khoảng cách tới bệnh viện gần nhất (km)
│   └── c24 Khoảng cách tới ga metro/bến xe buýt chính (km)
├── C3. Đặc điểm căn nhà
│   ├── c31 Diện tích sử dụng (m²)
│   ├── c32 Số phòng ngủ
│   ├── c33 Tầng (với căn hộ)
│   ├── c34 Tuổi công trình (năm)
│   └── c35 Mức nội thất / hướng nhà (định tính)
├── C4. Pháp lý & rủi ro
│   ├── c41 Tình trạng pháp lý (định tính có thứ tự)
│   ├── c42 Uy tín chủ đầu tư/người bán (định tính)
│   └── c43 Nguy cơ ngập úng (định tính)
└── C5. Môi trường sống
    ├── c51 An ninh khu vực (định tính)
    ├── c52 Tiếng ồn / ô nhiễm (định tính)
    └── c53 Tiện ích nội khu/xung quanh (đếm số tiện ích)
```

*Lưu ý thiết kế:* tổng cộng ~19 tiêu chí con là nhiều cho người dùng phổ thông. Theo nhận xét của giáo trình về AHP ("số so sánh tăng nhanh" [GT §6.2]), giao diện sẽ hỗ trợ hai chế độ: **Cơ bản** (chỉ 5 nhóm, ~8 tiêu chí đại diện) và **Chuyên gia** (đầy đủ).

### 2.3.2. Bảng đặc tả tiêu chí

Phân loại theo [GT §4.4.1] (lợi ích / chi phí / không đơn điệu / định tính) và cách chuẩn hóa theo [GT §4.4.2].

| Mã | Tiêu chí | Đơn vị | Loại | Chuẩn hóa đề xuất | Nguồn dữ liệu |
|---|---|---|---|---|---|
| c11 | Giá bán | tỷ VNĐ | **Chi phí** | $x' = 1/x$ hoặc $x^* - x$, rồi chuẩn hóa | Listing |
| c12 | Đơn giá / TB quận | tỷ số | **Chi phí** | như trên | Listing + districts |
| c13 | DTI | % | **Chi phí** | như trên | Tính từ user profile |
| c14 | Phí quản lý | triệu/tháng | **Chi phí** | như trên | Listing |
| c21–c24 | Khoảng cách | km | **Chi phí** | như trên | Tính từ tọa độ |
| c31 | Diện tích | m² | **Không đơn điệu** | Gaussian $r=\exp(-z^2/2)$, $z=(x-x_{target})/\sigma$ | Listing + user target |
| c32 | Số phòng ngủ | phòng | **Không đơn điệu** | Gaussian quanh số mong muốn | Listing + user |
| c33 | Tầng | tầng | **Không đơn điệu** | Gaussian quanh tầng ưa thích (ví dụ tầng trung) | Listing + user |
| c34 | Tuổi công trình | năm | **Chi phí** | như trên | Listing |
| c35 | Nội thất / hướng | thang 1–5 | **Định tính** | Thang ngôn ngữ → số → chuẩn hóa | Listing / user rating |
| c41 | Pháp lý | thang 1–5 | **Định tính (lợi ích)** | Xem bảng 2.3.3 | Listing |
| c42 | Uy tín CĐT | thang 1–5 | **Định tính (lợi ích)** | Thang ngôn ngữ | Tri thức chuyên gia |
| c43 | Nguy cơ ngập | thang 1–5 | **Định tính (chi phí)** | Đảo thang | Bản đồ ngập (giả lập) |
| c51 | An ninh | thang 1–5 | **Định tính (lợi ích)** | Thang ngôn ngữ | Districts |
| c52 | Tiếng ồn/ô nhiễm | thang 1–5 | **Định tính (chi phí)** | Đảo thang | Districts + vị trí |
| c53 | Số tiện ích | đếm | **Lợi ích** | $x/\max x$ | Listing |

### 2.3.3. Thang ngôn ngữ cho thuộc tính định tính [GT §4.4.2 — "chuyển thang ngôn ngữ thành thang số có thứ tự"]

| Điểm | Pháp lý (c41) | Uy tín CĐT (c42) | Ngập úng (c43) | An ninh (c51) |
|---|---|---|---|---|
| 5 | Sổ hồng riêng, đã hoàn công | Rất uy tín, nhiều dự án bàn giao đúng hạn | Không bao giờ ngập | Rất tốt |
| 4 | Sổ hồng chung / đang làm sổ, CĐT cam kết | Uy tín | Hiếm khi | Tốt |
| 3 | HĐMB với CĐT, dự án đủ pháp lý | Trung bình | Thỉnh thoảng khi mưa lớn | Trung bình |
| 2 | Hợp đồng góp vốn / chuyển nhượng HĐ | Ít thông tin | Thường xuyên | Kém |
| 1 | Giấy tay, vi bằng, đất chưa chuyển đổi mục đích | Có tranh chấp/chậm tiến độ | Rất thường xuyên | Rất kém |

*Ngưỡng R5 mặc định: $\text{legal} \ge 3$. Căn có pháp lý ≤ 2 vẫn hiển thị trong chế độ "xem tất cả" nhưng được gắn cảnh báo bởi hệ con tri thức.*

### 2.3.4. Kiểm tra tính chất của hệ tiêu chí

Một hệ tiêu chí tốt cần được rà soát:

| Tính chất | Kiểm tra | Hành động |
|---|---|---|
| Đầy đủ | Có tiêu chí nào cho từng mục tiêu O1–O8? | O8 (ẩn) → c35 + user rating |
| Không dư thừa | c11 và c12 tương quan mạnh? | Kiểm tra tương quan trên dataset; nếu $|\rho|>0{,}8$, chỉ giữ một trong chế độ Cơ bản |
| Độc lập ưu tiên | Ưu tiên diện tích có phụ thuộc giá? | Chấp nhận xấp xỉ độc lập (giả định của WSM/TOPSIS) |
| Đo được | Mọi tiêu chí có giá trị trên mọi căn? | Chiến lược xử lý thiếu (§3.6) |
| Hiểu được | Người dùng phổ thông hiểu tên tiêu chí? | Kiểm thử giao diện |

## 2.4. Tập phương án và thủ tục đánh giá

Theo [GT §3.4], thủ tục đánh giá phương án gồm: (1) phân lớp phương án, (2) phân tích giá trị và thuộc tính phân biệt, (3) sắp thứ tự và lựa chọn. **Trước hết loại bỏ phương án không đạt tiêu chuẩn tối thiểu.**

Áp dụng vào bài toán:

```text
Tập ứng viên A (150 căn)
   │
   ▼ (1) Phân lớp — Phương pháp HỘI [GT §4.4.4]: kiểm tra R1–R6
Tập khả thi A_f (~30–80 căn)
   │
   ▼ (2) Phân tích giá trị — Phương pháp TRỘI (Pareto) [GT §4.4.4]
Tập không bị trội A_nd
   │
   ▼ (3) Sắp thứ tự — MCDM (TOPSIS / PROMETHEE II / WSM) với trọng số AHP
Bảng xếp hạng → Top-K (K = 5–10)
   │
   ▼ (4) Đánh giá hậu quả — Bảng quyết định + Monte Carlo
Khuyến nghị kèm rủi ro + giải thích → Người dùng quyết định
```

## 2.5. Dự đoán kết quả và hậu quả [GT §3.3.2]

Với mỗi căn trong top-K, hệ thống dự đoán:

| Hậu quả | Mô hình | Mục giáo trình |
|---|---|---|
| Trả góp hàng tháng theo các kịch bản lãi suất | Bảng quyết định (phương án × trạng thái) | [GT §4.3.1] |
| Xác suất DTI vượt ngưỡng trong thời hạn vay | Monte Carlo | [GT §4.8.4] |
| Giá trị tài sản ròng sau 5/10 năm (kỳ vọng, phương sai) | Monte Carlo | [GT §4.8.4] |
| Xu hướng giá khu vực | Ngoại suy chuỗi thời gian (tùy chọn) | [GT §4.7.3] |

## 2.6. Yêu cầu đối với hệ thống

### 2.6.1. Yêu cầu chức năng (theo 4 hệ con [GT §2.6, §5.1])

| Hệ con | Mã | Yêu cầu |
|---|---|---|
| **Dữ liệu** | FD1 | Lưu, truy vấn, cập nhật danh sách căn nhà, quận, POI, tham số thị trường |
| | FD2 | Lưu hồ sơ người dùng (dữ liệu riêng) và các phiên phân tích |
| | FD3 | Danh mục dữ liệu (data catalog): định nghĩa, đơn vị, miền giá trị, nguồn của mỗi trường |
| | FD4 | Kiểm tra chất lượng: thiếu, ngoại lai, mâu thuẫn |
| **Mô hình** | FM1 | Cơ sở mô hình gồm: lọc hội, Pareto, WSM, TOPSIS, PROMETHEE I/II, ELECTRE, AHP, OWA, bảng quyết định, Monte Carlo |
| | FM2 | Danh mục mô hình (model catalog): mô tả, đầu vào, đầu ra, giả định |
| | FM3 | Thực thi và **kết hợp** nhiều mô hình theo pipeline |
| | FM4 | Gợi ý mô hình phù hợp theo cấu hình bài toán (MBMS "tự động chọn mô hình" [GT §5.1.3]) |
| | FM5 | Phân tích độ nhạy theo trọng số và tham số |
| **Tri thức** | FK1 | Cơ sở luật: pháp lý, tài chính an toàn, heuristic chuyên gia |
| | FK2 | Suy diễn để sinh cảnh báo và giải thích |
| | FK3 | Cập nhật luật (thêm/sửa) không cần sửa mã |
| **Hội thoại** | FU1 | Nhập hồ sơ, ràng buộc, ưu tiên (slider hoặc so sánh cặp) |
| | FU2 | Hiển thị xếp hạng, so sánh song song, bản đồ, biểu đồ radar |
| | FU3 | What-if: thay đổi trọng số/tham số và xem kết quả thay đổi ngay |
| | FU4 | Giải thích "vì sao căn này đứng đầu", "vì sao căn kia bị loại" |
| | FU5 | Chế độ nhóm: mỗi thành viên nhập trọng số, hệ tổng hợp |

### 2.6.2. Yêu cầu phi chức năng (theo yêu cầu hệ con hội thoại [GT §5.1.4])

- Dễ học, dễ dùng: người dùng mới hoàn thành một phiên phân tích trong ≤ 10 phút.
- Phản hồi nhanh: xếp hạng 200 căn < 1 giây; Monte Carlo 10.000 lần lặp cho top-10 < 5 giây.
- Minh bạch: mọi kết quả kèm giả định và nguồn.
- Có thể mở rộng: thêm tiêu chí/mô hình mới không phá vỡ hệ thống (đặc tính "tiến hóa" [GT §2.4 đặc tính 11]).

### 2.6.3. User stories chính

1. *Là người mua lần đầu*, tôi muốn nhập ngân sách, thu nhập, nơi làm việc để hệ thống loại các căn tôi không đủ khả năng mua.
2. *Là người mua*, tôi muốn nói "vị trí quan trọng hơn diện tích" mà không phải cho trọng số chính xác.
3. *Là người mua*, tôi muốn thấy căn đứng đầu có rủi ro trả nợ thế nào nếu lãi suất tăng.
4. *Là vợ/chồng*, tôi muốn nhập ưu tiên riêng và xem kết quả chung của gia đình.
5. *Là người mua thận trọng*, tôi muốn hệ thống ưu tiên căn "không có điểm yếu lớn" hơn là căn "rất tốt ở vài mặt nhưng kém ở mặt khác".
6. *Là người mua*, tôi muốn biết nếu tôi tăng trọng số pháp lý thêm 10% thì thứ hạng có đổi không.

User story 5 là căn cứ để đưa **ELECTRE / OWA hướng AND / Maximin** vào cơ sở mô hình, vì giáo trình chỉ ra WSM "có thể bù trừ mạnh giữa tiêu chí" còn ELECTRE "hạn chế bù trừ" [GT §6.2].

## 2.7. Kết luận giai đoạn Phân tích

- Bài toán được mô hình hóa thành **bài toán lựa chọn đa tiêu chí trên tập rời rạc** có ràng buộc, kết hợp **phân tích rủi ro** cho biến môi trường.
- Hệ tiêu chí gồm 5 nhóm, ~19 tiêu chí con, đủ cả 4 loại thuộc tính của [GT §4.4.1].
- Thủ tục đánh giá tuân theo [GT §3.4]: lọc → phân tích trội → xếp hạng → đánh giá hậu quả.
- Kiến trúc hệ thống tuân theo 4 hệ con [GT §2.6].

---

# 3. Giai đoạn 3 — Hướng dẫn tạo dataset giả lập

> *Mục tiêu: tạo bộ dữ liệu 150 căn (khoảng 100–200) **hợp lý về mặt thống kê** và **đủ đa dạng** để kiểm thử mọi nhánh của mô hình. Đây là triển khai của hệ con quản trị dữ liệu [GT §5.1.1].*

## 3.1. Nguyên tắc thiết kế dataset

1. **Có cấu trúc nhân quả hợp lý:** giá phụ thuộc quận, diện tích, pháp lý, tuổi nhà… thay vì sinh ngẫu nhiên độc lập. Nếu sinh độc lập, mô hình sẽ không có đánh đổi thực sự để phân tích.
2. **Có xung đột tiêu chí:** phải tồn tại nhiều căn không bị trội (Pareto) để bài toán MCDM có ý nghĩa.
3. **Có trường hợp biên** để kiểm thử: căn rất rẻ nhưng pháp lý kém, căn vượt ngân sách một chút, căn thiếu dữ liệu, căn ngoại lai.
4. **Tái lập được:** cố định random seed; tham số đặt trong file cấu hình.
5. **Có danh mục dữ liệu** (data dictionary) đi kèm [GT §5.1.1 "Danh mục dữ liệu"].

## 3.2. Lược đồ dữ liệu

```text
districts (10 dòng)          listings (150 dòng)              user_profile (3–5 persona)
─────────────────            ─────────────────────            ───────────────────────────
district_id  PK              listing_id      PK               user_id          PK
name                         district_id     FK               equity (tỷ)
center_lat, center_lon       type {apartment, townhouse}      monthly_income (triệu)
base_unit_price (tr/m²)      lat, lon                         work_lat, work_lon
price_growth_mu, sigma       area_m2                          target_area, target_bedrooms
security_score (1–5)         bedrooms, bathrooms              preferred_floor
noise_score (1–5)            floor, total_floors              min_bedrooms, min_legal
flood_risk (1–5)             age_years                        max_ltv, max_dti
                             legal_status (1–5)               risk_attitude {optimistic, neutral, pessimistic}
pois (≈60 dòng)              developer_reputation (1–5)
─────────────                furnishing (1–5)                 ahp_judgments
poi_id   PK                  direction {N,S,E,W,…}            ─────────────
type {school, hospital,      amenities_count                  user_id, level, criterion_a, criterion_b, value
      metro, market}         management_fee (tr/tháng)
lat, lon                     price_billion (tỷ)               market_params (1 dòng/kịch bản)
                             flood_risk (1–5)                 ─────────────
                             source, confidence (0–1)         rate_promo, rate_float_dist
                             posted_date                      income_growth_dist, shock_prob
```

## 3.3. Quy trình sinh dữ liệu (từng bước)

### Bước 1 — Định nghĩa quận/huyện (`districts`)

Tạo ~10 khu vực theo ba vòng: **trung tâm**, **vòng giữa**, **ngoại thành**. Gán `base_unit_price` giảm dần từ trung tâm ra ngoài; `price_growth_mu` cao hơn ở vùng có hạ tầng mới; `noise_score` cao ở trung tâm, `flood_risk` cao ở vài khu trũng.

*Tham số là giả định, có thể hiệu chỉnh theo khảo sát từ các trang tin BĐS tại thời điểm làm đề tài.* Ví dụ cấu hình:

| Vòng | Số quận | Đơn giá cơ sở căn hộ (tr/m²) | Hệ số nhà phố | An ninh | Ồn | Ngập |
|---|---|---|---|---|---|---|
| Trung tâm | 3 | 90–130 | ×1,8 | 4 | 4–5 | 2–3 |
| Vòng giữa | 4 | 55–85 | ×1,6 | 3–4 | 3 | 1–4 |
| Ngoại thành | 3 | 30–50 | ×1,3 | 3 | 2 | 1–3 |

### Bước 2 — Sinh vị trí và POI

- Mỗi căn: `lat, lon = district_center + N(0, σ_d)` với σ_d ≈ 1–2 km.
- POI: sinh 15–20 trường học, 6–8 bệnh viện, 10 ga metro/bến xe chính, phân bố dày hơn ở trung tâm.
- Khoảng cách: dùng công thức Haversine, nhân hệ số đường vòng 1,3 để xấp xỉ khoảng cách đường bộ.

### Bước 3 — Sinh thuộc tính vật lý

| Thuộc tính | Phân bố gợi ý | Ràng buộc nhất quán |
|---|---|---|
| `type` | 70% căn hộ, 30% nhà phố | Nhà phố ít hơn ở trung tâm |
| `area_m2` | Căn hộ: LogNormal, trung vị ~70 m², cắt [35, 160]; Nhà phố: trung vị ~45 m² đất, 3–5 tầng → DT sử dụng 120–250 | |
| `bedrooms` | Hàm của diện tích: `round(area/30)` ± 1, cắt [1, 5] | DT < 45 → ≤ 1 PN |
| `floor` | Căn hộ: Uniform[2, total_floors]; nhà phố: 0 (không áp dụng) | |
| `age_years` | Mixture: 40% mới (0–3), 40% 4–15, 20% 16–35 | Pháp lý HĐMB ⇒ tuổi ≤ 3 |
| `legal_status` | Phân bố theo loại: căn hộ cũ phần lớn 4–5; dự án mới 3–4; nhà ngõ ngoại thành có tỷ lệ 1–2 | |
| `developer_reputation` | 1–5, tương quan dương với `legal_status` | |
| `furnishing` | 1–5, đều | |
| `amenities_count` | Poisson(λ) với λ cao hơn ở căn hộ mới | |
| `management_fee` | Căn hộ: area × (8–20 nghìn/m²); nhà phố: 0 | |

### Bước 4 — Sinh giá (mô hình nhân quả)

$$
\text{price} = \text{area} \times \text{base\_unit\_price}_{d} \times f_{type} \times f_{legal} \times f_{age} \times f_{floor} \times f_{furnish} \times \varepsilon
$$

- $f_{legal} = 0{,}75 + 0{,}0625 \cdot \text{legal}$ (pháp lý 1 → 0,81; 5 → 1,06): pháp lý kém thì giá rẻ hơn, **tạo đánh đổi**.
- $f_{age} = 1 - 0{,}008 \cdot \text{age}$ (cắt dưới 0,7).
- $f_{floor}$: tầng trung (1/3–2/3 tòa) ×1,03; tầng thấp ×0,97.
- $\varepsilon \sim \text{LogNormal}(0, 0{,}08)$: nhiễu thị trường.
- Đơn vị: tỷ VNĐ, làm tròn 2 chữ số.

### Bước 5 — Tiêm trường hợp đặc biệt (cho kiểm thử)

| Loại | Số lượng | Mục đích kiểm thử |
|---|---|---|
| "Hời nhưng rủi ro": giá thấp 20–30%, pháp lý 1–2 | 5–8 | Luật cảnh báo pháp lý; ELECTRE không cho căn này trội |
| "Sát ngân sách": giá = budget × (1,00–1,05) | 5 | Ràng buộc R1 biên |
| Thiếu dữ liệu: thiếu `floor` hoặc `direction` | 5–10 | Chiến lược xử lý thiếu |
| Ngoại lai: đơn giá gấp 2 lần TB quận | 2–3 | Kiểm tra chất lượng dữ liệu FD4 |
| Bộ đôi bị trội rõ ràng: A tốt hơn B ở mọi tiêu chí | 3 cặp | Kiểm thử phương pháp trội |
| Trùng lặp (cùng căn, 2 tin) | 2 | Khử trùng lặp |

### Bước 6 — Persona người dùng (`user_profile`)

Tạo 3–5 persona để kiểm thử và demo:

| Persona | Vốn tự có | Thu nhập/tháng | Nhu cầu | Thái độ rủi ro |
|---|---|---|---|---|
| P1 — Cặp vợ chồng trẻ | 1,2 tỷ | 40 triệu | 2 PN, gần nơi làm việc | Trung tính |
| P2 — Gia đình có con nhỏ | 2,5 tỷ | 60 triệu | 3 PN, gần trường | Bi quan (thận trọng) |
| P3 — Người độc thân | 0,8 tỷ | 30 triệu | 1–2 PN, gần metro | Lạc quan |
| P4 — Gia đình đa thế hệ | 5 tỷ | 80 triệu | Nhà phố, ≥ 4 PN | Trung tính |

*Các con số là giả định cho mục đích kiểm thử.*

### Bước 7 — Phán đoán AHP mẫu (`ahp_judgments`)

Với mỗi persona, tạo ma trận so sánh cặp 5×5 cho cấp nhóm tiêu chí và các ma trận nhỏ cho cấp tiêu chí con, bảo đảm **CR < 0,1** (xem §4.3.4). Thêm **một** ma trận cố ý không nhất quán (CR > 0,1) để kiểm thử cảnh báo.

### Bước 8 — Tham số thị trường (`market_params`)

| Tham số | Giá trị giả định | Phân bố |
|---|---|---|
| Lãi suất ưu đãi (năm đầu) | 6–8%/năm | Cố định theo kịch bản |
| Lãi suất thả nổi sau ưu đãi | Trung bình 10–11%, độ lệch 1,5% | Chuẩn cắt [7%, 16%] |
| Tăng thu nhập hằng năm | 5% ± 3% | Chuẩn |
| Xác suất cú sốc thu nhập/năm | 3% | Bernoulli; thu nhập giảm 50% trong 6 tháng |
| Tăng giá BĐS hằng năm | Theo quận (`price_growth_mu`, `sigma`) | Chuẩn |

Ba kịch bản rời rạc cho bảng quyết định [GT §4.3.1]: **Lãi suất thấp / Trung bình / Cao** với xác suất ví dụ 0,25 / 0,5 / 0,25.

## 3.4. Skeleton mã sinh dữ liệu (Python)

```python
# generate_dataset.py — chạy: python generate_dataset.py --n 150 --seed 42
import numpy as np, pandas as pd, yaml, argparse

def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0
    p1, p2 = np.radians(lat1), np.radians(lat2)
    dphi, dlmb = p2 - p1, np.radians(lon2 - lon1)
    a = np.sin(dphi/2)**2 + np.cos(p1)*np.cos(p2)*np.sin(dlmb/2)**2
    return 2 * R * np.arcsin(np.sqrt(a))

def gen_listings(cfg, districts, rng, n):
    rows = []
    for i in range(n):
        d = districts.sample(1, weights=districts["listing_weight"], random_state=rng.integers(1e9)).iloc[0]
        typ = "apartment" if rng.random() < cfg["p_apartment"][d.ring] else "townhouse"
        lat = d.center_lat + rng.normal(0, 0.012); lon = d.center_lon + rng.normal(0, 0.012)
        if typ == "apartment":
            area = float(np.clip(rng.lognormal(np.log(70), 0.30), 35, 160))
            floor_total = int(rng.integers(15, 40)); floor = int(rng.integers(2, floor_total + 1))
        else:
            area = float(np.clip(rng.lognormal(np.log(160), 0.25), 90, 300))
            floor_total, floor = int(rng.integers(3, 6)), 0
        bedrooms = int(np.clip(round(area / 30 + rng.normal(0, 0.6)), 1, 5))
        age = int(rng.choice([rng.integers(0, 4), rng.integers(4, 16), rng.integers(16, 36)], p=[.4, .4, .2]))
        legal = sample_legal(typ, d.ring, age, rng)            # theo bảng §3.3 Bước 3
        rep = int(np.clip(legal + rng.integers(-1, 2), 1, 5))
        f_type = 1.0 if typ == "apartment" else d.townhouse_factor
        f_legal = 0.75 + 0.0625 * legal
        f_age = max(0.7, 1 - 0.008 * age)
        f_floor = 1.03 if typ == "apartment" and floor_total/3 <= floor <= 2*floor_total/3 else 0.97
        unit = d.base_unit_price * f_type * f_legal * f_age * f_floor * rng.lognormal(0, 0.08)
        price = round(area * unit / 1000, 2)                   # triệu/m² × m² → tỷ
        rows.append(dict(listing_id=f"H{i+1:03d}", district_id=d.district_id, type=typ,
                         lat=lat, lon=lon, area_m2=round(area, 1), bedrooms=bedrooms,
                         floor=floor, total_floors=floor_total, age_years=age,
                         legal_status=legal, developer_reputation=rep,
                         furnishing=int(rng.integers(1, 6)),
                         amenities_count=int(rng.poisson(6 if typ == "apartment" else 2)),
                         management_fee=round(area * rng.uniform(0.008, 0.02), 2) if typ == "apartment" else 0.0,
                         price_billion=price, flood_risk=int(d.flood_risk),
                         source=rng.choice(["portal", "broker", "owner"]),
                         confidence=round(rng.uniform(0.6, 1.0), 2)))
    return pd.DataFrame(rows)

# + inject_edge_cases(df, rng)      — Bước 5
# + add_distance_features(df, pois) — Bước 2 (dist_school, dist_hospital, dist_metro)
# + validate(df)                    — §3.5
# + df.to_csv("data/listings.csv"); write data_dictionary.yaml
```

## 3.5. Kiểm định chất lượng dataset (checklist)

| # | Kiểm tra | Tiêu chuẩn đạt |
|---|---|---|
| V1 | Số bản ghi | 100 ≤ n ≤ 200 |
| V2 | Không có giá trị âm/vô lý | Mọi DT > 0, giá > 0, tầng ≤ tổng tầng |
| V3 | Tương quan giá – diện tích | $\rho > 0{,}6$ |
| V4 | Tương quan đơn giá – vòng | Trung tâm > vòng giữa > ngoại thành (trung vị) |
| V5 | Tương quan pháp lý – giá (cùng quận, cùng DT) | Dương |
| V6 | **Xung đột tiêu chí** | Tập Pareto (trên 6–8 tiêu chí chính) chiếm 15–40% tập khả thi của mỗi persona |
| V7 | Tập khả thi mỗi persona | 20–80 căn (không quá ít, không quá nhiều) |
| V8 | Trường hợp biên đã được tiêm | Đếm đủ theo bảng Bước 5 |
| V9 | Phân phối thuộc tính định tính | Mỗi mức 1–5 đều xuất hiện |
| V10 | Tái lập | Chạy 2 lần với cùng seed → file giống hệt |

Nếu V6 không đạt (quá ít phương án không bị trội), tăng nhiễu $\varepsilon$ hoặc giảm tương quan giữa các thuộc tính "tốt".

## 3.6. Xử lý dữ liệu thiếu và ngoại lai

| Tình huống | Chiến lược |
|---|---|
| Thiếu thuộc tính định lượng | Điền trung vị theo (quận, loại); gắn cờ `imputed=True`; hiển thị cho người dùng |
| Thiếu thuộc tính định tính | Gán mức 3 (trung tính) + cờ; hoặc loại khỏi tiêu chí đó trong phân tích độ nhạy |
| Thiếu pháp lý | **Không điền**; coi như mức 1 (thận trọng) — luật tri thức |
| Ngoại lai giá | Phát hiện bằng IQR trên đơn giá theo quận; cảnh báo "nghi tin ảo" |

## 3.7. Danh mục dữ liệu (Data Dictionary — mẫu)

```yaml
# data_dictionary.yaml
price_billion:
  definition: "Giá chào bán"
  unit: "tỷ VNĐ"
  domain: [0.5, 50]
  criterion_type: cost
  source: listing
  normalization: inverse_then_linear
legal_status:
  definition: "Tình trạng pháp lý"
  unit: "thang 1–5"
  scale: {5: "Sổ hồng riêng", 4: "Sổ chung/đang làm sổ", 3: "HĐMB với CĐT", 2: "HĐ góp vốn", 1: "Giấy tay"}
  criterion_type: qualitative_benefit
  source: listing
area_m2:
  definition: "Diện tích sử dụng"
  unit: "m²"
  criterion_type: non_monotonic
  target_from: user_profile.target_area
  normalization: gaussian
  sigma: 20
```

---

# 4. Giai đoạn 4 — Tổng hợp mô hình & guideline lựa chọn

> *Kết luận Chương 3 của giáo trình: "Không có mô hình duy nhất phù hợp cho mọi bài toán. Cần lựa chọn dựa trên cấu trúc vấn đề, mức chắc chắn, loại dữ liệu, số tiêu chí, yêu cầu giải thích, chi phí tính toán và mục tiêu sử dụng." Checklist [GT §7.1] nhấn mạnh: "Chọn mô hình phù hợp, không chọn theo công nghệ sẵn có."*

## 4.1. Tổng hợp toàn bộ mô hình trong giáo trình và mức phù hợp

Ký hiệu: ★★★ = thành phần cốt lõi; ★★ = nên có; ★ = tùy chọn/mở rộng; ✗ = không phù hợp.

| Nhóm | Mô hình | Mục GT | Ý tưởng chính | Phù hợp | Vai trò trong HP-DSS / lý do |
|---|---|---|---|---|---|
| **Chắc chắn** | Quy hoạch tuyến tính (LP) | §4.2.1 | Max/min hàm tuyến tính với ràng buộc tuyến tính | ★ | Không dùng để chọn căn (biến rời rạc). Dùng cho **mô-đun cơ cấu vốn**: phân bổ vốn tự có, vay ngân hàng, vay người thân để tối thiểu chi phí vốn |
| | Bài toán vận tải | §4.2.2 | Phân phối cung–cầu tối thiểu chi phí | ✗ | Không có cấu trúc cung–cầu |
| | Bài toán phân công | §4.2.3 | Gán 1–1 | ✗ | Chỉ chọn 1 căn cho 1 hộ |
| **Không chắc chắn** | Bảng quyết định + Maximax / Maximin / Giá trị kỳ vọng | §4.3.1 | Phương án × trạng thái môi trường | ★★★ | **Tầng rủi ro**: top-K căn × {lãi suất thấp, TB, cao}; quy tắc chọn theo thái độ rủi ro |
| | Cây quyết định | §4.3.2 | Ánh xạ thuộc tính → kết luận (Gini/Entropy) | ★ | (a) Sinh luật giải thích từ kết quả xếp hạng ("căn vào top-10 khi pháp lý ≥ 4 và khoảng cách < 8 km"); (b) học sở thích nếu có dữ liệu thích/không thích |
| **Đa tiêu chí — cơ bản** | Phương pháp trội (Pareto) | §4.4.4 | Loại phương án bị trội | ★★★ | **Bước lọc thứ 2**: thu hẹp tập phương án, không cần trọng số |
| | Phương pháp hội (conjunctive) | §4.4.4 | Đạt mọi ngưỡng | ★★★ | **Bước lọc thứ 1**: ràng buộc R1–R6 |
| | Phương pháp tuyển (disjunctive) | §4.4.4 | Đạt ít nhất một ngưỡng | ★ | Chế độ "khám phá": tìm căn xuất sắc ở ít nhất một mặt |
| | Loại bỏ dần (lexicographic) | §4.4.4 | Lọc theo thứ tự ưu tiên | ★★ | Chế độ đơn giản cho người dùng chỉ biết thứ tự ưu tiên |
| | Maximax / Maximin trên thuộc tính | §4.4.4 | Điểm tốt nhất / tồi nhất của mỗi phương án | ★★ | Hồ sơ lạc quan / thận trọng |
| | Tổng có trọng số (WSM) | §4.4.4 | $d_i = \sum r_{ij}w_j$ | ★★★ | **Baseline**: đơn giản, dễ giải thích |
| **Đa tiêu chí — nâng cao** | TOPSIS | §4.4.5 | Gần lý tưởng tốt, xa lý tưởng xấu | ★★★ | **Phương pháp xếp hạng chính** |
| | ELECTRE | §4.4.6 | Quan hệ vượt trội với ngưỡng phù hợp/không phù hợp | ★★ | Cho người dùng thận trọng; tìm "lõi" phương án không bị vượt trội; hạn chế bù trừ |
| | PROMETHEE I / II | §4.4.7 | Dòng ưu tiên dương/âm/ròng | ★★ | **Phương pháp đối chứng**; PROMETHEE I chỉ ra cặp không so sánh được |
| | AHP | §4.4.8 | Cây phân cấp + so sánh cặp | ★★★ | **Xác định trọng số** từ phán đoán người dùng; kiểm tra nhất quán |
| | Kết hợp khách quan – chủ quan ($D=ZW$, ma trận P, Q) | §4.4.9 | Suy trọng số từ quan hệ ưa thích | ★★ | Người dùng nói "căn A thích hơn căn B" → suy ngược trọng số |
| **Toán tử tích hợp** | Trung bình lũy thừa | §4.5.3 | Tham số α điều chỉnh mức bù trừ | ★ | Thay thế WSM khi muốn chỉnh mức bù trừ |
| | OWA | §4.5.3 | Trọng số theo vị trí sau sắp xếp; ORness | ★★ | (a) Biểu diễn **thái độ rủi ro**; (b) **Tổng hợp ý kiến nhóm** (GDSS) |
| | T-norm / S-conorm | §4.5.1 | Phép hội/tuyển mờ | ★ | Ràng buộc mềm (fuzzy constraint) cho "khoảng" ngân sách |
| **Quan hệ so sánh** | Quan hệ P, I, J; quan hệ mờ; độ đo không bị trội $\mu_{ND}$ | §4.6 | Xếp hạng/chọn từ quan hệ ưa thích mờ | ★ | Mở rộng: so sánh cặp căn bằng quan hệ mờ; $\mu_{ND}$ làm điểm "không bị trội" |
| **Dự báo** | Ngoại suy, làm trơn, phân rã chuỗi thời gian | §4.7 | Tương lai = f(quá khứ) | ★ | Dự báo xu hướng giá quận nếu có chuỗi giá (giả lập) → tham số $g$ cho Monte Carlo |
| **Mô phỏng** | Monte Carlo | §4.8.4 | Sinh ngẫu nhiên biến môi trường, lặp đến ổn định | ★★★ | **Tầng rủi ro**: xác suất vỡ nợ/DTI vượt ngưỡng, phân bố giá trị ròng |
| **Lập lịch** | Đơn máy, flow shop, job shop, GA | §4.9 | Phân bổ tài nguyên theo thời gian | ✗ | Không phù hợp (có thể dùng cho lịch đi xem nhà, ngoài phạm vi) |
| **Tính toán mềm** | Hệ mờ, mạng Bayes, CBR, nơ-ron, GA | §4.10 | | ★ | Hệ mờ cho luật tri thức; CBR: "người có hồ sơ giống bạn đã chọn…" (mở rộng) |
| **Mô hình tác tử** | Agent model | §3.7.2 | Thực thể tự chủ tương tác | ★ | Mở rộng: tác tử hội thoại hướng dẫn người dùng qua quy trình |

## 4.2. Áp dụng quy trình lựa chọn phương pháp của giáo trình [GT §7]

Đi qua từng câu hỏi của sơ đồ lựa chọn:

| Câu hỏi [GT §7] | Trả lời cho bài toán mua nhà | Kết luận |
|---|---|---|
| 1. Mục tiêu và ràng buộc định lượng rõ? | Ràng buộc rõ (ngân sách, DTI); **mục tiêu không đơn nhất** (nhiều tiêu chí, có định tính) | LP không phù hợp cho lựa chọn căn; chỉ dùng cho mô-đun phụ cơ cấu vốn |
| 2. Nhiều tiêu chí / phương án? | **Có**: ~19 tiêu chí, 100–200 phương án | **Chuẩn hóa + trọng số; chọn WSM, TOPSIS, AHP, ELECTRE, PROMETHEE** → lõi hệ thống |
| 3. Trạng thái tương lai có xác suất? | **Có**: lãi suất, giá, thu nhập (ước lượng được → môi trường **rủi ro**) | **Giá trị kỳ vọng, Monte Carlo** |
| 4. Hệ quá phức tạp để giải tích? | Dòng tiền 20 năm với lãi thả nổi + cú sốc thu nhập: khó giải tích | **Mô phỏng** |
| 5. Có dữ liệu lịch sử theo thời gian? | Có thể giả lập chuỗi giá theo quận | **Dự báo** (tùy chọn) |
| 6. Có tri thức chuyên gia dạng luật? | **Có**: luật pháp lý, nguyên tắc tài chính an toàn | **Hệ tri thức, suy diễn, fuzzy** |

→ Hệ thống là **DSS lai** gồm: MCDM (lõi) + mô phỏng rủi ro + hệ tri thức. Cấu hình này phù hợp với định nghĩa DSS "kết hợp dữ liệu, mô hình và tri thức" [GT §2.3.1].

## 4.3. Pipeline mô hình đề xuất

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ STAGE 0  Chuẩn bị: tính đặc trưng dẫn xuất (khoảng cách, DTI, đơn giá/TB)  │
├───────────────────────────────────────────────────────────────────────────┤
│ STAGE 1  Lọc khả thi        — Phương pháp HỘI (R1–R6)          [§4.4.4]   │
│          + Hệ tri thức: gắn cảnh báo (pháp lý, ngoại lai)       [§5.1.2]   │
├───────────────────────────────────────────────────────────────────────────┤
│ STAGE 2  Lọc trội          — Pareto / phương pháp TRỘI          [§4.4.4]   │
│          (tùy chọn: hiển thị cả căn bị trội, đánh dấu)                     │
├───────────────────────────────────────────────────────────────────────────┤
│ STAGE 3  Trọng số          — AHP (so sánh cặp, kiểm tra CR)     [§4.4.8]   │
│          Lựa chọn khác: nhập trực tiếp / thứ tự ưu tiên /                  │
│          suy từ quan hệ ưa thích P, Q                           [§4.4.3,9] │
│          Nhóm: tổng hợp trọng số các thành viên bằng OWA/TB     [§4.5.3]   │
├───────────────────────────────────────────────────────────────────────────┤
│ STAGE 4  Chuẩn hóa         — theo loại tiêu chí                 [§4.4.2]   │
│          Xếp hạng chính    — TOPSIS                             [§4.4.5]   │
│          Đối chứng         — WSM, PROMETHEE II                  [§4.4.4,7] │
│          Chế độ thận trọng — ELECTRE (lõi không bị vượt trội)   [§4.4.6]   │
│          → Đồng thuận xếp hạng (Spearman / Kendall), cờ bất đồng           │
├───────────────────────────────────────────────────────────────────────────┤
│ STAGE 5  Rủi ro (top-K)    — Bảng quyết định 3 kịch bản lãi suất           │
│                              + Maximax/Maximin/Kỳ vọng          [§4.3.1]   │
│                            — Monte Carlo dòng tiền N năm        [§4.8.4]   │
├───────────────────────────────────────────────────────────────────────────┤
│ STAGE 6  Phân tích độ nhạy — biến thiên trọng số ±10–20%,                  │
│                              ngưỡng đổi hạng                    [§7.1]     │
├───────────────────────────────────────────────────────────────────────────┤
│ STAGE 7  Giải thích & khuyến nghị — điểm mạnh/yếu từng tiêu chí,           │
│          cảnh báo tri thức, luật từ cây quyết định (tùy chọn)  [§4.3.2]   │
│          → NGƯỜI DÙNG QUYẾT ĐỊNH                                [§2.4-10]  │
└───────────────────────────────────────────────────────────────────────────┘
```

### 4.3.1. Vì sao chọn TOPSIS làm phương pháp xếp hạng chính?

Đối chiếu bảng so sánh [GT §6.2]:

| Tiêu chí chọn | WSM | **TOPSIS** | ELECTRE | PROMETHEE | Nhận xét |
|---|---|---|---|---|---|
| Xếp hạng toàn phần | Có | **Có** | Thường chỉ bộ phận | II: có | Người mua cần một danh sách xếp hạng rõ |
| Dễ giải thích | Rất dễ | **Dễ** ("gần căn lý tưởng") | Khó | Trung bình | Người dùng phổ thông |
| Số tham số phụ | 0 | **0** | Ngưỡng $\bar C, \bar D$ | Hàm ưu tiên, ngưỡng | Ít tham số → ít cấu hình sai |
| Mức bù trừ | Mạnh | Trung bình | Yếu | Trung bình | |
| Chi phí tính toán (m=200) | Rất thấp | **Thấp** $O(mn)$ | $O(m^2 n)$ | $O(m^2 n)$ | Cả 4 đều chạy tốt với 200 căn |
| Lưu ý [GT §6.2] | Bù trừ mạnh | **Nhạy với chuẩn hóa và trọng số** | Phức tạp | Cần chọn hàm | → Bắt buộc phân tích độ nhạy |

TOPSIS cân bằng tốt nhất giữa khả năng xếp hạng toàn phần, khả năng giải thích và số tham số. Điểm yếu của nó (nhạy với chuẩn hóa/trọng số) được kiểm soát bằng **Stage 4 (đối chứng)** và **Stage 6 (độ nhạy)**.

### 4.3.2. Vì sao chọn AHP để xác định trọng số?

- Người mua **không phát biểu được trọng số chính xác** nhưng **so sánh được từng cặp** ("vị trí quan trọng hơn diện tích") → đúng điểm mạnh "khai thác đánh giá chuyên gia" của AHP [GT §6.2].
- Cấu trúc phân cấp tiêu chí (§2.3.1) khớp trực tiếp với cây AHP [GT §4.4.8].
- Có cơ chế **kiểm tra nhất quán** để phát hiện phán đoán mâu thuẫn.
- Hạn chế "số so sánh tăng nhanh" được xử lý bằng phân cấp: 5 nhóm → $\binom{5}{2}=10$ so sánh ở cấp 1; mỗi nhóm 3–5 tiêu chí con → 3–10 so sánh. Chế độ Cơ bản chỉ cần 10 so sánh.

### 4.3.3. Vì sao cần tầng rủi ro riêng?

MCDM ở Stage 4 coi các thuộc tính là **chắc chắn** [GT §6.1]. Nhưng hậu quả tài chính phụ thuộc biến môi trường có thể **ước lượng xác suất** → thuộc bối cảnh **rủi ro**, với phương pháp điển hình "giá trị kỳ vọng, cây quyết định, mô phỏng" [GT §6.1]. Tách tầng giúp:
- MCDM giữ được tính đơn giản, dễ giải thích;
- Mô phỏng chỉ chạy trên top-K → tiết kiệm tính toán;
- Người dùng thấy rõ đánh đổi "phù hợp" vs "an toàn tài chính".

### 4.3.4. Chi tiết kỹ thuật các mô hình cốt lõi

**(a) AHP** [GT §4.4.8]

1. Lập ma trận so sánh cặp $A=[a_{kl}]$, $a_{lk}=1/a_{kl}$, thang 1–3–5–7(–9).
2. Vector trọng số: vector riêng ứng với $\lambda_{max}$ (hoặc xấp xỉ bằng trung bình nhân hàng, chuẩn hóa tổng bằng 1).
3. Kiểm tra nhất quán. Giáo trình nêu bước "kiểm tra tính nhất quán"; công thức chuẩn của Saaty (bổ sung):
   $$CI = \frac{\lambda_{max} - n}{n - 1}, \qquad CR = \frac{CI}{RI(n)}$$
   với $RI(3)=0{,}58$, $RI(4)=0{,}90$, $RI(5)=1{,}12$, $RI(6)=1{,}24$, $RI(7)=1{,}32$. Chấp nhận nếu $CR < 0{,}1$; nếu không, hệ thống chỉ ra cặp mâu thuẫn nhất và yêu cầu người dùng xem lại.
4. Trọng số toàn cục của tiêu chí con = trọng số nhóm × trọng số cục bộ.

**Ví dụ (persona P2, cấp nhóm, đã tính kiểm chứng):**

| | C1 Tài chính | C2 Vị trí | C3 Đặc điểm | C4 Pháp lý | C5 Môi trường |
|---|---|---|---|---|---|
| C1 | 1 | 3 | 3 | 1 | 5 |
| C2 | 1/3 | 1 | 1 | 1/3 | 3 |
| C3 | 1/3 | 1 | 1 | 1/3 | 3 |
| C4 | 1 | 3 | 3 | 1 | 5 |
| C5 | 1/5 | 1/3 | 1/3 | 1/5 | 1 |

Kết quả: $w = (0{,}3435;\ 0{,}1290;\ 0{,}1290;\ 0{,}3435;\ 0{,}0551)$, $\lambda_{max}=5{,}0556$, $CI=0{,}0139$, $CR=0{,}0124 < 0{,}1$ → **nhất quán**. (Phương pháp trung bình nhân cho $w \approx (0{,}344;\ 0{,}129;\ 0{,}129;\ 0{,}344;\ 0{,}054)$, gần như trùng.)

**(b) Chuẩn hóa theo loại tiêu chí** [GT §4.4.2]

| Loại | Công thức dùng trong hệ |
|---|---|
| Lợi ích | Vector (cho TOPSIS): $r_{ij}=x_{ij}/\sqrt{\sum_i x_{ij}^2}$; Tuyến tính (cho WSM): $r_{ij}=x_{ij}/\max_i x_{ij}$ |
| Chi phí | TOPSIS: chuẩn hóa vector rồi lấy $\min$ làm lý tưởng tốt; WSM: $x'=1/x$ rồi tuyến tính, tức $r_{ij}=\min_i x_{ij}/x_{ij}$ |
| Không đơn điệu | $r_{ij}=\exp(-z_{ij}^2/2)$, $z_{ij}=(x_{ij}-x_j^{target})/\sigma_j$, sau đó coi như **lợi ích** |
| Định tính | Thang 1–5 → coi như lợi ích (hoặc chi phí nếu là thang rủi ro) |

**(c) TOPSIS** [GT §4.4.5] — 6 bước như giáo trình: chuẩn hóa → nhân trọng số → $A^*, A^-$ → $S_i^*, S_i^-$ → $C_i^*$ → xếp hạng giảm dần.

**Ví dụ minh họa (4 căn, 4 tiêu chí, đã tính kiểm chứng):**

| Căn | Giá (tỷ) — chi phí | Diện tích (m²) — lợi ích | Khoảng cách làm việc (km) — chi phí | Pháp lý (1–5) — lợi ích |
|---|---|---|---|---|
| H1 | 3,2 | 70 | 5 | 5 |
| H2 | 2,6 | 60 | 9 | 4 |
| H3 | 4,1 | 95 | 3 | 5 |
| H4 | 2,9 | 75 | 12 | 3 |
| $w$ | 0,40 | 0,20 | 0,25 | 0,15 |

Ma trận có trọng số $V$ (chuẩn hóa vector × $w$):

| Căn | Giá | DT | KC | PL |
|---|---|---|---|---|
| H1 | 0,1970 | 0,0920 | 0,0777 | 0,0866 |
| H2 | 0,1601 | 0,0789 | 0,1398 | 0,0693 |
| H3 | 0,2524 | 0,1249 | 0,0466 | 0,0866 |
| H4 | 0,1785 | 0,0986 | 0,1864 | 0,0520 |
| $A^*$ | 0,1601 | 0,1249 | 0,0466 | 0,0866 |
| $A^-$ | 0,2524 | 0,0789 | 0,1864 | 0,0520 |

| Căn | $S_i^*$ | $S_i^-$ | $C_i^*$ | Hạng TOPSIS | Điểm WSM | Hạng WSM | $\Phi$ PROMETHEE II | Hạng PROM. II |
|---|---|---|---|---|---|---|---|---|
| H1 | 0,0584 | 0,1275 | **0,6860** | **1** | 0,7724 | 2 | −0,0167 | 3 |
| H2 | 0,1054 | 0,1049 | 0,4988 | 3 | 0,7296 | 3 | 0,0667 | 2 |
| H3 | 0,0923 | 0,1512 | 0,6208 | 2 | **0,8537** | **1** | **0,1500** | **1** |
| H4 | 0,1476 | 0,0765 | 0,3413 | 4 | 0,6690 | 4 | −0,2000 | 4 |

**Bài học quan trọng từ ví dụ:** cùng dữ liệu, cùng trọng số, nhưng ba phương án xếp hạng khác nhau ở vị trí đầu (TOPSIS chọn H1, WSM và PROMETHEE II chọn H3). Nguyên nhân: WSM bù trừ mạnh (H3 đắt nhất nhưng bù bằng DT, KC, PL); PROMETHEE với hàm ưu tiên "thông thường" chỉ xét hơn/kém, bỏ qua mức chênh; TOPSIS phạt H3 vì nó *trùng* với lý tưởng xấu ở tiêu chí giá có trọng số lớn nhất. Đây chính là căn cứ thực nghiệm cho:
- **Stage 4 đối chứng nhiều phương pháp** và báo cáo mức đồng thuận;
- **Stage 6 phân tích độ nhạy** — đúng lưu ý "TOPSIS nhạy với chuẩn hóa và trọng số" [GT §6.2];
- Nguyên tắc **trình bày giả định, hạn chế và lý do khuyến nghị**, để người dùng quyết định [GT §7.1].

**(d) ELECTRE** [GT §4.4.6] — dùng cho chế độ "thận trọng": tính $C_{pq}$, $D_{pq}$ cho mọi cặp trong tập không bị trội (thường ≤ 50 căn → ≤ 2.450 cặp), ngưỡng $\bar C,\bar D$ = trung bình; lập đồ thị vượt trội; trả về **lõi** (kernel). Chỉ số không phù hợp dùng dạng chuẩn:
$$D_{pq} = \frac{\max_{j\in D(p,q)} |v_{pj}-v_{qj}|}{\max_j |v_{pj}-v_{qj}|}$$

**(e) PROMETHEE I/II** [GT §4.4.7] — dùng hàm ưu tiên đơn giản như giáo trình ở phiên bản đầu; phiên bản sau có thể thử hàm tuyến tính có ngưỡng (ví dụ giá chênh < 3% coi như bằng nhau). PROMETHEE I dùng để chỉ ra cặp **không so sánh được** (quan hệ J [GT §4.6.2]) → giải thích cho người dùng "hai căn này mạnh ở các mặt khác nhau, cần bạn tự cân nhắc".

**(f) OWA** [GT §4.5.3] — hai cách dùng:
1. **Thái độ rủi ro trên tiêu chí:** sắp các $r_{ij}$ của căn $i$ giảm dần rồi tích hợp với trọng số vị trí $W$. Người bi quan: ORness thấp (≈ 0,2–0,3) → chú trọng tiêu chí kém nhất; người lạc quan: ORness cao.
2. **Tổng hợp nhóm:** trọng số tiêu chí từ $k$ thành viên được tích hợp bằng OWA (hoặc trung bình nhân của các ma trận AHP).

*Lưu ý:* OWA chuẩn không gắn trọng số với nguồn (tiêu chí), nên khi muốn kết hợp cả tầm quan trọng tiêu chí và thái độ rủi ro, hệ sẽ dùng WSM/TOPSIS để có điểm, còn OWA dùng như một **hồ sơ đối chứng** hiển thị song song.

**(g) Bảng quyết định** [GT §4.3.1] — hàng là top-K căn (kèm cơ cấu vay mặc định), cột là 3 kịch bản lãi suất, ô là **tỷ lệ DTI** hoặc **tổng chi phí sở hữu 10 năm**. Chọn theo:
- Maximin (thận trọng — persona bi quan),
- Maximax (lạc quan),
- Giá trị kỳ vọng (trung tính) với xác suất kịch bản trong `market_params`.

**(h) Monte Carlo** [GT §4.8.4] — áp dụng đúng 8 bước của giáo trình:

| Bước GT | Áp dụng |
|---|---|
| 1. Xác định độ đo | $P(\text{DTI}_t > \theta)$; phân bố giá trị ròng sau 10 năm |
| 2. Mô tả hệ & phân bố | Dòng tiền tháng; $r, g, \gamma$, cú sốc theo `market_params` |
| 3. Phân bố tích lũy | Dùng sẵn trong `numpy.random` |
| 4–5. Sinh giá trị | Mỗi lần lặp sinh một quỹ đạo 120–300 tháng |
| 6. Trung bình, phương sai | Theo từng căn |
| 7. Lặp đến ổn định | Tăng N (1.000 → 10.000) đến khi sai số chuẩn của xác suất < 0,005 |
| 8. Lặp cho các phương án | Mỗi căn top-K × mỗi cơ cấu vay → chọn, kèm độ tin cậy |

**(i) LP cho cơ cấu vốn (mô-đun tùy chọn)** [GT §4.2.1]:
$$\min Z = r_b x_b + r_f x_f + 0 \cdot x_e$$
$$x_e + x_b + x_f = P_i + F_i,\quad x_e \le E,\quad x_b \le \lambda_{max} P_i,\quad x_f \le L_f,\quad x \ge 0$$
với $x_e$: vốn tự có, $x_b$: vay ngân hàng (lãi $r_b$), $x_f$: vay người thân (lãi $r_f$, hạn mức $L_f$). Có thể thêm ràng buộc DTI tuyến tính hóa.

## 4.4. Guideline lựa chọn mô hình (dạng quy tắc cho MBMS)

Hệ con quản trị mô hình cần chức năng "tự động chọn mô hình thích hợp" [GT §5.1.3]. Đề xuất bộ luật:

| # | Điều kiện | Mô hình được chọn/gợi ý |
|---|---|---|
| G1 | Luôn luôn | Hội (lọc) → Pareto |
| G2 | Người dùng cho được so sánh cặp | AHP; nếu CR ≥ 0,1 → yêu cầu sửa |
| G3 | Người dùng chỉ cho thứ tự ưu tiên | Loại bỏ dần (lexicographic) hoặc trọng số suy từ thứ tự (rank-sum: $w_j \propto n - rank_j + 1$) |
| G4 | Người dùng chỉ nói "thích căn A hơn B" trên vài cặp | Suy trọng số từ quan hệ ưa thích $P$ [GT §4.4.9] |
| G5 | Mặc định xếp hạng | TOPSIS + đối chứng WSM, PROMETHEE II |
| G6 | Thái độ rủi ro = bi quan, hoặc user story 5 | ELECTRE (lõi) + OWA ORness thấp + Maximin ở bảng quyết định |
| G7 | Thái độ rủi ro = lạc quan | OWA ORness cao + Maximax ở bảng quyết định |
| G8 | Chế độ nhóm (≥ 2 người) | Tổng hợp trọng số (trung bình nhân AHP hoặc OWA) → TOPSIS; hiển thị thêm xếp hạng riêng từng người |
| G9 | Hệ số đồng thuận Kendall τ giữa các phương pháp < 0,6 | Gắn cờ "kết quả nhạy với phương pháp", hiển thị song song, khuyến nghị xem phân tích độ nhạy |
| G10 | Có vay ngân hàng | Bảng quyết định + Monte Carlo cho top-K |
| G11 | Có nhiều nguồn vốn | LP cơ cấu vốn |
| G12 | Có chuỗi giá lịch sử của quận | Dự báo xu hướng → tham số $g$ cho Monte Carlo |

## 4.5. Kế hoạch kiểm chứng mô hình (model validation)

Theo bước "Đo hiệu quả" của mô hình hóa [GT §4.1.2] và "Xác minh và thẩm định mô hình" [GT §7.1]:

| Loại | Phương pháp | Tiêu chuẩn đạt |
|---|---|---|
| **Xác minh (verification)** — mô hình được cài đặt đúng | Unit test với ví dụ tính tay: ví dụ TOPSIS §4.3.4(c), ví dụ AHP §4.3.4(a), ví dụ bảng quyết định đầu tư [GT §4.3.1] (Maximax → bia rượu, Maximin → thuốc lá, kỳ vọng → quần áo) | Khớp đến 4 chữ số |
| | Tính chất: phương án trội luôn có điểm ≥ phương án bị trội (với WSM, TOPSIS) | 100% cặp trội được tiêm |
| | OWA: $W=(1,0,…)$ → max; $W=(0,…,1)$ → min; đều → trung bình [GT §4.5.3] | Đúng |
| **Thẩm định (validation)** — mô hình phản ánh đúng ưu tiên | Với mỗi persona, kiểm tra top-5 có "hợp lý" theo mô tả persona (đánh giá định tính) | ≥ 4/5 căn hợp lý |
| | So sánh với "lựa chọn chuẩn" do người đánh giá (3–5 người) tự chọn trên tập nhỏ 10–15 căn | Hit@5 ≥ 0,6 |
| **Độ ổn định** | Nhiễu trọng số ±10% (Monte Carlo trên $w$, chuẩn hóa lại) — đo tần suất mỗi căn đứng top-1, top-5 | Báo cáo "xác suất đứng đầu" |
| | Rank reversal: thêm/bớt một căn không liên quan, kiểm tra thứ tự các căn còn lại | Báo cáo tỷ lệ đảo hạng |
| **Đồng thuận** | Spearman ρ, Kendall τ giữa TOPSIS / WSM / PROMETHEE II / (ELECTRE lõi) | Báo cáo ma trận tương quan |

---

# 5. Giai đoạn 5 — Kế hoạch cài đặt

## 5.1. Chiến lược phát triển

Theo [GT §5.2.2], có 4 chiến lược: viết chương trình chuyên biệt, dùng bộ sinh DSS, phát triển cho tình huống đặc thù, hoặc tích hợp. Đề tài chọn **tích hợp**: viết **lõi mô hình chuyên biệt** bằng Python (để kiểm soát và giải thích được thuật toán — yêu cầu của luận văn) và dùng **framework giao diện có sẵn** (Streamlit) như một "bộ sinh" cho hệ con hội thoại để phát triển nhanh.

Phương pháp: **lặp và mẫu thử (iterative prototyping)** [GT §5.2.4] — mỗi vòng đi qua đủ chu trình phân tích → thiết kế → thử nghiệm → đánh giá → tinh chỉnh.

## 5.2. Kiến trúc hệ thống (4 hệ con)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                    HỆ CON HỘI THOẠI (Dialog / UI)                         │
│  Streamlit: Hồ sơ │ Ràng buộc │ Trọng số (AHP/slider) │ Kết quả │ So sánh │
│             │ Rủi ro │ Độ nhạy │ Giải thích │ Chế độ nhóm                 │
└───────────────┬──────────────────────────────┬───────────────────────────┘
                │ API nội bộ (Python service)   │
┌───────────────▼──────────────┐   ┌───────────▼──────────────────────────┐
│ HỆ CON QUẢN TRỊ MÔ HÌNH       │   │ HỆ CON QUẢN TRỊ TRI THỨC              │
│ - Model base: filters, pareto,│◄─►│ - Rule base (YAML): pháp lý, tài     │
│   wsm, topsis, electre,       │   │   chính, chất lượng dữ liệu           │
│   promethee, ahp, owa,        │   │ - Inference engine (forward chaining) │
│   decision_table, montecarlo, │   │ - Explanation generator               │
│   lp_financing, sensitivity   │   │ - (Tùy chọn) luật học từ cây QĐ       │
│ - Model catalog (YAML)        │   └───────────▲──────────────────────────┘
│ - MBMS: registry, selector    │               │
│   (luật G1–G12), pipeline     │               │
└───────────────┬──────────────┘               │
                │                               │
┌───────────────▼───────────────────────────────┴──────────────────────────┐
│ HỆ CON QUẢN TRỊ DỮ LIỆU                                                    │
│ - SQLite (listings, districts, pois, user_profile, ahp_judgments,         │
│   market_params, sessions)                                                │
│ - Data catalog (data_dictionary.yaml)                                      │
│ - Query layer (pandas / SQLAlchemy) + kiểm tra chất lượng                  │
│ - Nguồn: nội bộ (dataset), bên ngoài (tham số thị trường), riêng (user)    │
└──────────────────────────────────────────────────────────────────────────┘
```

## 5.3. Công nghệ đề xuất

| Thành phần | Công nghệ | Lý do |
|---|---|---|
| Ngôn ngữ | Python 3.11+ | Hệ sinh thái khoa học dữ liệu |
| Tính toán | numpy, pandas, scipy (`linprog` cho LP) | Chuẩn, ổn định |
| CSDL | SQLite + SQLAlchemy | Nhẹ, đủ cho 200 bản ghi, dễ chuyển sang PostgreSQL |
| Giao diện | Streamlit | Phát triển nhanh, tương tác tốt cho what-if |
| Biểu đồ | Plotly | Radar, bar, histogram Monte Carlo, bản đồ |
| Bản đồ | pydeck / folium | Hiển thị vị trí căn và POI |
| Luật tri thức | YAML + engine tự viết (hoặc `durable_rules`/`experta`) | Tách tri thức khỏi điều khiển — "thuật toán = logic + điều khiển" [GT §5.1.2] |
| Kiểm thử | pytest, hypothesis | Unit test + property-based test |
| Đóng gói | Docker (tùy chọn) | Demo dễ dàng |

## 5.4. Cấu trúc thư mục

```text
hp-dss/
├── config/
│   ├── dataset.yaml            # tham số sinh dữ liệu
│   ├── market_params.yaml      # kịch bản lãi suất, phân bố
│   ├── model_catalog.yaml      # danh mục mô hình
│   └── rules/
│       ├── legal.yaml
│       ├── finance.yaml
│       └── data_quality.yaml
├── data/
│   ├── raw/ processed/
│   ├── data_dictionary.yaml
│   └── hpdss.sqlite
├── scripts/
│   └── generate_dataset.py
├── hpdss/
│   ├── data/                   # HỆ CON DỮ LIỆU
│   │   ├── repository.py       # truy vấn, CRUD
│   │   ├── catalog.py          # đọc data dictionary
│   │   ├── features.py         # khoảng cách, DTI, đơn giá/TB quận
│   │   └── quality.py          # thiếu, ngoại lai, trùng lặp
│   ├── models/                 # HỆ CON MÔ HÌNH — cơ sở mô hình
│   │   ├── base.py             # interface chung
│   │   ├── normalization.py
│   │   ├── filters.py          # conjunctive, disjunctive, lexicographic
│   │   ├── pareto.py
│   │   ├── wsm.py  topsis.py  electre.py  promethee.py
│   │   ├── ahp.py  owa.py  preference_relation.py
│   │   ├── decision_table.py   # maximax, maximin, expected value
│   │   ├── montecarlo.py
│   │   ├── lp_financing.py
│   │   └── sensitivity.py
│   ├── mbms/                   # HỆ QUẢN TRỊ CƠ SỞ MÔ HÌNH
│   │   ├── registry.py         # đăng ký/liệt kê mô hình
│   │   ├── selector.py         # luật G1–G12
│   │   └── pipeline.py         # kết hợp mô hình Stage 0–7
│   ├── knowledge/              # HỆ CON TRI THỨC
│   │   ├── rule_engine.py
│   │   └── explainer.py
│   └── ui/                     # HỆ CON HỘI THOẠI
│       ├── app.py
│       └── pages/ 1_Profile.py 2_Weights.py 3_Ranking.py
│                  4_Compare.py 5_Risk.py 6_Sensitivity.py 7_Group.py
├── notebooks/                  # kiểm chứng mô hình, phân tích dataset
├── tests/
└── docs/                       # báo cáo D1–D6
```

## 5.5. Đặc tả interface mô hình (MBMS)

```python
# hpdss/models/base.py
from dataclasses import dataclass
import numpy as np, pandas as pd

@dataclass
class DecisionProblem:
    alternatives: pd.DataFrame        # m × n, đã có đặc trưng dẫn xuất
    criteria: list[str]
    criterion_types: dict[str, str]   # benefit | cost | non_monotonic | qualitative_benefit | qualitative_cost
    targets: dict[str, tuple]         # cho non_monotonic: (target, sigma)
    weights: np.ndarray               # sum = 1

@dataclass
class RankingResult:
    scores: pd.Series                 # chỉ số theo listing_id
    ranking: list[str]
    details: dict                     # S*, S-, Φ+, Φ-, C_pq… để giải thích
    method: str
    assumptions: list[str]

class MCDMModel:
    name: str; reference: str         # ví dụ "GT §4.4.5"
    def rank(self, problem: DecisionProblem) -> RankingResult: ...
```

`model_catalog.yaml` mô tả mỗi mô hình: tên, mục giáo trình, đầu vào bắt buộc, đầu ra, giả định, độ phức tạp, mức bù trừ → MBMS dùng để liệt kê, truy vấn và chọn mô hình [GT §5.1.3].

## 5.6. Cơ sở tri thức (mẫu luật)

```yaml
# config/rules/legal.yaml
- id: L01
  if: "legal_status <= 2"
  then: {flag: danger, message: "Pháp lý rủi ro cao (giấy tay/HĐ góp vốn). Cần luật sư kiểm tra trước khi đặt cọc."}
- id: L02
  if: "legal_status == 3 and developer_reputation <= 2"
  then: {flag: warning, message: "Mua qua HĐMB với CĐT ít uy tín: rủi ro chậm cấp sổ."}
# config/rules/finance.yaml
- id: F01
  if: "dti > 0.40"
  then: {flag: danger, message: "Trả góp vượt 40% thu nhập ở lãi suất hiện tại."}
- id: F02
  if: "p_dti_exceed > 0.20"
  then: {flag: warning, message: "Mô phỏng: >20% khả năng trả góp vượt ngưỡng khi lãi suất thả nổi."}
- id: F03
  if: "equity_after_purchase < 6 * monthly_expense"
  then: {flag: warning, message: "Không còn quỹ dự phòng 6 tháng sau khi mua."}
# config/rules/data_quality.yaml
- id: Q01
  if: "unit_price_ratio_to_district > 1.8 or unit_price_ratio_to_district < 0.5"
  then: {flag: warning, message: "Đơn giá bất thường so với khu vực — nghi tin không chính xác."}
```

Chuỗi giá trị theo giáo trình: **Dữ liệu → Thông tin → Tri thức → Suy diễn → Khuyến nghị** [GT §5.1.2]. Bộ giải thích (explainer) tạo các câu như: *"H017 đứng đầu vì gần nơi làm việc (top 10%), pháp lý sổ hồng, giá dưới trung bình quận 8%; điểm yếu: tầng thấp hơn mong muốn."*

## 5.7. Thiết kế giao diện (hệ con hội thoại)

Tuân theo yêu cầu: dễ học, hiển thị rõ, cho điều chỉnh tham số, hỗ trợ giải thích, phản hồi nhanh, phù hợp trình độ người dùng [GT §5.1.4].

| Màn hình | Nội dung | Tương ứng giai đoạn quyết định |
|---|---|---|
| 1. Hồ sơ | Vốn, thu nhập, nơi làm việc, nhu cầu, thái độ rủi ro (câu hỏi đơn giản) | Tìm hiểu |
| 2. Ràng buộc | Ngân sách, DTI, số PN tối thiểu, pháp lý tối thiểu, quận | Phân tích |
| 3. Ưu tiên | Chế độ Cơ bản: slider 5 nhóm; Chế độ AHP: so sánh cặp, hiển thị CR tức thì | Phân tích |
| 4. Kết quả | Bảng xếp hạng (TOPSIS) + cột đối chứng + cờ cảnh báo; bản đồ | Lựa chọn |
| 5. So sánh | Chọn 2–4 căn → radar chart, bảng điểm mạnh/yếu | Lựa chọn |
| 6. Rủi ro | Bảng quyết định 3 kịch bản; histogram Monte Carlo; chỉnh tỷ lệ vay/kỳ hạn | Lựa chọn |
| 7. Độ nhạy | Slider trọng số → thứ hạng cập nhật ngay; biểu đồ "xác suất đứng đầu" | Lựa chọn (what-if) |
| 8. Nhóm | Mỗi thành viên nhập trọng số → kết quả chung + bất đồng | GDSS |
| 9. Giải thích | "Vì sao căn này?", "Vì sao căn kia bị loại?" | Xuyên suốt |

## 5.8. Kế hoạch lặp (iterations)

| Vòng | Phạm vi (vấn đề nhỏ nhưng quan trọng [GT §5.2.4]) | Kết quả | Đánh giá cuối vòng |
|---|---|---|---|
| **I0** — Nền tảng | Sinh dataset, CSDL, data catalog, kiểm tra chất lượng | `listings.csv`, `hpdss.sqlite`, báo cáo V1–V10 | Dataset đạt checklist §3.5 |
| **I1** — MVP | Lọc hội + Pareto + WSM + TOPSIS với trọng số slider; UI màn 1–4 | Xếp hạng được cho 1 persona | Unit test ví dụ §4.3.4; demo với 1–2 người dùng |
| **I2** — Trọng số & đối chứng | AHP + CR; PROMETHEE I/II; ELECTRE; so sánh phương pháp; UI màn 3, 5 | Ma trận đồng thuận phương pháp | Kiểm thử với 4 persona |
| **I3** — Rủi ro | Bảng quyết định, Monte Carlo, LP cơ cấu vốn; UI màn 6 | Báo cáo rủi ro top-K | Kiểm tra hội tụ Monte Carlo |
| **I4** — Tri thức & giải thích | Rule engine, explainer, cảnh báo; UI màn 9 | Giải thích tự động | Người dùng đánh giá độ dễ hiểu |
| **I5** — Độ nhạy & nhóm | Sensitivity analysis, OWA, chế độ nhóm; UI màn 7–8 | Hoàn thiện chức năng | Đánh giá người dùng 5–10 người |
| **I6** — Hoàn thiện | Tối ưu hiệu năng, tài liệu, đóng gói | Bản demo + báo cáo | Bảo vệ |

Yếu tố then chốt theo giáo trình: **tương tác liên tục giữa người sử dụng, người thiết kế và kỹ thuật viên** [GT §5.2.4] → cuối mỗi vòng có một buổi thử với người dùng thật (bạn bè/đồng nghiệp đang hoặc từng tìm mua nhà).

## 5.9. Kế hoạch kiểm thử

| Mức | Nội dung | Công cụ |
|---|---|---|
| Unit | Mỗi mô hình với ví dụ tính tay; chuẩn hóa từng loại tiêu chí; công thức trả góp | pytest |
| Property | Tính chất: trội ⇒ điểm không thấp hơn; OWA nằm giữa min và max; trọng số AHP tổng = 1 | hypothesis |
| Tích hợp | Pipeline Stage 0–7 cho 4 persona chạy không lỗi, thời gian < ngưỡng | pytest + timing |
| Hệ thống | Kịch bản user story 1–6 | Thủ công + checklist |
| Chấp nhận | Đánh giá người dùng: SUS (System Usability Scale), độ tin tưởng, Hit@5 | Phiếu khảo sát |

## 5.10. Đối chiếu checklist xây dựng DSS thực tế [GT §7.1]

| Mục checklist | Đáp ứng trong kế hoạch |
|---|---|
| Xác định người quyết định và quyền quyết định | §1.4 |
| Phân biệt mục tiêu với tiêu chí đo lường | §1.5 (mục tiêu) vs §2.3 (tiêu chí) |
| Xác định phương án và ràng buộc | §2.1, §2.4 |
| Tách biến điều khiển khỏi biến môi trường | §2.1.1 – §2.1.2 |
| Kiểm tra nguồn, độ tin cậy và chi phí dữ liệu | §1.6.4, §1.8, §3.5 – §3.6 |
| Chọn mô hình phù hợp, không theo công nghệ sẵn có | §4.1 – §4.2 |
| Xác minh và thẩm định mô hình | §4.5 |
| Phân tích độ nhạy theo dữ liệu và trọng số | Stage 6, §4.5 |
| Trình bày giả định, hạn chế và lý do khuyến nghị | §5.6 explainer, `RankingResult.assumptions` |
| Để người dùng kiểm soát quyết định cuối | §0.1, màn hình 4–7, không có nút "tự động mua" |
| Thu nhận phản hồi, cập nhật dữ liệu/mô hình/tri thức | §5.8 vòng lặp, FK3, lưu `sessions` |

---

# 6. Lịch trình tổng thể & rủi ro dự án

## 6.1. Lịch trình (12 tuần, có thể co giãn)

| Tuần | Công việc | Deliverable |
|---|---|---|
| 1 | Tìm hiểu: khảo sát tài liệu, thị trường, phỏng vấn 3–5 người từng mua nhà | Bản nháp D1 |
| 2 | Hoàn thiện D1; Phân tích: hệ tiêu chí, lưu đồ ảnh hưởng, ràng buộc | D1, bản nháp D2 |
| 3 | Hoàn thiện D2; thiết kế lược đồ dữ liệu, cấu hình sinh dữ liệu | D2 |
| 4 | Sinh dataset, kiểm định (I0) | D3 |
| 5 | Notebook kiểm chứng mô hình (WSM, TOPSIS, AHP, PROMETHEE, ELECTRE) | Bản nháp D4 |
| 6 | I1 — MVP | Demo 1 |
| 7 | I2 — AHP, đối chứng | D4 |
| 8 | I3 — Rủi ro | Demo 2 |
| 9 | I4 — Tri thức & giải thích | |
| 10 | I5 — Độ nhạy & nhóm; đánh giá người dùng | Demo 3 |
| 11 | I6 — Hoàn thiện, phân tích kết quả đánh giá | D5, D6 |
| 12 | Viết báo cáo cuối, slide bảo vệ | Báo cáo luận văn |

## 6.2. Rủi ro dự án và biện pháp

| Rủi ro | Mức | Biện pháp |
|---|---|---|
| Dataset giả lập không có đủ xung đột tiêu chí → MCDM tầm thường | Cao | Kiểm tra V6; điều chỉnh tham số nhiễu |
| Người dùng thấy AHP khó dùng | Trung bình | Chế độ Cơ bản (slider); chế độ thứ tự ưu tiên (G3) |
| Các phương pháp cho kết quả khác nhau gây hoang mang | Trung bình | Trình bày như "mức đồng thuận"; giải thích nguyên nhân; xác suất đứng đầu |
| Tham số thị trường giả định không thực tế | Trung bình | Đưa vào file cấu hình; nêu rõ trong giả định; phân tích độ nhạy theo tham số |
| Phạm vi phình to (thêm định giá ML, chatbot…) | Trung bình | Giữ các mở rộng ở mục "hướng phát triển"; hoàn thành I0–I5 trước |
| Thiếu người dùng thử nghiệm | Thấp | Dùng persona + đồng nghiệp/bạn học |

---

# 7. Phụ lục

## 7.1. Bảng ánh xạ nội dung kế hoạch ↔ giáo trình

| Nội dung giáo trình | Mục kế hoạch |
|---|---|
| §2.1 TPS/MIS/DSS | §1.2 |
| §2.3 Định nghĩa DSS | §0.1, §4.2 |
| §2.4 Đặc tính DSS | §1.3, §2.6 |
| §2.6 Kiến trúc 4 hệ con | §2.6.1, §5.2 |
| §2.8 Phạm vi ứng dụng | §1.1 |
| §2.9 Phân lớp năng lực | §1.2 |
| §3.2 Mức ra quyết định | §1.3.1 |
| §3.3 Quá trình ra quyết định | §0.2, toàn bộ cấu trúc |
| §3.4 Đánh giá phương án | §2.4 |
| §3.5 Môi trường ra quyết định | §1.6 |
| §3.6 Phân loại môi trường | §1.6.5 |
| §3.7 Phát biểu bài toán, lưu đồ ảnh hưởng | §2.1, §2.2 |
| §4.1 Mô hình hóa | §4.5 |
| §4.2 LP | §4.3.4(i) |
| §4.3 Bảng quyết định, cây quyết định | §4.3.4(g), Stage 7 |
| §4.4 MCDM (chuẩn hóa, trọng số, trội, hội, TOPSIS, ELECTRE, PROMETHEE, AHP) | §2.3, §4.3 |
| §4.5 Toán tử tích hợp, OWA | §4.3.4(f) |
| §4.6 Quan hệ so sánh P, I, J | §4.3.4(e) |
| §4.7 Dự báo | §4.1, G12 |
| §4.8 Mô phỏng Monte Carlo | §4.3.4(h) |
| §5.1 Các hệ con | §5.2 – §5.7 |
| §5.2 Xây dựng DSS, lặp & mẫu thử, GDSS | §5.1, §5.8, chế độ nhóm |
| §7 Quy trình chọn phương pháp, checklist | §4.2, §5.10 |

## 7.2. Đề xuất cấu trúc báo cáo luận văn

1. Mở đầu: bối cảnh, mục tiêu, phạm vi.
2. Cơ sở lý thuyết: DSS, quá trình ra quyết định, MCDM, mô phỏng (tóm từ giáo trình).
3. Tìm hiểu bài toán (D1).
4. Phân tích và mô hình hóa bài toán (D2).
5. Dữ liệu (D3).
6. Lựa chọn và kiểm chứng mô hình (D4).
7. Thiết kế và cài đặt hệ thống (D5).
8. Thực nghiệm và đánh giá (D6).
9. Kết luận và hướng phát triển: dữ liệu thật, định giá bằng học máy, tác tử hội thoại (LLM) cho hệ con hội thoại, CBR.

## 7.3. Hướng phát triển (ngoài phạm vi lõi)

- Thu thập dữ liệu thật từ các trang tin BĐS (tuân thủ điều khoản sử dụng).
- Mô hình định giá để phát hiện căn "đắt/rẻ so với giá trị".
- Suy diễn theo trường hợp (CBR) [GT §4.10]: gợi ý dựa trên lựa chọn của người có hồ sơ tương tự.
- Tác tử hội thoại [GT §3.7.2] dùng LLM để thu thập ưu tiên bằng ngôn ngữ tự nhiên và chuyển thành ma trận so sánh cặp, trong khi lõi tính toán vẫn là các mô hình định lượng có thể kiểm chứng.
