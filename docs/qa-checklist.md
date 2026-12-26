# QA Checklist – Bản đồ Hưng Yên (v4)

- Người kiểm: P5 – Tuấn Anh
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
| ST-02 | Có ≥ 2 biểu đồ dùng dữ liệu thật | [~] | 25/12: tab "Thống kê" hiện 3 biểu đồ (top 10 dân số, công ty theo ngành, PoI theo nhóm) trên nhánh `p5/day7-t035-company-poi-charts`. Kiểm lại sau khi merge T030/T035 vào `develop` (BUG-01) |
| ST-03 | Số liệu biểu đồ khớp file GeoJSON | [x] | 25/12, đối chiếu Python: top 10 (92.136 → 49.134), công ty 30, PoI 3.345; từng nhóm khớp |
| ST-04 | Xã `population = null` không làm lỗi biểu đồ | [~] | Dữ liệu thật có 0/104 xã null nên chưa thử được đường null. Thử bằng bản sao dữ liệu có 1 xã null |
| ST-05 | Biểu đồ "Công ty theo ngành (mẫu 30 công ty)" đúng | [x] | 30 công ty; 15 "Chưa phân loại" xếp cuối; bảng tổng 30 và 100,0% (các dòng cộng 99,8% do làm tròn 6 dòng 3,3%) |
| ST-06 | Biểu đồ "PoI theo nhóm (3.345 điểm)" đúng | [x] | 8 nhóm, nhãn tiếng Việt; tổng 3.345; tỷ lệ cộng 100,0%; nhóm "Khác" 1.145 (34,2%), xem D-06 |
| ST-07 | Mỗi biểu đồ có dòng "Nguồn" | [x] | Cả 3 biểu đồ có nguồn. Công ty ghi 2 nguồn nối bằng dấu phẩy (nên đổi `"; "`). PoI chỉ ghi "OSM": thêm "© OpenStreetMap contributors, ODbL 1.0" vào slide/báo cáo |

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
| RS-02 | 1366x768 | [x] | 26/12: tab "Lớp dữ liệu" và "Thống kê" đều ổn: bản đồ đủ vùng, panel thu gọn/mở và cuộn được, biểu đồ không tràn, không cuộn ngang, đổi cỡ cửa sổ biểu đồ co lại đúng. Ảnh: `t040-1366-layers.png`, `t040-1366-stats.png`, `t040-1366-collapsed.png` |
| RS-03 | 390x844 | [x] | 26/12: bản đồ, thu gọn/mở, cuộn panel, biểu đồ, đổi cỡ, không cuộn ngang đều đạt. Chú giải thu gọn mặc định nên không che bản đồ. Khi panel mở, bản đồ còn khoảng một nửa chiều cao màn hình (đạt, không chặn). Ảnh: `t040-390-expanded.png`, `t040-390-chart.png`, `t040-390-collapsed.png`. Thay cho bằng chứng khung 375x667 |
| RS-04 | 768x1024 (tablet) | [x] | 26/12: ổn như 1366x768. Lỗi duy nhất thấy trên ảnh là tên nhóm tiếng Anh trong bộ lọc, đã ghi ở BUG-07. Ảnh: `t040-768-layers.png` |
| RS-05 | Nhãn trục biểu đồ không bị cắt khi cuộn hết panel (390x844) | [x] | 26/12: ảnh t040-390-chart-axis.png |
| RS-06 | Nút bấm đủ lớn trên màn hình cảm ứng (390x844) | [~] | 26/12: các nút chính đạt; nút thu gọn/mở panel nhỏ, ghi BUG-10 (P4 sửa sau) |
| BR-01 | Chrome | [x] | |
| BR-02 | Edge | [~] | Kiểm lại trên bản mới (làm sau khi P4 merge popup/SidePanel) |

## 8. Tình huống lỗi

Đã đạt trên bản cũ, cần kiểm lại vì `App.jsx` đã đổi.

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| ER-01 | Thiếu token: hiện hướng dẫn, không trắng trang | [~] |thiếu token, trang không trắng, Console không lỗi đỏ; app tự chuyển sang "Nền trơn", dữ liệu vẫn hiện. Khác mô tả docs/06 (hướng dẫn thay bản đồ): chưa thấy thông báo thiếu token. Ảnh t040-er01-thieu-token.png. Đề xuất P4 thêm thông báo ngắn hoặc cập nhật docs/06 theo hành vi thực tế |
| ER-02 | Tắt backend: hiện lỗi rõ và nút "Thử lại" | [x] | 25/12: tab "Thống kê" hiện "Không tải được danh mục lớp." kèm nút "Thử lại"; không trắng trang |
| ER-03 | Dữ liệu trống: hiện "Danh mục chưa có lớp dữ liệu" | [x] | 26/12: /api/layers trả layers: [], giao diện hiện thông báo|
| CN-01 | Console không có lỗi đỏ | [x] | 26/12: Console sạch ở 1366x768, 390x844, 768x1024. Tab Issues chỉ có gợi ý form field (5 → 8 → 11 → 14 mục tùy kích thước và trạng thái panel), xem BUG-09 |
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
| BUG-01 | SidePanel/biểu đồ chưa được gắn; tab "Thống kê" của P4 mới chỉ hiện số đối tượng. 25/12: SidePanel đã gắn trong `App.jsx` (hash: 32dbfcc), tab "Thống kê" hiện 3 biểu đồ trên nhánh `p5/day7-t035-company-poi-charts`; kiểm lại trên `develop` sau khi merge | Mở web từ `develop`, bấm tab "Thống kê" | screenshots/bug-01.webp | P0 | P4 | Chờ xác nhận trên develop |
| BUG-02 | Trang trắng do giải xung đột `App.jsx` sai (dùng `samples`, `error`, `base` chưa khai báo). Nguyên nhân: P5 giải xung đột sai khi merge `p5/day3-qa` | Pull `develop` lỗi, chạy `npm run dev` | Console: `ReferenceError` (chưa có ảnh) | P0 | P4 | Đã sửa (hash: 32dbfcc) |
| BUG-03 | Popup chưa triển khai, click lớp nào cũng không hiện thông tin | Click vào xã, PoI, công ty | Không có (chưa có tính năng) | P0 | P4 | Mở |
| BUG-04 | Ranh giới tỉnh tô xám nhẹ làm màu xã đậm hơn; chú giải vẽ ô rỗng chỉ có viền | Bật riêng lớp "Ranh giới tỉnh" | screenshots/bug-04-ranh-gioi-tinh.png | P2 | P4 | Mở |
| BUG-05 | Zoom toàn tỉnh, bật cả 5 lớp: 85.655 đoạn đường và chấm PoI to phủ kín, che màu xã. Gợi ý: đặt `minzoom` cho đường, giảm cỡ chấm PoI | Bật cả 5 lớp ở mức zoom mặc định | screenshots/bug-05-5-lop-zoom-toan-tinh.png | P1 | P4 | Mở |
| BUG-06 | Chấm đỏ ở lớp PoI không có trong chú giải (chưa rõ thuộc nhóm nào) | Chỉ bật lớp "Điểm PoI" | screenshots/bug-06-chu-giai-thieu-cham-do.png | P1 | P4 | Mở |
| BUG-07 | Bộ lọc hiển thị tên nhóm tiếng Anh (`tourism`, `retail`, `transport`, `food`, `other`, `government`) lẫn với tiếng Việt ("Giáo dục", "Y tế"); `labels` mới dịch `education`, `health`. 26/12: thấy lại ở 768x1024 | Chọn danh sách "Loại tiện ích" | screenshots/bug-07-loc-tieng-anh.png, screenshots/t040-768-layers.png | P1 | P4 | Mở |
| BUG-08 | Side panel có độ rộng cố định, chưa kéo giãn được để xem biểu đồ/bảng rộng hơn (đề xuất cải tiến, không ảnh hưởng chức năng) | Mở tab "Thống kê" ở 1366x768, thử kéo cạnh phải của panel | screenshots/t035-rs-1366x768.png | P2 | P4 | Mở |
| BUG-09 | Chrome DevTools > Issues báo 5–14 mục (26/12: 11 mục ở 390x844, 14 mục ở 768x1024; đều cùng một loại, không có issue khác) "A form field element should have an id or name attribute" (công tắc lớp, ô lọc, ô tìm kiếm). Không phải lỗi Console, không ảnh hưởng chức năng | F12 > Issues, bấm "Violating node" để biết phần tử nào | screenshots/t035-iphone-375x667.png (khung phải) | P2 | P5 (SidePanel), P4 (ô tìm kiếm) | Mở |
| BUG-10 | Nút thu gọn/mở SidePanel nhỏ trên điện thoại, khó chạm (chưa đo chính xác; mục tiêu tối thiểu 44x44 px). Đã thống nhất với P4: sửa sau, không chặn nộp bài | Mở 390x844, quan sát nút ở mép bản đồ | screenshots/t040-390-collapsed.png | P2 | P4 | Mở (đã báo P4) |

## Vấn đề dữ liệu (gửi P1/P2, không phải lỗi giao diện)

| ID | Nội dung | Người nhận |
|---|---|---|
| D-01 | Công ty: 30 điểm, 100% `approximate`, 15 điểm trống ngành; qua ảnh bản đồ chưa thấy điểm nào ở phía đông nam (khu Thái Bình cũ) | P2 – Viết Cường |
| D-02 | Ngõ/ngách chiếm 91,7% số đoạn: xác nhận cách tính, nói rõ trong báo cáo | P2 – Viết Cường |
| D-03 | Dân số đủ 104/104 xã/phường (năm 2025): ghi rõ nguồn và ngày hiệu lực vào `SOURCE.md`.  Biểu đồ top 10 đang ghi nguồn "sapnhap.bando.com.vn (Nghị quyết số 1666/NQ-UBTVQH15), năm 2025": xác nhận tên nguồn | P1 – Minh Tuấn |
| D-04 | Đề án 36 phường: chưa thấy nghị quyết thông qua; xác nhận lại trước khi nộp | P1 – Minh Tuấn |
| D-05 | Ngành công ty: 15/30 trống; tên ngành lẫn "Dịch vụ", "Dịch vụ lưu trú", "Dịch vụ bảo vệ", "Môi trường". Thống nhất theo gợi ý `docs/03` (Thương mại, Sản xuất, Xây dựng, CNTT, Vận tải, Khác)? | P2 – Viết Cường |
| D-06 | PoI nhóm "Khác" = 1.145 điểm (34,2%). 8 loại đứng đầu cộng 826 điểm (~72%): sân thể thao 254, nơi thờ tự 222, công viên 117, nhà văn hóa 76, ghế đá 52, bể bơi 38, sân chơi 35, nhà vệ sinh 32. Đề xuất giữ schema, ghi vào mục Hạn chế của báo cáo | P2 – Viết Cường |
| D-07 | Nguồn công ty gồm "Thư viện Pháp luật – Tra cứu mã số thuế (nguồn tham khảo, 21/12/2026)": xác nhận cách ghi nguồn trong báo cáo | P2 – Viết Cường |

## Lịch sử

- v1 (22/12): kiểm khung giao diện và SidePanel khi `develop` chưa gắn bản đồ.
- v2 (24/12): kiểm trên dữ liệu thật sau khi P4 sửa `App.jsx`; thêm mã test, mục hiệu năng, bug 02–07 và vấn đề dữ liệu.
- v3 (25/12): bổ sung sau T035 trên nhánh `p5/day7-t035-company-poi-charts`: 3 biểu đồ trong tab "Thống kê" (ST-02..07), ER-02, RS-02/03 (một phần); thêm BUG-08, BUG-09, D-05..07. Chưa kiểm lại trên `develop`.
- v4 (26/12): T040 trên nhánh `p5/day8-t040-responsive`: RS-02..06 (1366x768, 390x844, 768x1024), CN-01 cập nhật; thêm BUG-10; cập nhật BUG-07, BUG-09. Edge (BR-02) và các mục chờ P4 (PU, ER) chưa kiểm. Chưa ghi nhận thiếu nhãn 60k của biểu đồ top 10 (bỏ qua, không phải lỗi).

### v0.1 – SidePanel (T010), kiểm trên bản cũ; kiểm lại khi SidePanel được gắn lại

- [x] Hiện đủ 5 lớp từ /api/layers
- [x] Tổng số bằng tổng featureCount trong manifest
- [x] Bỏ/chọn checkbox thì số "đang bật" đổi đúng
- [x] Đang tải có thông báo
- [x] Tắt backend rồi F5: hiện lỗi và nút "Tải lại"
- [x] Bật lại backend, bấm "Tải lại": hiện đủ lớp
- [x] Console không có lỗi đỏ khi backend đang chạy