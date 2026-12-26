# QA Checklist – Bản đồ Hưng Yên (v4)

- Người kiểm: P5 – Tuấn Anh
- Ngày kiểm: 24/12/2026
- Bản kiểm: `develop` sau khi P4 sửa `App.jsx` (commit: [điền hash])
- Ngày kiểm: 24/12/2026 (bổ sung 25/12/2026 cho T035, 26/12/2026 cho T040)
- Bản kiểm: `develop` sau khi P4 sửa `App.jsx` (commit: 32dbfcc); các dòng ghi "25/12" kiểm trên nhánh `p5/day7-t035-company-poi-charts` (commit: e885914); các dòng ghi "26/12" kiểm trên nhánh `p5/day8-t040-responsive` (commit: [điền hash])
- Dữ liệu: `data/processed` (104 xã/phường, 85.655 đoạn đường, 3.345 PoI, 30 công ty)
- Trình duyệt chính: Chrome

Cách dùng: `[ ]` chưa kiểm | `[x]` đạt | `[~]` đạt một phần hoặc kiểm chưa đủ | `[!]` lỗi (ghi vào Bảng bug).

Mức bug: **P0** làm hỏng chức năng bắt buộc của đề | **P1** sai nhưng vẫn demo được | **P2** thẩm mỹ, lỗi nhỏ.

## 1. Bản đồ

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| MP-01 | Bản đồ WeMap hiển thị | [x] | |
| MP-02 | Mở trang đúng khu vực Hưng Yên | [x] | Chưa rõ P4 dùng `fitBounds` hay `VITE_MAP_CENTER` |
| MP-03 | Nút định vị ("Về toàn tỉnh") đưa bản đồ về toàn tỉnh | [x] | Zoom vào một xã rồi bấm nút để thử |
| MP-04 | Đổi bản đồ nền, các lớp dữ liệu vẫn còn | [~] | Đạt trên dữ liệu mẫu; chưa thử trên dữ liệu thật |

## 2. Lớp dữ liệu và chú giải

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| LY-01 | Bật/tắt từng lớp độc lập | [x] | |
| LY-02 | Bộ đếm "x/5 đang bật" đổi đúng | [x] | |
| LY-03 | Lớp ranh giới tỉnh hiển thị đúng | [!] | BUG-04: tô xám, chú giải vẽ ô rỗng |
| LG-01 | Chú giải đúng từng lớp | [x] | |
| LG-02 | Xã thiếu dân số có màu xám riêng | [ ] | Dữ liệu thật đủ 104/104 xã nên không test được |
| LG-03 | Tắt lớp thì mục chú giải của lớp đó ẩn theo | [x] | |
| LG-04 | Thu gọn / mở chú giải | [x] | |
| LG-05 | Chú giải có đủ mọi màu đang hiện trên bản đồ | [!] | BUG-06: chấm đỏ ở lớp PoI không có trong chú giải |
| MT-01 | Đổi "Mật độ dân số" ↔ "Dân số", chú giải đổi theo | [x] | |
| MT-02 | Dải màu phù hợp dữ liệu thật | [x] | Ngưỡng cố định (1.000–2.000 người/km²; 10.000–50.000 người) nhưng vẫn ra nhiều mức màu; ghi cách chọn ngưỡng vào báo cáo |
| MT-03 | Bật cả 5 lớp ở mức zoom toàn tỉnh vẫn đọc được | [!] | BUG-05: đường và PoI phủ kín, che màu xã |

## 3. Popup

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| PU-01 | Click xã: hiện tên, dân số, mật độ, năm, nguồn | [!] | BUG-03: chưa triển khai |
| PU-02 | Xã thiếu số liệu: hiện "Chưa có số liệu", không hiện null/NaN | [ ] | Chờ BUG-03 |
| PU-03 | Click PoI, công ty, đường: popup đúng lớp | [ ] | Chờ BUG-03 |
| PU-04 | Số có dấu phân cách nghìn, có đơn vị; lớp đã tắt không hiện popup | [ ] | Chờ BUG-03 |

## 4. Bộ lọc và tìm kiếm

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| FL-01 | Lọc PoI theo loại | [x] | Đã thử trên dữ liệu thật (lọc "tourism") |
| FL-02 | Lọc công ty theo ngành | [x] | |
| FL-03 | Tên nhóm trong bộ lọc bằng tiếng Việt | [!] | BUG-07: hiện `tourism` và các nhóm khác bằng tiếng Anh |
| FL-04 | Nút "Đặt lại bộ lọc" | [x] | |
| SR-01 | Gõ tên ra danh sách gợi ý | [~] | Mới thử trên dữ liệu mẫu |
| SR-02 | Tìm tên thật (ví dụ "Trần Lãm"), bấm gợi ý thì bản đồ bay tới vị trí | [x] | |

## 5. Thống kê và biểu đồ

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| ST-01 | Tab "Thống kê" hiện số đối tượng khớp manifest | [x] | 1 / 104 / 85.655 / 3.345 / 30 |
| ST-02 | Có ≥ 2 biểu đồ dùng dữ liệu thật | [!] | BUG-01: SidePanel/biểu đồ chưa được gắn |
| ST-03 | Số liệu biểu đồ khớp file GeoJSON | [ ] | Chờ BUG-01 |
| ST-04 | Xã `population = null` không làm lỗi biểu đồ | [ ] | Chờ BUG-01 |

## 6. Hiệu năng

Đo bằng Chrome DevTools, bật Disable cache, khung 390x621.

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| PF-01 | 5 file GeoJSON tải xong dưới 1 giây | [x] | Truyền 2.589 kB (gốc 29.037 kB); `roads` 1.899 kB / 816 ms; `wards` 588 kB / 424 ms |
| PF-02 | GZip hoạt động | [x] | `content-encoding: gzip` |
| PF-03 | Tải toàn trang | [~] | 61 requests, 14,8 MB, Finish 6,83 s, DOMContentLoaded 489 ms. Phần lớn là ô bản đồ nền WeMap; cần đo lại ở cửa sổ máy tính |
| PF-04 | Kéo và zoom mượt khi bật cả 5 lớp | [x] | Tải trang không lag; chưa ghi nhận kéo/zoom |

## 7. Giao diện và trình duyệt

Kiểm bằng Chrome DevTools > Toggle device toolbar, chế độ Responsive, cửa sổ ẩn danh.

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| RS-01 | Desktop (~1860 px) | [x] | |
| RS-02 | 1366x768 | [ ] | Kiểm lại trên bản mới |
| RS-03 | 390 px | [~] | Sidebar xếp phía trên bản đồ; cần kiểm kỹ bản đồ còn đủ lớn, chú giải không che |
| BR-01 | Chrome | [x] | |
| BR-02 | Edge | [~] | Kiểm lại trên bản mới (làm sau khi P4 merge popup/SidePanel) |

## 8. Tình huống lỗi

Đã đạt trên bản cũ, cần kiểm lại vì `App.jsx` đã đổi.

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| ER-01 | Thiếu token: hiện hướng dẫn, không trắng trang | [ ] | |
| ER-02 | Tắt backend: hiện lỗi rõ và nút "Thử lại" | [ ] | |
| ER-03 | Dữ liệu trống: hiện "Danh mục chưa có lớp dữ liệu" | [ ] | |
| CN-01 | Console không có lỗi đỏ | [x] | Chỉ có `favicon.ico` 404, không ảnh hưởng chức năng |

## 9. Dữ liệu, build, bảo mật

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| DT-01 | `python scripts/check_data.py` báo 0 lỗi | [x] | 83.767 cảnh báo (tên rỗng, file đường nặng) |
| DT-02 | Đủ 5 lớp, 104 xã/phường, tổng dân số khớp 3.567.943 | [x] | Lệch 0,0% |
| DT-03 | Công ty đạt quy mô 100–300 | [!] | Mới 30 điểm, xem mục "Vấn đề dữ liệu" |
| BD-01 | `npm run build` thành công | [x] | 26/12, nhánh p5/day8-t040-responsive |
| BD-02 | Không có token/.env trong `git status` | [x] | |

## Bảng bug

| ID | Mô tả | Bước tái hiện | Ảnh | Ưu tiên | Người sửa | Trạng thái |
|---|---|---|---|---|---|---|
| BUG-01 | SidePanel/biểu đồ chưa được gắn; tab "Thống kê" của P4 mới chỉ hiện số đối tượng | Mở web từ `develop`, bấm tab "Thống kê" | screenshots/bug-01.webp | P0 | P4 | Mở |
| BUG-02 | Trang trắng do giải xung đột `App.jsx` sai (dùng `samples`, `error`, `base` chưa khai báo). Nguyên nhân: P5 giải xung đột sai khi merge `p5/day3-qa` | Pull `develop` lỗi, chạy `npm run dev` | Console: `ReferenceError` (chưa có ảnh) | P0 | P4 | Đã sửa |
| BUG-03 | Popup chưa triển khai, click lớp nào cũng không hiện thông tin | Click vào xã, PoI, công ty | Không có (chưa có tính năng) | P0 | P4 | Mở |
| BUG-04 | Ranh giới tỉnh tô xám nhẹ làm màu xã đậm hơn; chú giải vẽ ô rỗng chỉ có viền | Bật riêng lớp "Ranh giới tỉnh" | screenshots/bug-04-ranh-gioi-tinh.png | P2 | P4 | Mở |
| BUG-05 | Zoom toàn tỉnh, bật cả 5 lớp: 85.655 đoạn đường và chấm PoI to phủ kín, che màu xã. Gợi ý: đặt `minzoom` cho đường, giảm cỡ chấm PoI | Bật cả 5 lớp ở mức zoom mặc định | screenshots/bug-05-5-lop-zoom-toan-tinh.png | P1 | P4 | Mở |
| BUG-06 | Chấm đỏ ở lớp PoI không có trong chú giải (chưa rõ thuộc nhóm nào) | Chỉ bật lớp "Điểm PoI" | screenshots/bug-06-chu-giai-thieu-cham-do.png | P1 | P4 | Mở |
| BUG-07 | Bộ lọc hiển thị tên nhóm tiếng Anh (`tourism`...); `labels` mới dịch `education`, `health` | Chọn danh sách "Loại tiện ích" | screenshots/bug-07-loc-tieng-anh.png | P1 | P4 | Mở |

## Vấn đề dữ liệu (gửi P1/P2, không phải lỗi giao diện)

| ID | Nội dung | Người nhận |
|---|---|---|
| D-01 | Công ty: 30 điểm, 100% `approximate`, 15 điểm trống ngành; qua ảnh bản đồ chưa thấy điểm nào ở phía đông nam (khu Thái Bình cũ) | P2 – Viết Cường |
| D-02 | Ngõ/ngách chiếm 91,7% số đoạn: xác nhận cách tính, nói rõ trong báo cáo | P2 – Viết Cường |
| D-03 | Dân số đủ 104/104 xã/phường (năm 2025): ghi rõ nguồn và ngày hiệu lực vào `SOURCE.md` | P1 – Minh Tuấn |
| D-04 | Đề án 36 phường: chưa thấy nghị quyết thông qua; xác nhận lại trước khi nộp | P1 – Minh Tuấn |

## Lịch sử

- v1 (22/12): kiểm khung giao diện và SidePanel khi `develop` chưa gắn bản đồ.
- v2 (24/12): kiểm trên dữ liệu thật sau khi P4 sửa `App.jsx`; thêm mã test, mục hiệu năng, bug 02–07 và vấn đề dữ liệu.

### v0.1 – SidePanel (T010), kiểm trên bản cũ; kiểm lại khi SidePanel được gắn lại

- [x] Hiện đủ 5 lớp từ /api/layers
- [x] Tổng số bằng tổng featureCount trong manifest
- [x] Bỏ/chọn checkbox thì số "đang bật" đổi đúng
- [x] Đang tải có thông báo
- [x] Tắt backend rồi F5: hiện lỗi và nút "Tải lại"
- [x] Bật lại backend, bấm "Tải lại": hiện đủ lớp
- [x] Console không có lỗi đỏ khi backend đang chạy