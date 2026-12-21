
# Nguồn dữ liệu địa điểm quan tâm (PoI)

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
- Phố Hiến là khu vực thử nghiệm ban đầu, không phải phạm vi thu thập cuối cùng.

## 3. Phương pháp thu thập

Sử dụng script `scripts/fetch_osm.py` để truy vấn Overpass API.

Các nhóm tag được truy vấn:

- `amenity`
- `shop`
- `tourism`
- `office`
- `healthcare`
- `leisure`

Phương pháp thực hiện:

- Thu thập node, way và relation bằng truy vấn `nwr`.
- Sử dụng `out center` để lấy vị trí đại diện đối với các đối tượng dạng vùng.
- Truy vấn tuần tự trên 7 ô không gian.
- Khử trùng lặp theo loại đối tượng và OSM ID.
- Lọc dữ liệu theo polygon ranh giới tỉnh.
- Chuẩn hóa hình học về dạng Point.

File lưu câu truy vấn:
- `data/raw/pois/overpass_queries.txt`

## 4. Các trường dữ liệu

- `osm_id`: ID duy nhất của đối tượng OSM.
- `name`: Tên địa điểm, để trống nếu nguồn không cung cấp.
- `category`: Nhóm địa điểm đã chuẩn hóa.
- `raw_type`: Loại dữ liệu OSM gốc.
- `address`: Địa chỉ nếu có.
- `source`: Nguồn dữ liệu, ghi OSM.

## 5. Quy tắc phân loại PoI

Dữ liệu PoI được chuẩn hóa thành 8 nhóm:

- `education`: Giáo dục.
- `health`: Y tế.
- `food`: Ăn uống.
- `retail`: Bán lẻ.
- `government`: Cơ quan nhà nước và dịch vụ công.
- `transport`: Giao thông.
- `tourism`: Du lịch.
- `other`: Các loại địa điểm còn lại.

Giá trị `raw_type` được giữ lại để truy xuất loại đối tượng OSM ban đầu.

## 6. Giấy phép

- Giấy phép: Open Database License (ODbL) 1.0.
- Ghi công: © OpenStreetMap contributors.
- Link: https://www.openstreetmap.org/copyright

## 7. Nhật ký thu thập

### 7.1. Giai đoạn thử nghiệm tại Phố Hiến

- Ngày thực hiện: 19/12/2026.
- Khu vực: Phố Hiến, Hưng Yên.
- Dữ liệu ban đầu: 107 đối tượng Point.
- Sau khi cắt theo polygon phường: 94 đối tượng Point.
- Giai đoạn này phục vụ kiểm tra truy vấn và quy trình xử lý ban đầu.

### 7.2. Giai đoạn thu thập toàn tỉnh – T007

- Ngày thu thập: 19/12/2026.
- Công cụ: `scripts/fetch_osm.py`.
- Nguồn: OpenStreetMap Overpass API.
- Phạm vi: Toàn tỉnh theo `data/processed/province.geojson`.
- Số ô truy vấn: 7.
- Tổng OSM elements sau khử trùng lặp: 6.483.
- File dữ liệu thô: `data/raw/pois/osm_pois_raw.json`.
- File câu truy vấn: `data/raw/pois/overpass_queries.txt`.

Trong quá trình thu thập, một truy vấn gặp lỗi HTTP 502 do máy chủ Overpass quá tải. Script đã tự động chia nhỏ ô truy vấn để tiếp tục thu thập dữ liệu.

### 7.3. Kết quả dữ liệu đầu ra

- File: `data/processed/pois.geojson`.
- Tổng số đối tượng: 3.345 features.
- Geometry: Point.
- Các trường dữ liệu được chuẩn hóa theo schema PoI của dự án.
- Category được phân thành 8 nhóm theo quy tắc phân loại đã thống nhất.

**Trạng thái:** Đã hoàn thành thu thập dữ liệu PoI OSM trên phạm vi toàn tỉnh và xuất dữ liệu GeoJSON phục vụ các bước xử lý, chuẩn hóa tiếp theo.

## 8. Hạn chế

- OSM có thể thiếu một số địa điểm tại các khu vực.
- Một số PoI không có tên hoặc địa chỉ.
- Dữ liệu phụ thuộc vào mức độ đóng góp và cập nhật của cộng đồng OSM.
- Một số địa điểm có thể chưa được cập nhật trạng thái hoạt động.
- Dữ liệu chưa được xác minh thực địa.
