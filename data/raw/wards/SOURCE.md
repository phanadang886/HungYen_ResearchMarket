# Nguồn dữ liệu: Ranh giới hành chính cấp xã/phường tỉnh Hưng Yên (`wards`)

- **Nguồn**: Kho dữ liệu đơn vị hành chính & GIS Việt Nam (`thanglequoc/vietnamese-provinces-database`), trích xuất ranh giới từ `sapnhap.bando.com.vn` và đồng bộ mã hành chính cấp xã theo Nghị quyết số 1666/NQ-UBTVQH15.
- **Link**: https://github.com/thanglequoc/vietnamese-provinces-database/blob/master/json/vn_provinces_wards_geojson.zip (thư mục `geojson/33_hung_yen/wards/` gồm 104 file `.geojson`)
- **Ngày tải**: 2026-12-19
- **Năm dữ liệu / Mốc hiệu lực**: Danh mục đơn vị hành chính cấp xã tỉnh Hưng Yên có hiệu lực từ **01/07/2025** theo Nghị quyết số 1666/NQ-UBTVQH15 ngày 16/06/2025 của Ủy ban Thường vụ Quốc hội.
- **Giấy phép**: MIT License (kho mã nguồn mở `thanglequoc/vietnamese-provinces-database`).
- **Người thực hiện**: P1 – Minh Tuấn
- **Ghi chú**:
  - Tổng số đơn vị hành chính cấp xã: **104 đơn vị** (gồm **11 phường** và **93 xã**), tổng diện tích cộng dồn `2514.81` km² (khớp 100% diện tích toàn tỉnh).
  - **Kết quả kiểm tra đợt đề xuất nâng cấp xã thành phường năm 2026**: Nghị quyết số 52/NQ-HĐND (09/07/2026) của HĐND tỉnh Hưng Yên và Đề án số 455/ĐA-UBND (12/2026) của UBND tỉnh về chủ trương thành lập 36 phường trên cơ sở nguyên trạng 36 xã (dự kiến 47 phường, 57 xã) hiện mới dừng ở bước trình Trung ương/UBTVQH xem xét, **chưa có Nghị quyết UBTVQH ban hành có hiệu lực pháp lý**. Do đó danh mục pháp lý hiện hành vẫn là **11 phường, 93 xã** theo Nghị quyết 1666/NQ-UBTVQH15 (và ranh giới 104 đơn vị không thay đổi).
  - Mỗi file gốc có sẵn mã xã/phường 5 chữ số chuẩn (`code` -> `ward_code`), tên đầy đủ có tiền tố Phường/Xã (`fullName` -> `name`) và diện tích chính thức (`areaKm2` -> `area_km2`).
  - 104 file gốc lưu cục bộ tại `data/raw/wards/` (được bỏ qua trong `.gitignore`), gộp và chuẩn hóa sang `data/processed/wards.geojson` bằng `scripts/build_p1_boundaries.py`.
