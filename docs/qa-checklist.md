# QA Checklist – Bản đồ Hưng Yên (v1)
Cách dùng: [ ] chưa kiểm | [x] đạt | [!] lỗi (ghi vào bảng Bug)

## 1. Bản đồ
- [x] Bản đồ WeMap hiển thị, console không lỗi đỏ
- [ ] Tự zoom vừa ranh giới tỉnh khi mở trang *(mở đúng khu vực Hưng Yên, chưa thấy ranh giới: chờ P4)*
- [ ] Nút "Về toàn tỉnh" hoạt động - *Chưa triển khai*

## 2. Lớp dữ liệu (5 lớp: province, wards, roads, pois, companies)
- [ ] Bật/tắt từng lớp độc lập - *Chờ tích hợp*
- [ ] Legend hiển thị đúng từng lớp - *Chưa triển khai*
- [ ] Choropleth dân số: xã null có màu xám riêng - *Chưa triển khai*

## 3. Popup *(Chưa triển khai)*
- [ ] Popup đủ thông tin cho từng lớp
- [ ] Số có dấu phân cách nghìn, có đơn vị

## 4. Bộ lọc *(Chưa triển khai)*
- [ ] Lọc PoI theo category
- [ ] Lọc công ty theo sector

## 5. Biểu đồ / SidePanel *(Chưa triển khai)*
- [ ] Có >= 2 biểu đồ dùng dữ liệu thật
- [ ] Số liệu biểu đồ khớp file GeoJSON
- [ ] Xã population = null không làm lỗi

## 6. Responsive
- [x] 1366x768   - [x] 390x844   - [x] Chrome   - [x] Edge *(SidePanel gắn tạm để test)*

## 7. Tình huống lỗi
- [x] Thiếu token: hiện hướng dẫn thay vì màn hình trắng
- [x] Backend tắt: hiện thông báo lỗi rõ
- [x] Dữ liệu trống: hiện trạng thái trống (Có kèm theo hướng dẫn thêm dữ liệu)

## 8. Bảo mật & build
- [x] `npm run build` thành công
- [x] Không có token/.env trong git status

## Bảng Bug
| ID | Mô tả | Bước tái hiện | Ảnh | Ưu tiên P0/P1 | Người nhận | Trạng thái |
|----|-------|---------------|-----|---------------|-----------|-----------|
| BUG-01 | SidePanel chưa được gắn trong App.jsx (Ảnh được chụp trước khi tự thêm SidePanel trong App.jsx) | Mở web từ develop | screenshots/bug-01.webp | P0 | P4 | Mở |

## v0.1 - SidePanel (T010)
- [x] Hiện đủ 5 lớp từ /api/layers
- [x] Tổng số bằng tổng featureCount trong manifest
- [x] Bỏ/chọn checkbox thì số "đang bật" đổi đúng
- [x] Đang tải có thông báo
- [x] Tắt backend rồi F5: hiện lỗi và nút "Tải lại"
- [x] Bật lại backend, bấm "Tải lại": hiện đủ lớp
- [x] Console không có lỗi đỏ khi backend đang chạy