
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
- Khu vực thử nghiệm: Chờ nhóm xác nhận xã/phường.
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
- Ngày ghi nhận nguồn: 19/12/2026.
- Trạng thái: Đang chuẩn bị truy vấn thử nghiệm.
- Ngày tải dữ liệu: Chưa thực hiện.

## 7. Hạn chế
- Dữ liệu OSM có thể thiếu tên đường hoặc thông tin mặt đường.
- Mức độ chi tiết khác nhau giữa các khu vực.
- Phạm vi truy vấn thử nghiệm chưa đại diện toàn tỉnh.
- Cần kiểm tra và làm sạch trước khi sử dụng.
