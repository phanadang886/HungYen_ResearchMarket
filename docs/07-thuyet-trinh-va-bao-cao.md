# 07. Thuyết trình, báo cáo và demo

Phụ trách chính: **P5 – Tuấn Anh**. Cả nhóm gửi nội dung theo mục được phân công. Nộp bản PDF trước khi nộp bài.

Thành viên: P1 – Minh Tuấn (Data nền), P2 – Viết Cường (Data lớp động), P3 – Phan Anh (Backend + token), P4 – Minh Quân (Design + FE bản đồ), P5 – Tuấn Anh (Dashboard + QA + slide/báo cáo/demo).

## 1. Dàn ý slide (12–15 slide, khoảng 5–7 phút nói)

| # | Slide | Nội dung chính | Người chuẩn bị | Người nói gợi ý |
|---|---|---|---|---|
| 1 | Tiêu đề | Tên dự án, tỉnh Hưng Yên (mã 33), tên 5 thành viên | P5 – Tuấn Anh | P5 – Tuấn Anh |
| 2 | Đặt vấn đề & mục tiêu | Cần khảo sát thị trường tỉnh Hưng Yên: dân số, hạ tầng, PoI, doanh nghiệp; mục tiêu trực quan hóa trên bản đồ | P5 – Tuấn Anh | P5 – Tuấn Anh |
| 3 | Giới thiệu tỉnh | Vị trí, số xã/phường, dân số, diện tích, ảnh bản đồ tổng quan (địa bàn Hưng Yên sau sáp nhập 2025) | P1 – Minh Tuấn | P1 – Minh Tuấn |
| 4 | Kiến trúc hệ thống | Sơ đồ: dữ liệu thô → GeoJSON → FastAPI → React + WeMap; vì sao chọn đơn giản | P3 – Phan Anh | P3 – Phan Anh |
| 5 | Nguồn & quy trình dữ liệu | 6 nhóm dữ liệu lấy từ đâu, năm nào, làm sạch ra sao, công cụ (OSM, GSO, Geocoder) | P1 – Minh Tuấn + P2 – Viết Cường | P1 – Minh Tuấn |
| 6 | Lớp ranh giới & xã/phường | [Ranh giới tỉnh khi tắt lớp xã](screenshots/m1-province.png), 104 xã/phường, cách ghép và kiểm tra tổng dân số | P1 – Minh Tuấn | P1 – Minh Tuấn |
| 7 | Dân số theo xã/phường | So sánh [mật độ](screenshots/m1-density.png) và [dân số](screenshots/m1-population.png), top 5–10 xã đông/dày nhất, nhận xét ngắn | P1 – Minh Tuấn | P1 – Minh Tuấn |
| 8 | Giao thông & PoI | Số km đường/ số đoạn, tỷ lệ ngõ/ngách, số PoI theo nhóm, điểm nổi bật | P2 – Viết Cường | P2 – Viết Cường |
| 9 | Doanh nghiệp | Số công ty mẫu, tiêu chí chọn, tỷ lệ geocode thành công, phân bố theo ngành | P2 – Viết Cường | P2 – Viết Cường |
| 10 | Demo sản phẩm | [Popup xã Diên Hà](screenshots/m1-popup.png), [demo M1](#demo-m1): bật/tắt lớp và đổi chỉ số. Bản đầy đủ: lọc, biểu đồ. | P4 – Minh Quân + P5 – Tuấn Anh | P4 – Minh Quân (thao tác) |
| 11 | Hạn chế & bài học | WeMap không có API tải dataset; OSM thiếu ngõ nhỏ; dân số có năm thiếu; geocode có sai số | P5 – Tuấn Anh + cả nhóm | P5 – Tuấn Anh |
| 12 | Phân công & đóng góp | Bảng tóm tắt mỗi người làm gì | P5 – Tuấn Anh | P5 – Tuấn Anh |
| 13 | Kết luận & hướng phát triển | Ứng dụng thực tế cho khảo sát thị trường; hướng mở rộng: thêm tỉnh, phân tích, báo cáo tự động | P5 – Tuấn Anh | P5 – Tuấn Anh |
| 14 | Cảm ơn & Q&A | Liên hệ, link repo/demo/video | P5 – Tuấn Anh | Cả nhóm |

Gợi ý trình bày:
- Mỗi slide ≤ 6 dòng chữ, chữ to, dùng ảnh chụp bản đồ/ biểu đồ thật.
- Đưa link repo + video demo + ảnh chụp dự phòng vào slide dự phòng (slide ẩn).
- Ghi rõ "Nguồn: ..." dưới mỗi bảng số liệu.

## 2. Dàn ý báo cáo (10–15 trang)

1. **Mở đầu:** lý do chọn tỉnh, mục tiêu, phạm vi, phân công nhóm.
2. **Dữ liệu:** 6 nhóm, nguồn từng nhóm, năm, giấy phép, quy trình thu thập – làm sạch, schema GeoJSON, số lượng bản ghi từng lớp.
3. **Thiết kế hệ thống:** kiến trúc, công nghệ, lý do chọn, cấu trúc repo.
4. **Cài đặt:** các bước triển khai chính, cách chạy, các chức năng đã có (bản đồ, layer, choropleth, popup, lọc, biểu đồ, tìm kiếm/chỉ đường nếu có).
5. **Kết quả:** ảnh chụp sản phẩm, một vài nhận xét thống kê (xã đông nhất, mật độ PoI, cơ cấu ngành, phân bố công ty...).
6. **Hạn chế:** đặc điểm WeMap SDK (không có dữ liệu dân số/công ty; không API tải dataset), độ phủ OSM, năm dân số, tỷ lệ geocode, hiệu năng file lớn.
7. **Kết luận & hướng phát triển.**
8. **Tài liệu tham khảo:** link WeMap docs, nguồn dữ liệu, tài liệu thư viện.
9. **Phụ lục:** bảng phân công cá nhân, bảng câu hỏi kiểm thử, link dữ liệu thô.

P1 – Minh Tuấn viết mục dữ liệu nền (mục 2 phần ranh giới, xã/phường, dân số); P2 – Viết Cường viết mục đường/PoI/công ty; P3 – Phan Anh viết mục kiến trúc/cài đặt; P4 – Minh Quân viết mục giao diện/bản đồ; P5 – Tuấn Anh biên tập toàn bộ + kết quả + hạn chế.

## Demo M1

**60 giây · P4 thao tác.** [Chạy BE và FE](../README.md#bắt-đầu-nhanh), mở [M1](http://127.0.0.1:5173/?preview=m1) trên **Nền trơn**. Mở **Chú giải** nếu đang thu gọn. Nếu cần chuyển sang demo đầy đủ, mở [trang 5 lớp](http://127.0.0.1:5173/) ở tab riêng.

| Thời gian | Thao tác | Lời dẫn |
|---|---|---|
| 0–15 giây | Tắt **Xã/Phường và dân số**, sau đó bật lại. | “Viền xanh đậm là ranh giới tỉnh Hưng Yên. Bên trong là 104 xã, phường theo bộ dữ liệu năm 2025.” |
| 15–30 giây | Chỉ vào chú giải **Mật độ dân số**. Rê chuột qua một xã, không cần bấm. | “Màu càng đậm thì số người trên mỗi km² càng cao. Khi rê chuột, ta thấy cả dân số, mật độ và năm thống kê.” |
| 30–45 giây | Đổi sang **Dân số** và chỉ vào đơn vị mới trong chú giải. | “Bây giờ màu biểu thị tổng số người, không chia cho diện tích. Vì vậy một xã đông dân chưa chắc là xã có mật độ cao.” |
| 45–60 giây | Tắt rồi bật **Ranh giới tỉnh**, giữ lớp xã bật. Đổi lại **Mật độ dân số** và bấm ⌖. | “Hai lớp bật tắt độc lập. Nếu thiếu số liệu, xã sẽ có màu xám chứ không bị tính là 0.” |

**Ảnh dự phòng cho slide 7 và 10** · Chrome, 1366×768, dữ liệu thật. Bấm ảnh để mở bản gốc.

| Slide 7 · Mật độ dân số | Slide 10 · Rê chuột xem số liệu |
|---|---|
| [![Bản đồ mật độ và chú giải](screenshots/m1-density.png)](screenshots/m1-density.png) | [![Xã Diên Hà: 40.167 người, 1.471,3 người/km²](screenshots/m1-popup.png)](screenshots/m1-popup.png) |

Nguồn để ghi dưới ảnh: [dữ liệu xã/phường](../data/processed/wards.geojson), trường `source_population`: sapnhap.bando.com.vn (Nghị quyết số 1666/NQ-UBTVQH15), năm 2025. [Lưu ý về ranh giới ven biển và nền WeMap](qa-checklist.md#bảng-bug).

## 3. Kịch bản demo 5–7 phút

| Thời gian | Người | Thao tác / lời nói |
|---|---|---|
| 0:00–0:30 | P4 – Minh Quân | Mở [bản đầy đủ](http://127.0.0.1:5173/). Giới thiệu: dashboard bản đồ tỉnh Hưng Yên, 6 nhóm dữ liệu, nguồn từ GeoJSON qua FastAPI. |
| 0:30–1:30 | P1 – Minh Tuấn | Chỉ bật ranh giới và xã/phường. Rê chuột lên một xã để xem tên, dân số, mật độ và năm. Giải thích thang màu, nêu tổng số xã/phường và nguồn dân số. |
| 1:30–2:30 | P2 – Viết Cường | Bật lớp đường: phân biệt đường chính với ngõ/ngách. Bật lớp PoI, lọc ví dụ "education" hoặc "health". Nêu tổng số điểm. |
| 2:30–3:30 | P2 – Viết Cường | Bật lớp công ty; lọc theo ngành; click 1 công ty xem địa chỉ, trạng thái geocode. Nêu số công ty, tỷ lệ geocode thành công. |
| 3:30–4:30 | P5 – Tuấn Anh | Chỉ vào panel: biểu đồ dân số theo xã (top 10), biểu đồ cơ cấu ngành; giải thích 1 nhận xét thống kê. |
| 4:30–5:30 | P3 – Phan Anh | (Nếu kịp) dùng ô tìm kiếm WeGeocoder hoặc chỉ đường; giải thích ngắn kiến trúc + token bảo mật. |
| 5:30–6:30 | P5 – Tuấn Anh | Tóm tắt hạn chế + hướng phát triển; cảm ơn. |

Quy tắc demo:
- **Luôn có thứ tự dự phòng:** nếu mạng lỗi → mở video demo đã quay; nếu máy lỗi → dùng ảnh chụp trong slide.
- Chuẩn bị sẵn 1 tab mở sẵn bản đồ, 1 tab mở video, 1 thư mục ảnh chụp.
- Không bấm quá nhanh; mỗi thao tác nói rõ đang làm gì.
- Tập bấm giờ ít nhất 2 lần (Ngày 15, Ngày 18).

## 4. Câu hỏi thường gặp và gợi ý trả lời

| Câu hỏi | Gợi ý trả lời (ngắn gọn) |
|---|---|
| Vì sao chọn Hưng Yên? | Hưng Yên là vùng chiến lược thời gian gần đây: kết nối Hà Nội – Hải Phòng, hạ tầng và thu hút đầu tư công nghiệp – đô thị; sau sáp nhập 2025 với Thái Bình, quy mô và không gian phát triển mở rộng. Dữ liệu dùng địa bàn sau sáp nhập. |
| WeMap có sẵn dữ liệu không, sao không lấy luôn? | WeMap có bản đồ nền và geocoder/routing; tài liệu công khai không có API tải GeoJSON ranh giới, không có dữ liệu dân số/công ty. Nhóm tự thu thập và chuẩn hóa theo schema. |
| Vì sao không dùng Google Maps? | WeMap là bản đồ Việt Nam, có geocoder tiếng Việt và được yêu cầu dùng trong đề. Google Maps gắn chi phí/tài khoản; nhóm chọn WeMap cho bản đồ nền. |
| Dân số lấy năm nào, nguồn nào? | Ghi rõ năm trong `population_year` và nguồn trong `source_population`; slide/báo cáo ghi link nguồn. Xã thiếu số liệu để `null` và nêu rõ. |
| Làm sao biết tọa độ công ty đúng? | Dùng WeMap Geocoder theo địa chỉ; phân loại `exact`/`approximate`/`manual`; kiểm tra tay 30 điểm; báo cáo tỷ lệ từng loại. |
| File lớn vậy bản đồ có lag không? | Nhóm đã simplify/lọc; đo kích thước từng file; nếu cần bật gzip; ghi rõ hạn chế nếu còn nặng. |
| Nếu đổi bản đồ nền có mất lớp riêng không? | Có, style mới sẽ xóa layer riêng; nhóm thêm lại trong `style.load` nếu dùng đổi style. |
| Nhóm chia việc thế nào? | Trình bày theo `docs/04`: P1 – Minh Tuấn (data nền), P2 – Viết Cường (data động), P3 – Phan Anh (backend/token), P4 – Minh Quân (design + bản đồ), P5 – Tuấn Anh (dashboard/QA/slide). |
| Điểm khác biệt/hạn chế lớn nhất? | Hạn chế: OSM thiếu ngõ nhỏ, dân số cấp xã có năm thiếu; điểm mạnh: hệ thống tự chứa dữ liệu GeoJSON, mở rộng tỉnh khác chỉ cần thay file. |

## 5. Checklist bằng chứng nộp bài

- [ ] Link repo GitHub (quyền truy cập đúng quy định).
- [ ] Web demo chạy local theo README (hoặc link deploy + video).
- [ ] Video demo 5–7 phút (dự phòng).
- [ ] Slide PDF + bản online (quyền xem).
- [ ] Báo cáo PDF (có tên từng thành viên).
- [ ] Bảng phân công cá nhân (ghi rõ mỗi người làm gì).
- [ ] Bảng nguồn dữ liệu + `SOURCE.md` trong repo.
- [x] Ảnh chụp M1 trong [docs/screenshots/](screenshots/).
- [ ] Không có token/API key trong repo hoặc slide.
