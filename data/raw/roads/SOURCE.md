
# Nguồn dữ liệu đường phố (Roads)

## 1. Nguồn dữ liệu

- Nguồn chính: OpenStreetMap (OSM).
- Công cụ thu thập: Python script `scripts/fetch_osm.py`.
- API: https://overpass-api.de/api/interpreter
- Trang dữ liệu: https://www.openstreetmap.org/
- Truy vấn dữ liệu: Overpass API (Overpass QL).

## 2. Phạm vi dữ liệu

- Tỉnh: Hưng Yên sau sáp nhập năm 2025.
- Ranh giới nghiên cứu: `data/processed/province.geojson`, do P1 bàn giao.
- Phạm vi thu thập chính thức: Toàn bộ khu vực nằm trong ranh giới tỉnh.
- Phương pháp chia vùng: Chia bounding box thành 7 ô truy vấn, kích thước ô mặc định 0.30 độ.
- Khu vực Phố Hiến (ward_code 11953) được sử dụng trong giai đoạn thử nghiệm ban đầu, không phải phạm vi thu thập cuối cùng.

## 3. Phương pháp thu thập

- Sử dụng script `scripts/fetch_osm.py` để tự động truy vấn dữ liệu từ Overpass API.
- Truy vấn các đối tượng OSM có tag `highway`.
- Sử dụng `out geom` để lấy hình học tuyến đường.
- Thực hiện truy vấn tuần tự trên 7 ô không gian.
- Khử trùng lặp theo loại đối tượng và OSM ID.
- Cắt dữ liệu theo polygon ranh giới tỉnh.
- Lưu dữ liệu thô dưới dạng JSON và dữ liệu xử lý dưới dạng GeoJSON.

File lưu câu truy vấn:
- `data/raw/roads/overpass_queries.txt`

## 4. Các trường dữ liệu

- `osm_id`: ID duy nhất của đối tượng OSM.
- `name`: Tên đường, có thể để trống nếu OSM không cung cấp.
- `highway`: Loại đường theo phân loại OSM.
- `surface`: Loại mặt đường nếu có.
- `is_alley`: Đánh dấu đường thuộc nhóm ngõ/ngách theo quy tắc dự án.
- `source`: Nguồn dữ liệu.

## 5. Giấy phép

- Giấy phép: Open Database License (ODbL) 1.0.
- Ghi công: © OpenStreetMap contributors.
- Link: https://www.openstreetmap.org/copyright

## 6. Nhật ký thu thập

### 6.1. Giai đoạn thử nghiệm tại Phố Hiến

- Ngày thực hiện: 19/12/2026.
- Khu vực: Phường Phố Hiến (ward_code 11953).
- Dữ liệu ban đầu: 294 đối tượng.
- Sau khi cắt theo polygon phường: 277 đối tượng đường.
- Giai đoạn này dùng để kiểm tra truy vấn và quy trình xử lý ban đầu.

### 6.2. Giai đoạn thu thập toàn tỉnh – T007

- Ngày thu thập: 19/12/2026.
- Công cụ: `scripts/fetch_osm.py`.
- Nguồn: OpenStreetMap Overpass API.
- Phạm vi: Toàn tỉnh theo `data/processed/province.geojson`.
- Số ô truy vấn: 7.
- Tổng OSM elements sau khử trùng lặp: 186.655.
- File dữ liệu thô: `data/raw/roads/osm_roads_raw.json`.
- File câu truy vấn: `data/raw/roads/overpass_queries.txt`.

### 6.3. Kết quả dữ liệu đầu ra

- File: `data/processed/roads.geojson`.
- Tổng số đối tượng: 85.655 features.
- LineString: 85.543.
- MultiLineString: 112.

Các đối tượng được lưu theo schema Roads của dự án, phục vụ các bước làm sạch, chuẩn hóa và tích hợp dữ liệu tiếp theo.

**Trạng thái:** Đã hoàn thành thu thập dữ liệu đường OSM trên phạm vi toàn tỉnh và xuất dữ liệu GeoJSON phục vụ xử lý tiếp theo.

## 7. Hạn chế

- Dữ liệu OSM có thể thiếu tên đường hoặc thông tin mặt đường.
- Mức độ chi tiết và đầy đủ dữ liệu khác nhau giữa các khu vực.
- Trường `name` có thể bị thiếu đối với một số tuyến đường.
- Việc xác định loại đường phụ thuộc vào tag do cộng đồng OSM đóng góp.
- Dữ liệu chưa được xác minh thực địa.
