# QA – gói cập nhật companies 240 (bản v2)

- GeoJSON: 240 features.
- companies.csv: 240 dòng dữ liệu, giữ schema project 17 cột.
- companies_geocode_review.csv: 240 dòng dữ liệu, giữ schema project 23 cột.
- Ba file có cùng tập `company_id`.
- `company_id` và `tax_code` đã được kiểm tra duy nhất ở bước tạo gói.
- Đã chuẩn hóa 2 `sector` trống thành `Chưa xác định`, không suy đoán ngành nghề.
- Cờ `coordinate_checked_in_ward_polygon` được ghi rõ trong GeoJSON; kết quả đối chiếu trước đó với wards.geojson của project là 240/240 điểm nằm trong polygon ứng với ward_code.
- 236 tọa độ approximate, 4 tọa độ manual.
- Giữ nguyên ghi chú nguồn/độ chính xác; không xem `registry_status=active` là bằng chứng độc lập cho cả 240 doanh nghiệp.
- Không bao gồm SOURCE.md; cần cập nhật lịch sử snapshot trong file đó riêng.
