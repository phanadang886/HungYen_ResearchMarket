# T027 – Báo cáo thử simplify roads

- File nguồn: `data/processed/roads.geojson` (được giữ nguyên)
- File thử nghiệm: `data/processed/t027_review/roads.geojson`
- CRS xử lý: EPSG:32648 (mét); CRS đầu ra: EPSG:4326 (WGS84)
- Simplify tolerance: 10 m
- Số feature: 85,655 -> 85,655
- Vertices: 340,644 -> 206,894 (giảm 39.26%)
- Độ dài tổng: thay đổi -0.3784%
- Feature dùng lại geometry gốc do simplify làm rỗng: 34
- Fallback do geometry đầu ra rỗng/không hợp lệ (đã giữ geometry gốc): 34
- Geometry type thay đổi: 0
- Loại geometry trước: `{'LineString': 85543, 'MultiLineString': 112}`
- Loại geometry sau: `{'LineString': 85543, 'MultiLineString': 112}`
- Dung lượng đầu ra: 20,876,865 bytes (19.91 MiB)

**Lưu ý:** Đây là bản REVIEW để so sánh trong QGIS, chưa thay thế file chính thức.
