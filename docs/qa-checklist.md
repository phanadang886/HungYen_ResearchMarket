# QA Checklist – Bản đồ Hưng Yên
Cách dùng: [ ] chưa kiểm | [x] đạt | [!] lỗi (ghi vào bảng Bug)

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
- [!] Bản đồ nền WeMap hiển thị, console không lỗi đỏ (M1-02)
- [x] Tự zoom vừa ranh giới tỉnh khi mở trang
- [x] Nút "Về toàn tỉnh" hoạt động

## 2. Lớp dữ liệu (5 lớp: province, wards, roads, pois, companies)
- [x] Bật/tắt từng lớp độc lập
- [ ] Legend hiển thị đúng từng lớp
- [x] Choropleth dân số: xã null có màu xám riêng

## 3. Popup
- [ ] Popup đủ thông tin cho từng lớp
- [x] Popup dân số có dấu phân cách nghìn, có đơn vị

## 4. Bộ lọc
- [ ] Lọc PoI theo category
- [ ] Lọc công ty theo sector

## 5. Biểu đồ / SidePanel
- [ ] Có >= 2 biểu đồ dùng dữ liệu thật
- [ ] Số liệu biểu đồ khớp file GeoJSON
- [ ] Xã population = null không làm lỗi

## 6. Responsive
- [x] 1366×768 và 390×844 (bố cục M1)
- [x] Chrome và Edge (M1 trên máy tính)

## 7. Tình huống lỗi
- [x] M1 thiếu token: dùng nền trơn, không cho chọn nền WeMap
- [ ] Backend tắt: hiện thông báo lỗi rõ
- [ ] Dữ liệu trống: hiện trạng thái trống

## 8. Bảo mật & build
- [x] `npm run build` thành công
- [x] Hai tệp `.env` cục bộ được Git bỏ qua, trường khóa trong hai tệp mẫu đã để trống.
- [!] Cần xử lý khóa cũ đã vào lịch sử Git (M1-03).

## Bảng Bug
| ID | Mô tả | Bước tái hiện / hướng xử lý | Ảnh | Ưu tiên | Người nhận | Trạng thái |
|----|-------|---------------|-----|---------------|-----------|-----------|
| M1-01 | Một phần xã Nam Cường (13057) nằm ngoài viền tỉnh. | Bật hai lớp, tìm “Nam Cường”, rê chuột phía đông đường viền. Đối chiếu phiên bản và độ chi tiết của hai bộ địa giới trước khi hiệu chỉnh. | [Vùng lệch](screenshots/m1-nam-cuong.png) | P1 | P1 – Minh Tuấn | Mở |
| M1-02 | Khi chọn nền WeMap, trình duyệt chặn yêu cầu tới `apis.wemap.asia` do thiếu header CORS. | Từ `127.0.0.1:5173` chọn WeMap. Kiểm tra phản hồi dịch vụ và origin được cấp phép; chưa kết luận nguyên nhân phía dịch vụ. Dùng **Nền trơn** để demo. | [Thông báo](screenshots/m1-wemap.png) | P1 | P3 – Phan Anh | Mở |
| M1-03 | Hai tệp `.env.example` trước đó chứa cùng giá trị với token cục bộ. | Đã bỏ giá trị khỏi tệp mẫu. P3 cần thay và thu hồi khóa cũ, kiểm tra giới hạn origin và cập nhật cấu hình qua kênh riêng. | Không chụp khóa | P0 | P3 – Phan Anh | Chờ thay khóa |
| M1-04 | Đổi nền sau khi về toàn tỉnh tự phóng lại xã vừa tìm. | Tìm Nam Cường → ⌖ → WeMap → Nền trơn. Đã xóa lựa chọn tìm kiếm khi bấm ⌖; kiểm tra lại vẫn thấy toàn tỉnh. | — | P1 | P4 – Minh Quân | Đã sửa |
| M1-05 | Chrome báo 404 khi tải favicon. | Mở trang bằng phiên mới. Đã khai báo biểu tượng SVG; kiểm lại console M1 nền trơn không còn lỗi. | — | P2 | P4 – Minh Quân | Đã sửa |

## v0.1 - SidePanel (T010)
- [x] Hiện đủ 5 lớp từ /api/layers
- [x] Tổng số bằng tổng featureCount trong manifest
- [x] Bỏ/chọn checkbox thì số "đang bật" đổi đúng
- [x] Đang tải có thông báo
- [x] Tắt backend rồi F5: hiện lỗi và nút "Tải lại"
- [x] Bật lại backend, bấm "Tải lại": hiện đủ lớp
- [x] Console không có lỗi đỏ khi backend đang chạy
