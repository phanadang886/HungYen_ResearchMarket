# QA Checklist – Bản đồ Hưng Yên (v0)
Cách dùng: [ ] chưa kiểm | [x] đạt | [!] lỗi (ghi vào bảng Bug)

## 1. Bản đồ
- [ ] Bản đồ WeMap hiển thị, console không lỗi đỏ
- [ ] Tự zoom vừa ranh giới tỉnh khi mở trang
- [ ] Nút "Về toàn tỉnh" hoạt động

## 2. Lớp dữ liệu (5 lớp: province, wards, roads, pois, companies)
- [ ] Bật/tắt từng lớp độc lập
- [ ] Legend hiển thị đúng từng lớp
- [ ] Choropleth dân số: xã null có màu xám riêng

## 3. Popup
- [ ] Popup đủ thông tin cho từng lớp
- [ ] Số có dấu phân cách nghìn, có đơn vị

## 4. Bộ lọc
- [ ] Lọc PoI theo category
- [ ] Lọc công ty theo sector

## 5. Biểu đồ / SidePanel
- [ ] Có >= 2 biểu đồ dùng dữ liệu thật
- [ ] Số liệu biểu đồ khớp file GeoJSON
- [ ] Xã population = null không làm lỗi

## 6. Responsive
- [ ] 1366x768   - [ ] 390x844   - [ ] Chrome   - [ ] Edge

## 7. Tình huống lỗi
- [ ] Thiếu token: hiện hướng dẫn thay vì màn hình trắng
- [ ] Backend tắt: hiện thông báo lỗi rõ
- [ ] Dữ liệu trống: hiện trạng thái trống

## 8. Bảo mật & build
- [ ] `npm run build` thành công
- [ ] Không có token/.env trong git status

## Bảng Bug
| ID | Mô tả | Bước tái hiện | Ảnh | Ưu tiên P0/P1 | Người nhận | Trạng thái |
|----|-------|---------------|-----|---------------|-----------|-----------|