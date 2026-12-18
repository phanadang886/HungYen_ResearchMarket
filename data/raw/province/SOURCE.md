# Nguồn dữ liệu: Ranh giới hành chính tỉnh Hưng Yên (`province`)

- **Nguồn**: Kho dữ liệu đơn vị hành chính & GIS Việt Nam (`thanglequoc/vietnamese-provinces-database`), trích xuất từ Cổng dữ liệu bản đồ sáp nhập hành chính (`sapnhap.bando.com.vn`) và chuẩn hóa mã hành chính theo Nghị quyết 202/2025/QH15.
- **Link**: https://github.com/thanglequoc/vietnamese-provinces-database/blob/master/json/vn_provinces_wards_geojson.zip (thư mục `geojson/33_hung_yen/33_hung_yen.geojson`)
- **Ngày tải**: 2026-12-19
- **Năm dữ liệu / Mốc hiệu lực**: Địa bàn tỉnh Hưng Yên sau sáp nhập với tỉnh Thái Bình có hiệu lực từ **01/07/2025** theo Nghị quyết số 202/2025/QH15 của Quốc hội.
- **Giấy phép**: MIT License (kho mã nguồn mở `thanglequoc/vietnamese-provinces-database`).
- **Người thực hiện**: P1 – Minh Tuấn
- **Ghi chú**:
  - Mã tỉnh (`province_code`): `"33"`.
  - Hệ tọa độ: WGS84 (`EPSG:4326`), thứ tự `[longitude, latitude]`, hình học `MultiPolygon`/`Polygon` hợp lệ (0 lỗi tự cắt).
  - Diện tích tự nhiên (`area_km2`): `2514.81` km² (khớp số liệu công bố chính thức sau sáp nhập 2025).
  - File gốc `33_hung_yen.geojson` được lưu cục bộ tại `data/raw/province/` (được bỏ qua trong `.gitignore`), chuẩn hóa trường sang `data/processed/province.geojson` bằng script `scripts/build_p1_boundaries.py`.
