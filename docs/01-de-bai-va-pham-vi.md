# 01. Đề bài và phạm vi

## 1. Đề bài

Xây dựng hệ thống **Market Research** cho **tỉnh Hưng Yên**. Hệ thống gồm các lớp dữ liệu:

1. Địa giới hành chính của tỉnh
2. Các xã/phường trong tỉnh
3. Hệ thống đường phố, ngõ ngách trong tỉnh
4. Hệ thống PoI trong địa bàn
5. Dân số phân bố theo phường/xã
6. Các công ty trong tỉnh (thu thập tọa độ)

Hiển thị trực quan trên bản đồ bằng **WeMap SDK**.

## 2. Sản phẩm bàn giao

| Sản phẩm | Mô tả | Người chịu trách nhiệm chính |
|---|---|---|
| Web dashboard bản đồ | Chạy trên trình duyệt, hiển thị 6 nhóm dữ liệu, có bật/tắt lớp, popup, bộ lọc, biểu đồ | P4 (Minh Quân) + P5 (Tuấn Anh) |
| Dữ liệu đã xử lý | 5 file GeoJSON + `layers.json` trong `data/processed/`, đúng schema | P1 (Minh Tuấn) + P2 (Viết Cường) |
| Backend + hướng dẫn chạy | FastAPI phục vụ dữ liệu, README chạy được trong 5 phút | P3 (Phan Anh) |
| Slide thuyết trình | 12–15 slide, có ảnh chụp sản phẩm | P5 (Tuấn Anh), cả nhóm góp nội dung |
| Báo cáo | Mô tả dữ liệu, kiến trúc, kết quả, hạn chế | P5 (Tuấn Anh), cả nhóm góp nội dung |
| Demo | Trình diễn 5–7 phút, có video dự phòng | Cả nhóm, P5 (Tuấn Anh) điều phối |
| Bảng phân công | Ghi rõ mỗi người làm gì để giảng viên đánh giá công bằng | Cả nhóm |

## 3. Tỉnh được chọn: Hưng Yên

| Mục | Nội dung |
|---|---|
| Tỉnh/thành phố | **Hưng Yên** |
| Mã tỉnh (nếu có) | 33 (đối chiếu lại danh mục đơn vị hành chính hiện hành khi tạo GeoJSON) |
| Lý do chọn | Hưng Yên được xem là vùng chiến lược trong thời gian gần đây: vị trí kết nối Hà Nội – Hải Phòng, hạ tầng giao thông và thu hút đầu tư công nghiệp – đô thị; sau sáp nhập 2025 với Thái Bình, quy mô và không gian phát triển mở rộng, có thêm đường bờ biển. |
| Người chốt dữ liệu | P1 – Minh Tuấn |
| Mốc hành chính cần dùng | Địa bàn tỉnh Hưng Yên sau sáp nhập (từ 01/7/2025, gồm địa bàn Thái Bình cũ). Không dùng bản đồ/dân số Hưng Yên cũ. |
| Số liệu tham chiếu ban đầu | Diện tích khoảng 2.514,81 km²; dân số khoảng 3.567.943 người; 104 đơn vị hành chính cấp xã (11 phường, 93 xã) theo Nghị quyết 202/2025/QH15 và Nghị quyết 1666/NQ-UBTVQH15 (hiệu lực từ 01/7/2025). **Đã đối chiếu và chốt danh mục 104 đơn vị (11 phường, 93 xã).** |

> **Lưu ý dữ liệu (P1 – Minh Tuấn đã kiểm tra Ngày 1):** từ 01/7/2025, tỉnh Hưng Yên hợp nhất với tỉnh Thái Bình (NQ 202/2025/QH15) và sắp xếp thành 104 ĐVHC cấp xã gồm 11 phường, 93 xã (NQ 1666/NQ-UBTVQH15). Về đề xuất thành lập 36 phường trên cơ sở nguyên trạng 36 xã trong năm 2026 (NQ 52/NQ-HĐND ngày 09/7/2026 và Đề án 455/ĐA-UBND tháng 12/2026), hồ sơ mới ở bước trình Trung ương/UBTVQH xem xét, chưa có Nghị quyết UBTVQH có hiệu lực pháp lý. Do đó nhóm chốt sử dụng danh mục chính thức hiện hành gồm **104 đơn vị (11 phường, 93 xã)** và đã ghi rõ vào `SOURCE.md`.

Tiêu chí kiểm tra dữ liệu Hưng Yên:
- Dữ liệu dân số cấp xã/phường dễ tìm, có số liệu mới (sau sáp nhập 2025 càng tốt).
- OSM có tương đối đủ đường phố, PoI, công ty.
- Tỉnh nhỏ/vừa để file dữ liệu không quá nặng.
- Cả nhóm biết chút ít về địa bàn tỉnh đó.

## 4. Phân loại ưu tiên

### P0 – Bắt buộc (phải xong để đạt yêu cầu)

- Bản đồ WeMap hiển thị được trên web với token hợp lệ.
- Đủ 6 nhóm dữ liệu (5 file GeoJSON):
  - `province.geojson` – ranh giới tỉnh.
  - `wards.geojson` – xã/phường kèm `population`, `density`, `population_year`.
  - `roads.geojson` – đường phố, có `is_alley` và phân loại `highway`.
  - `pois.geojson` – PoI, có `category`.
  - `companies.geojson` – công ty có tọa độ thật, có `geocode_status`.
- Bật/tắt từng lớp dữ liệu; popup hiện thông tin cơ bản khi click.
- Tô màu xã/phường theo dân số hoặc mật độ; có chú giải màu.
- Có bộ lọc cơ bản cho PoI hoặc công ty.
- Có ít nhất 1 biểu đồ thống kê (ví dụ: dân số theo xã/phường, công ty theo ngành).
- Ghi rõ nguồn dữ liệu (file `SOURCE.md` + mục trong báo cáo).
- Slide, báo cáo, demo chạy được; chạy lại được theo README.

### P1 – Nên có (làm sau khi xong P0)

- Ô tìm kiếm địa điểm bằng `WeGeocoder`.
- Chức năng chỉ đường ngắn bằng `WeRouting`.
- Nút đổi bản đồ nền bằng `WeStyleSelector`.
- Bộ lọc nhiều tiêu chí hơn (theo xã, khoảng dân số, ngành).
- Triển khai web công khai (link online).
- Video demo dự phòng.

### P2 – Mở rộng (chỉ làm nếu còn thời gian)

- Phân tích: mật độ PoI theo 1.000 dân, số công ty theo xã.
- So sánh 2–3 tỉnh (không thuộc yêu cầu gốc).
- Xuất báo cáo PDF/chia sẻ.

## 5. Không nằm trong phạm vi

- Không làm cho cả 34 tỉnh thành (chỉ làm 1 tỉnh).
- Không làm app mobile native.
- Không làm đăng nhập/người dùng, thanh toán, dữ liệu real-time.
- Không cố lấy dữ liệu bằng cách phá/đảo tài sản của WeMap; chỉ dùng API tài liệu hóa.
- Không cần thu thập **toàn bộ** doanh nghiệp trong tỉnh nếu quá nhiều; chọn mẫu đại diện 100–300 công ty, ghi rõ tiêu chí chọn mẫu.

## 6. Tiêu chí nghiệm thu cuối kỳ

- [ ] Có thể clone repo và chạy theo README mà không hỏi thêm thành viên.
- [ ] `python scripts/check_data.py` báo 0 lỗi.
- [ ] `npm run build` trong `frontend/` thành công.
- [ ] Bản đồ hiển thị đủ 6 nhóm dữ liệu trên địa bàn tỉnh Hưng Yên.
- [ ] Click từng lớp có popup/ thông tin rõ ràng; tắt bật được từng lớp.
- [ ] Dân số theo xã/phường được tô màu và có chú giải.
- [ ] Có bộ lọc hoạt động; có 1 biểu đồ dùng dữ liệu thật.
- [ ] Có bảng nguồn dữ liệu, năm số liệu, hạn chế (OSM thiếu ngõ nhỏ, tỷ lệ geocode...).
- [ ] Slide + báo cáo + demo hoàn chỉnh, bảng phân công rõ ràng.
- [ ] Không có token/API key trong repo.

## 7. Thành viên nhóm

| Mã | Họ tên | Vai trò | Liên hệ |
|---|---|---|---|
| P1 | **Minh Tuấn** | Data nền | |
| P2 | **Viết Cường** | Data lớp động | |
| P3 | **Phan Anh** | Backend + tích hợp + giữ token | |
| P4 | **Minh Quân** | Design + FE bản đồ | |
| P5 | **Tuấn Anh** | FE dashboard + QA + slide/báo cáo | |
