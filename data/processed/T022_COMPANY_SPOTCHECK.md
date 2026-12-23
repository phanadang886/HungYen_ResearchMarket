# T022 - Kiểm tra 10 điểm doanh nghiệp

Ngày kiểm tra: 22/12/2026

## Kết quả
- Tổng số điểm kiểm tra: 10
- Số điểm khớp xã/phường: 10
- Số điểm không khớp: 0
- Phương pháp: QGIS Identify Features
- Đối chiếu: ward_name và ward_code với wards.geojson

## Kết luận
10/10 điểm doanh nghiệp được kiểm tra đều nằm
trong polygon xã/phường tương ứng với thông tin
hành chính trong companies.geojson.

Lưu ý: Kết quả xác nhận sự phù hợp về địa giới
hành chính, không đồng nghĩa tọa độ trụ sở
doanh nghiệp đã đạt độ chính xác tuyệt đối.

**Cập nhật T022 – Cường (Data động)**

- `roads.geojson`: 85.655 features, pass schema, dung lượng 23,5 MB.
- `pois.geojson`: 3.345 features, pass schema.
- `companies.geojson`: 30 features.
- Check partial: 0 lỗi, 83.767 cảnh báo (chủ yếu thiếu tên Roads/PoI).
- Kiểm tra QGIS: 10/10 công ty nằm đúng xã/phường theo ward_name và ward_code.

Roads và PoI đã có bản nháp hợp lệ để các bên xem xét sử dụng. Roads sẽ tiếp tục được tối ưu ở T027. Dữ liệu công ty sẽ tiếp tục mở rộng từ T032.