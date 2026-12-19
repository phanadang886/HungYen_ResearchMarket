
# Nguồn dữ liệu đường phố (Roads)

## 1. Nguồn dữ liệu
- Nguồn chính: OpenStreetMap (OSM)
- Công cụ truy vấn: Overpass Turbo
- Link: https://overpass-turbo.eu/
- API: https://overpass-api.de/api/interpreter
- Nguồn tải bổ sung: Geofabrik Vietnam
- Link: https://download.geofabrik.de/asia/vietnam/

## 2. Phạm vi dữ liệu
- Tỉnh: Hưng Yên (sau sáp nhập năm 2025)
- Khu vực thử nghiệm: Phường Phố Hiến (ward_code 11953), theo `data/processed/wards.geojson`.
- Phạm vi chính thức: Theo province.geojson do P1 bàn giao.

## 3. Phương pháp thu thập
- Truy vấn các đối tượng OSM có tag highway.
- Lấy hình học tuyến đường bằng out geom.
- Xuất dữ liệu thử nghiệm dưới dạng GeoJSON.
- Cắt dữ liệu theo ranh giới tỉnh chính thức khi hoàn thiện.

## 4. Các trường dữ liệu dự kiến
- osm_id: ID đối tượng OSM.
- name: Tên đường.
- highway: Loại đường.
- surface: Loại mặt đường.
- geometry: Hình học tuyến đường.
- source: Nguồn dữ liệu.

## 5. Giấy phép
- Open Database License (ODbL) 1.0.
- Ghi công: © OpenStreetMap contributors.
- Link: https://www.openstreetmap.org/copyright

## 6. Nhật ký thu thập
- Ngày ghi nhận và thử nghiệm: 19/12/2026.
- Công cụ: Overpass Turbo / OpenStreetMap.
- Khu vực truy vấn ban đầu: vùng bản đồ thử nghiệm quanh Phố Hiến.
- File dữ liệu thô ban đầu: `roads_trial.geojson`.
- Kết quả ban đầu: 294 đối tượng, gồm 292 LineString và 2 Polygon.
- Phạm vi cắt kiểm thử: `Phường Phố Hiến` (ward_code `11953`), lấy từ `data/processed/wards.geojson`.
- File sau khi cắt thử: `roads_trial_pho_hien.geojson` với 277 đối tượng đường (272 LineString, 5 MultiLineString).
- 15 đối tượng đường nằm ngoài polygon phường; 2 đối tượng dạng Polygon bị loại khỏi lớp đường vì không đúng kiểu hình học theo schema.
- Trạng thái: Đã hoàn thành thử nghiệm và cắt dữ liệu theo một phường; chưa thu thập toàn tỉnh.

## 7. Hạn chế
- Dữ liệu OSM có thể thiếu tên đường hoặc thông tin mặt đường.
- Mức độ chi tiết khác nhau giữa các khu vực.
- Phạm vi truy vấn thử nghiệm chưa đại diện toàn tỉnh.
- Cần kiểm tra và làm sạch trước khi sử dụng.
