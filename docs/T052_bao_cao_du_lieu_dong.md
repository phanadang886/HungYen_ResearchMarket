# T052 – Báo cáo hoàn thiện dữ liệu động

**Người phụ trách:** P2 – Viết Cường  
**Ngày thực hiện:** 24/12/2026  
**Phạm vi:** Roads, PoI và Companies  
**Tham chiếu:** T047 – Báo cáo rà soát dữ liệu động

## 1. Mục tiêu

Hoàn thiện tài liệu mô tả nguồn dữ liệu và phương pháp thu thập, xử lý dữ liệu động phục vụ dự án nghiên cứu thị trường tỉnh Hưng Yên.

Tập trung vào ba nhóm dữ liệu:
- Roads: dữ liệu mạng lưới đường giao thông.
- PoI: dữ liệu các địa điểm quan tâm.
- Companies: dữ liệu vị trí doanh nghiệp.

## 2. Nguồn dữ liệu

| Dữ liệu | Nguồn |
|---|---|
| Roads | OpenStreetMap – Overpass API |
| PoI | OpenStreetMap – Overpass API |
| Companies | Danh sách doanh nghiệp từ các nguồn công khai và CSDL doanh nghiệp |

Dữ liệu gốc được lưu tại `data/raw/`, dữ liệu đã xử lý được lưu tại `data/processed/`.

## 3. Phương pháp thu thập và xử lý

### 3.1. Roads

- Truy vấn dữ liệu đường từ OpenStreetMap thông qua Overpass API.
- Thu thập các đối tượng có tag `highway`.
- Chia khu vực thành các ô không gian để truy vấn.
- Khử trùng lặp theo loại đối tượng và OSM ID.
- Cắt dữ liệu theo ranh giới tỉnh Hưng Yên.
- Chuẩn hóa và xuất dữ liệu GeoJSON.

### 3.2. PoI

- Thu thập dữ liệu từ các nhóm tag như `amenity`, `shop`, `tourism`, `office`, `healthcare`, `leisure`.
- Thu thập node, way và relation.
- Chuẩn hóa vị trí đại diện thành Point.
- Phân loại thành 8 nhóm: other, retail, transport, education, food, government, health và tourism.
- Lưu loại OSM gốc trong trường `raw_type`.

### 3.3. Companies và Geocoding

Nguồn dữ liệu doanh nghiệp được tổng hợp từ các danh sách công khai và tài liệu liên quan đến doanh nghiệp tại Hưng Yên.

Quy trình xử lý:

1. Thu thập tên doanh nghiệp và thông tin địa chỉ.
2. Chuẩn hóa địa chỉ trước khi geocoding.
3. Sử dụng WeMap Geocoding API v2 để chuyển đổi địa chỉ thành tọa độ.
4. Lưu kết quả và thông tin kiểm tra vào dữ liệu xử lý.
5. Rà soát các trường hợp chưa đủ độ chính xác.
6. Phân loại trạng thái geocode theo mức độ tin cậy.

Script chính: `scripts/geocode_companies.py`.

Không công bố API key trong báo cáo hoặc dữ liệu bàn giao.

## 4. Thống kê kết quả Geocoding

Tổng số điểm doanh nghiệp trong `companies.geojson`: 113.

| Trạng thái | Số lượng | Tỷ lệ |
|---|---:|---:|
| Approximate | 111 | 98,23% |
| Manual | 2 | 1,77% |
| Exact | 0 | 0% |
| Failed | 0 | 0% |
| **Tổng** | **113** | **100%** |

Nhận xét:

- Phần lớn tọa độ doanh nghiệp ở mức approximate.
- Có 2 điểm được xử lý thủ công.
- Chưa có điểm nào được xác nhận exact.
- Không nên sử dụng các điểm approximate như tọa độ chính xác của cổng hoặc trụ sở doanh nghiệp.
- Việc điểm nằm trong địa giới hành chính phù hợp không đồng nghĩa tọa độ đã được xác minh thực địa.

## 5. Kết quả rà soát dữ liệu động

| Lớp dữ liệu | Số lượng |
|---|---:|
| Roads | 85.655 |
| PoI | 3.345 |
| Companies | 113 |

Các lớp dữ liệu được lưu dưới định dạng GeoJSON và sử dụng trong QGIS để kiểm tra trực quan.

Kết quả kiểm tra schema theo báo cáo T047:
- 0 lỗi schema.
- 83.767 cảnh báo.
- Các cảnh báo chủ yếu liên quan đến trường tên đối tượng chưa được cung cấp.

## 6. Ảnh minh chứng

Các ảnh minh chứng được lưu trong thư mục `docs/screenshots/`.

- `T052_01_companies_overview.png`: Bản đồ phân bố doanh nghiệp.
- `T052_02_pois_overview.png`: Bản đồ phân bố các địa điểm quan tâm.

## 7. Hạn chế dữ liệu

- Dữ liệu OSM phụ thuộc vào mức độ đóng góp của cộng đồng.
- Một số đối tượng thiếu tên hoặc địa chỉ.
- Geocoding doanh nghiệp chưa đạt mức chính xác tuyệt đối.
- Dữ liệu cần được cập nhật và kiểm tra định kỳ.
- Cần đối chiếu thêm với nguồn chính thức hoặc khảo sát thực địa khi sử dụng cho phân tích vị trí chi tiết.

## 8. Kết luận

Các lớp dữ liệu Roads, PoI và Companies đã được tổ chức, chuẩn hóa và kiểm tra theo cấu trúc dự án. Báo cáo tổng hợp nguồn dữ liệu, phương pháp xử lý, kết quả geocoding và các hạn chế cần lưu ý.

Ảnh minh chứng QGIS được bổ sung để hỗ trợ kiểm tra trực quan và phục vụ quá trình bàn giao dữ liệu cho các giai đoạn tiếp theo.