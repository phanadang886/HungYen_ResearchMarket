
# Nguồn dữ liệu địa điểm quan tâm (PoI)

## 1. Nguồn dữ liệu
- Nguồn chính: OpenStreetMap (OSM).
- Công cụ thu thập: Overpass Turbo.
- Link: https://overpass-turbo.eu/
- Overpass API: https://overpass-api.de/api/interpreter
- Nguồn bản đồ: https://www.openstreetmap.org/

## 2. Phạm vi dữ liệu
- Tỉnh: Hưng Yên sau sáp nhập năm 2025.
- Khu vực thử nghiệm: Phố Hiến, Hưng Yên.
- Phạm vi chính thức: Theo province.geojson do P1 bàn giao.
- Khu vực thử nghiệm chỉ phục vụ kiểm tra truy vấn, chưa đại diện toàn tỉnh.

## 3. Phương pháp thu thập
Sử dụng Overpass Turbo để truy vấn các đối tượng OSM có những thẻ:
- amenity
- shop
- tourism
- office
- healthcare
- leisure

- Thu thập node, way và relation bằng truy vấn nwr.
- Sử dụng out center để lấy vị trí đại diện của các đối tượng dạng vùng.
- Xuất dữ liệu thử nghiệm dưới dạng GeoJSON.
- Chuẩn hóa hình học về Point.
- Lọc dữ liệu theo ranh giới tỉnh chính thức khi hoàn thiện.

## 4. Các trường dữ liệu
- osm_id: ID duy nhất của đối tượng OSM.
- name: Tên địa điểm, để rỗng nếu không có.
- category: Nhóm địa điểm đã chuẩn hóa.
- raw_type: Loại dữ liệu OSM gốc.
- address: Địa chỉ nếu có.
- source: Nguồn dữ liệu, ghi OSM.

## 5. Quy tắc phân loại PoI

- education: prep_school, school, university, college, kindergarten, library.
- health: hospital, clinic, pharmacy, doctors, dentist.
- food: biergarten, restaurant, cafe, fast_food, bar, pub, bakery.
- retail: supermarket, convenience, market, shop.
- government: fire_station, townhall, police, post_office, courthouse.
- transport: parking_space, motorcycle_parking, charging_station, bus_station, fuel, parking, ferry_terminal.
- tourism: hotel, museum, attraction, viewpoint.
- other: Các loại địa điểm còn lại.

## 6. Giấy phép
- Open Database License (ODbL) 1.0.
- Ghi công: © OpenStreetMap contributors.
- Link: https://www.openstreetmap.org/copyright

## 7. Nhật ký thu thập
- Ngày ghi nhận và thử nghiệm: 19/12/2026.
- Công cụ: Overpass Turbo / OpenStreetMap.
- Khu vực truy vấn ban đầu: vùng bản đồ thử nghiệm quanh Phố Hiến.
- File dữ liệu thô ban đầu: `pois_trial.geojson`.
- Kết quả ban đầu: 107 đối tượng Point.
- Phạm vi cắt kiểm thử: `Phường Phố Hiến` (ward_code `11953`), lấy từ `data/processed/wards.geojson`.
- File sau khi cắt thử: `pois_trial_pho_hien.geojson` với 94 đối tượng Point nằm trong hoặc trên biên polygon phường.
- 13 điểm nằm ngoài polygon phường và đã được loại khỏi file sau cắt.
- Trạng thái: Đã hoàn thành thử nghiệm và cắt dữ liệu theo một phường; category và các trường theo schema chính thức chưa được chuẩn hóa.

## 8. Hạn chế
- OSM có thể thiếu địa điểm tại một số khu vực.
- Một số PoI không có tên hoặc địa chỉ.
- Dữ liệu có thể trùng lặp hoặc chưa được cập nhật.
- Cần chuẩn hóa category và kiểm tra geometry trước khi bàn giao.
- Phạm vi thử nghiệm chưa đại diện toàn tỉnh.
