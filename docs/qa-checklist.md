

## M1 · T024 — 26/12/2026

Nhánh `feat/p4-map-ui` · [Cách chạy](../README.md#bắt-đầu-nhanh) · [Mở demo](http://127.0.0.1:5173/?preview=m1) · [Kịch bản 60 giây](07-thuyet-trinh-va-bao-cao.md#demo-m1)

**Kết quả:** demo được trên **Nền trơn**. Dữ liệu thật: 1 tỉnh, 104 xã/phường, tổng 3.567.943 người năm 2025 theo GeoJSON. Chưa xác nhận khớp địa giới ở ven biển. Không dùng nền WeMap làm điều kiện để chạy M1.

| Ca kiểm tra | Thao tác và kết quả quan sát | Kết quả |
|---|---|---|
| API và khung nhìn | Health trả `ok`. Hai tệp `/data/province.geojson`, `/data/wards.geojson` trả 200, khớp dữ liệu trong `data/processed`. Mở trang thấy trọn tỉnh; tìm Nam Cường rồi bấm ⌖ trở về toàn tỉnh. | [x] |
| Mật độ | [5 màu xanh](screenshots/m1-density.png), ngưỡng 1.000 / 1.300 / 1.600 / 2.000 người/km². Đối chiếu dữ liệu theo thứ tự nhạt → đậm: 10 / 41 / 28 / 14 / 11 xã, phường. | [x] |
| Dân số | [Đổi sang Dân số](screenshots/m1-population.png): ngưỡng 10.000 / 20.000 / 30.000 / 50.000 người. Số đơn vị theo từng khoảng: 0 / 11 / 35 / 49 / 9. Không có xã dưới 10.000 người trong bộ này. | [x] |
| Popup | Rê chuột lên [xã Diên Hà](screenshots/m1-popup.png) (12619): 40.167 người, 1.471,3 người/km², năm 2025, không hiện nguồn. Ra khỏi vùng hoặc tắt lớp xã thì popup biến mất. | [x] |
| Công tắc | Thử lần lượt cả hai → [chỉ tỉnh](screenshots/m1-province.png) → tắt hết → chỉ xã → cả hai. Bộ đếm 2/2 → 1/2 → 0/2 → 1/2 → 2/2; không tải lại GeoJSON. Trang chính kiểm riêng từng công tắc trong 5 lớp. | [x] |
| Dữ liệu thiếu | 104 đơn vị thật đều đủ hai chỉ số. Dùng phản hồi giả lập trong trình duyệt: `population=null` cho màu xám và “Chưa có dữ liệu”, `density=0` vẫn xanh nhạt và ghi 0 người/km². Không sửa dữ liệu gốc. | [x] |
| Trình duyệt | Chrome và Edge, 1366×768: nền trơn, popup và chú giải hoạt động. Edge 390×844: kiểm bố cục, không tràn ngang; chưa thử thao tác chạm trên máy thật. | [x] |
| Build | Node 24.14.1, npm 11.11.0. `npm run build` thành công; thử thêm `npm ci` và build sạch không có `.env`, mở được M1 và popup. Vite cảnh báo JS > 500 kB sau minify, không chặn build. | [x] |

Các mục bên dưới là checklist toàn dự án. Kết quả M1 không thay thế kiểm thử các lớp khác.

## 1. Bản đồ


| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| PU-01 | Click xã: hiện tên, dân số, mật độ, năm, nguồn | [x] | Đã sửa (PR #33, `26343aa`): popup click tương tác qua `buildFeaturePopupData()` |
| PU-02 | Xã thiếu số liệu: hiện "Chưa có số liệu", không hiện null/NaN | [x] | Đã sửa (PR #33) và kiểm chứng đơn vị null-safe trong `frontend.test.mjs` |
| PU-03 | Click PoI, công ty, đường: popup đúng lớp | [x] | Đã sửa (PR #33): ưu tiên `companies > pois > roads > wards`, render DOM an toàn (`textContent`) |
| PU-04 | Số có dấu phân cách nghìn, có đơn vị; lớp đã tắt không hiện popup | [x] | Đã sửa (PR #33): tự đóng popup khi tắt lớp |

## 4. Bộ lọc và tìm kiếm

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| FL-01 | Lọc PoI theo loại | [x] | Đã thử trên dữ liệu thật (lọc "tourism") |
| FL-02 | Lọc công ty theo ngành | [x] | |
| FL-03 | Tên nhóm trong bộ lọc bằng tiếng Việt | [x] | Đã sửa (PR #33, `26343aa`): dịch đủ 8 nhóm PoI sang tiếng Việt, sắp xếp theo locale `vi` |
| FL-04 | Nút "Đặt lại bộ lọc" | [x] | |
| SR-01 | Gõ tên ra danh sách gợi ý | [~] | Mới thử trên dữ liệu mẫu |
| SR-02 | Tìm tên thật (ví dụ "Trần Lãm"), bấm gợi ý thì bản đồ bay tới vị trí | [x] | |

## 5. Thống kê và biểu đồ

| Mã | Hạng mục | KQ | Ghi chú |
|---|---|---|---|
| ST-01 | Tab "Thống kê" hiện số đối tượng khớp manifest | [x] | 28/12 (Final v5): 1 / 104 / 85.655 / 3.345 / 240 |
| ST-02 | Có ≥ 2 biểu đồ dùng dữ liệu thật | [x] | 28/12 (Final v5): tab "Thống kê" hiển thị đủ 3 biểu đồ: top 10 dân số, công ty theo ngành, PoI theo nhóm |
| ST-03 | Số liệu biểu đồ khớp file GeoJSON | [x] | 28/12 (Final v5): đối chiếu Python & `frontend.test.mjs` — top 10 (92.136 → 49.134), công ty 240, PoI 3.345 |
| ST-04 | Xã `population = null` không làm lỗi biểu đồ | [x] | 28/12 (Final v5): `frontend/src/map/stats.js` lọc/bảo vệ null và có unit test `frontend.test.mjs` |
| ST-05 | Biểu đồ "Công ty theo ngành" đúng | [x] | 28/12 (Final v5): 240 doanh nghiệp (Sản xuất 136, Thương mại 39, Xây dựng 18, BĐS 17, Dịch vụ 13, Vận tải 5, Logistics 4, Năng lượng 4, Môi trường 2, Chưa xác định 2); tiêu đề động |
| ST-06 | Biểu đồ "PoI theo nhóm (3.345 điểm)" đúng | [x] | 8 nhóm, nhãn tiếng Việt; tổng 3.345; tỷ lệ cộng 100,0%; nhóm "Khác" 1.145 (34,2%) |
| ST-07 | Mỗi biểu đồ có dòng "Nguồn" | [x] | 28/12 (Final v5): nối nguồn bằng `"; "`, ghi nhận `© OpenStreetMap contributors, ODbL 1.0` trong UI và báo cáo |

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
| RS-06 | Nút bấm đủ lớn trên màn hình cảm ứng (390x844) | [x] | Đã sửa (PR #33, `26343aa`): nút thu gọn/mở SidePanel tối thiểu `44×44 px` trên mobile |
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
| DT-03 | Công ty đạt quy mô 100–300 | [x] | 28/12 (PR #32, `0232cfd`): 240 doanh nghiệp thật, 240/240 mã số thuế duy nhất & nằm trong ranh xã/phường |
| BD-01 | `npm run build` thành công | [x] | 28/12 (PR #33, `26343aa`): `npm run build` exit `0` (`621 modules`) |
| BD-02 | Không có token/.env trong `git status` | [x] | 28/12: `python scripts/check_security.py` exit `0` (`0 lỗi`) |

## Bảng bug

| ID | Mô tả | Bước tái hiện | Ảnh | Ưu tiên | Người sửa | Trạng thái |
|---|---|---|---|---|---|---|
| BUG-01 | SidePanel/biểu đồ chưa được gắn; tab "Thống kê" của P4 mới chỉ hiện số đối tượng. 25/12: SidePanel đã gắn trong `App.jsx` (hash: 32dbfcc), tab "Thống kê" hiện 3 biểu đồ trên nhánh `p5/day7-t035-company-poi-charts`; kiểm lại trên `develop` sau khi merge | Mở web từ `develop`, bấm tab "Thống kê" | screenshots/bug-01.webp | P0 | P4 | Đã xác nhận trên develop (27/12): SidePanel hoạt động, tab Thống kê hiển thị đủ 3 biểu đồ. Console không còn lỗi đỏ sau khi khởi động Backend. |
| BUG-02 | Trang trắng do giải xung đột `App.jsx` sai (dùng `samples`, `error`, `base` chưa khai báo). Nguyên nhân: P5 giải xung đột sai khi merge `p5/day3-qa` | Pull `develop` lỗi, chạy `npm run dev` | Console: `ReferenceError` (chưa có ảnh) | P0 | P4 | Đã sửa (hash: 32dbfcc) |
| BUG-03 | Popup chưa triển khai, click lớp nào cũng không hiện thông tin | Click vào xã, PoI, công ty | Không có (chưa có tính năng) | P0 | P4 | Đã sửa (PR #33, hash: 26343aa) |
| BUG-04 | Ranh giới tỉnh tô xám nhẹ làm màu xã đậm hơn; chú giải vẽ ô rỗng chỉ có viền | Bật riêng lớp "Ranh giới tỉnh" | screenshots/bug-04-ranh-gioi-tinh.png | P2 | P4 | Đã sửa (PR #33, hash: 26343aa) |
| BUG-05 | Zoom toàn tỉnh, bật cả 5 lớp: 85.655 đoạn đường và chấm PoI to phủ kín, che màu xã. Gợi ý: đặt `minzoom` cho đường, giảm cỡ chấm PoI | Bật cả 5 lớp ở mức zoom mặc định | screenshots/bug-05-5-lop-zoom-toan-tinh.png | P1 | P4 | Đã sửa (PR #33, hash: 26343aa) |
| BUG-06 | Chấm đỏ ở lớp PoI không có trong chú giải (chưa rõ thuộc nhóm nào) | Chỉ bật lớp "Điểm PoI" | screenshots/bug-06-chu-giai-thieu-cham-do.png | P1 | P4 | Đã sửa (PR #33, hash: 26343aa) |
| BUG-07 | Bộ lọc hiển thị tên nhóm tiếng Anh (`tourism`, `retail`, `transport`, `food`, `other`, `government`) lẫn với tiếng Việt ("Giáo dục", "Y tế"); `labels` mới dịch `education`, `health`. 26/12: thấy lại ở 768x1024 | Chọn danh sách "Loại tiện ích" | screenshots/bug-07-loc-tieng-anh.png, screenshots/t040-768-layers.png | P1 | P4 | Đã sửa (PR #33, hash: 26343aa) |
| BUG-08 | Side panel có độ rộng cố định, chưa kéo giãn được để xem biểu đồ/bảng rộng hơn (đề xuất cải tiến, không ảnh hưởng chức năng) | Mở tab "Thống kê" ở 1366x768, thử kéo cạnh phải của panel | screenshots/t035-rs-1366x768.png | P2 | P4 | Đã sửa (PR #33, hash: 26343aa) |
| BUG-09 | Chrome DevTools > Issues báo 5–14 mục (26/12: 11 mục ở 390x844, 14 mục ở 768x1024; đều cùng một loại, không có issue khác) "A form field element should have an id or name attribute" (công tắc lớp, ô lọc, ô tìm kiếm). Không phải lỗi Console, không ảnh hưởng chức năng | F12 > Issues, bấm "Violating node" để biết phần tử nào | screenshots/t035-iphone-375x667.png (khung phải) | P2 | P5 (SidePanel), P4 (ô tìm kiếm) | Đã sửa (PR #33, hash: 26343aa) |
| BUG-10 | Nút thu gọn/mở SidePanel nhỏ trên điện thoại, khó chạm (chưa đo chính xác; mục tiêu tối thiểu 44x44 px). Đã thống nhất với P4: sửa sau, không chặn nộp bài | Mở 390x844, quan sát nút ở mép bản đồ | screenshots/t040-390-collapsed.png | P2 | P4 | Đã sửa (PR #33, hash: 26343aa) |

## Vấn đề dữ liệu (gửi P1/P2, không phải lỗi giao diện)



- [x] Hiện đủ 5 lớp từ /api/layers
- [x] Tổng số bằng tổng featureCount trong manifest
- [x] Bỏ/chọn checkbox thì số "đang bật" đổi đúng
- [x] Đang tải có thông báo
- [x] Tắt backend rồi F5: hiện lỗi và nút "Tải lại"
- [x] Bật lại backend, bấm "Tải lại": hiện đủ lớp
- [x] Console không có lỗi đỏ khi backend đang chạy

## M2 – T050: Kiểm chứng bổ sung (27/12/2026)

**Người thực hiện:** P5 – Tuấn Anh
**Branch:** task/T050-m2-report-qa

### 1. Kiểm tra dữ liệu và API

| Hạng mục | Kết quả |
|---|---|
| Backend `/api/health` | OK |
| API `/api/layers` | Đủ 5 lớp |
| Province | 1 |
| Wards | 104 |
| Roads | 85.655 |
| PoI | 3.345 |
| Companies | 120 |
| Check data | 0 lỗi, 83.767 cảnh báo |

### 2. Kiểm tra biểu đồ

| Biểu đồ | Kết quả | Minh chứng |
|---|---|---|
| Top 10 dân số | Đã chụp | `t050-top10-population.png` |
| Công ty theo ngành | Đã chụp | `t050-companies-by-industry-120.png` |
| PoI theo nhóm | Đã chụp | `t050-poi-by-category.png` |

Cơ cấu 120 doanh nghiệp:
- Sản xuất: 38 (31,7%).
- Thương mại: 6 (5,0%).
- Các nhóm ngành khác: 7 doanh nghiệp.
- Chưa phân loại: 69 (57,5%).

### 3. Hạn chế dữ liệu

- Roads: 82.285 đối tượng thiếu tên; dung lượng 19,9 MB.
- PoI: 1.481 đối tượng thiếu tên.
- Doanh nghiệp: 69/120 chưa phân loại ngành.

Các cảnh báo không làm dữ liệu vi phạm schema.

### 4. Các lỗi P0/P1 còn mở

| Bug | Ưu tiên | Người sửa | Hạn xử lý | Trạng thái |
|---|---|---|---|---|
| BUG-03 | P0 | P4 – Minh Quân | Chờ thống nhất | Mở |
| BUG-05 | P1 | P4 – Minh Quân | Chờ thống nhất | Mở |
| BUG-06 | P1 | P4 – Minh Quân | Chờ thống nhất | Mở |
| BUG-07 | P1 | P4 – Minh Quân | Chờ thống nhất | Mở |

### 5. Lưu ý về snapshot dữ liệu

T048 kiểm chứng trên develop tại commit e4871eb
với 30 doanh nghiệp.

T050 kiểm chứng trên branch task/T050-m2-report-qa
với 120 doanh nghiệp, kế thừa dữ liệu từ data/p2-dong.

Hai kết quả thuộc hai snapshot khác nhau, không thay thế
số liệu kiểm chứng lịch sử của T048.

## Final QA v5 (28/12/2026)

**Trạng thái tổng thể:** Đạt kiểm duyệt kỹ thuật cuối (`0` lỗi mở).

- **Dữ liệu chốt (PR #32, `0232cfd`):** Snapshot 120 doanh nghiệp ở T050 được thay thế bởi bản chốt chính thức **240 doanh nghiệp** (`province: 1`, `wards: 104`, `roads: 85.655`, `pois: 3.345`, `companies: 240`). `240/240` mã số thuế duy nhất, `240/240` nằm trong ranh xã/phường (`82/104` đơn vị hành chính).
- **Bug đã đóng:** Toàn bộ `BUG-03`–`BUG-10` đã sửa trong PR #33 (`26343aa`) — `0` bug P0/P1/P2 còn mở. Chú giải hiển thị đủ 8 nhóm PoI + 2 loại đường + nguồn `© OpenStreetMap contributors, ODbL 1.0`, đường ngõ tự ẩn dưới zoom `11.5`, nền tỉnh độ mờ nhẹ `0.04`.
- **Kiểm thử tự động:**
  - Backend: `7/7 OK` (`python -m unittest discover -s backend/tests -v`).
  - Frontend: `5/5 OK` (`node --test frontend/tests/frontend.test.mjs`).
  - Build: `npm run build` exit `0` (`621 modules`).
  - Bảo mật: `python scripts/check_security.py` exit `0` (`0 lỗi`).
- **Tài liệu bàn giao:** Báo cáo `deliverables/report.md` / `deliverables/report.pdf`, kịch bản demo `deliverables/demo-script.md`, bảng phân công `deliverables/phan-cong.md`, kiểm tra đóng băng dữ liệu `docs/data-final-freeze-check.md`, kiểm toán cuối `docs/p3-final-repo-audit.md`.
- **Lưu ý còn lại (ngoài mã nguồn / thao tác thủ công):** làm slide (`deliverables/slide.pdf`, loại trừ theo yêu cầu), diễn tập dry run & quay video demo (`deliverables/demo-video.mp4`), thu hồi/đổi khóa WeMap từng lộ ở commit `0806eeb`.
