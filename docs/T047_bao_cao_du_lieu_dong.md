# T047 – Báo cáo rà soát dữ liệu động

**Người phụ trách:** P2 – Viết Cường  
**Ngày rà soát số liệu:** 24/12/2026  
**Thư mục dữ liệu:** `data/processed/`  
**Phạm vi:** `roads.geojson`, `pois.geojson`, `companies.geojson`

## 1. Mục tiêu và phạm vi

Rà soát ba lớp dữ liệu động trước khi bàn giao cho P5; kiểm tra tính hợp lệ theo schema, thống kê số lượng và các trường phân loại chính, tổng hợp trạng thái geocode doanh nghiệp, đồng thời lưu ảnh minh chứng trên QGIS.

## 2. Kết quả kiểm tra schema

Đã chạy lệnh:

```powershell
python scripts/check_data.py --partial
```

Kết quả trên snapshot dữ liệu hiện tại:

- **0 lỗi schema**.
- **83.767 cảnh báo**.
- Các file `roads.geojson`, `pois.geojson`, `companies.geojson` đều được đọc thành công và pass schema.
- Toàn bộ kiểm tra `--partial` cũng nhận diện `province.geojson` (1 feature) và `wards.geojson` (104 features) hợp lệ.

Cảnh báo tập trung ở trường `name` của Roads/PoI còn trống và dung lượng `roads.geojson` khoảng 19,91 MiB. Đây là cảnh báo chất lượng/hiệu năng, không phải lỗi schema. Không tự ý xóa các đối tượng thiếu tên vì có thể làm mất độ phủ dữ liệu.

## 3. Thống kê dữ liệu đường phố – Roads

File: `data/processed/roads.geojson`  
Nguồn chính: OpenStreetMap (OSM), truy vấn qua Overpass API.

| Chỉ tiêu | Số lượng | Tỷ lệ |
|---|---:|---:|
| Tổng số tuyến | 85.655 | 100% |
| `is_alley = true` | 78.513 | 91,66% |
| `is_alley = false` | 7.142 | 8,34% |
| Thiếu tên (`name` rỗng) | 82.285 | 96,07% |

Dữ liệu gồm 85.543 `LineString` và 112 `MultiLineString`. Kích thước file khoảng 19,91 MiB.

**Phương pháp:** dùng `scripts/fetch_osm.py` truy vấn các đối tượng có tag `highway` từ Overpass API; chia khu vực theo 7 ô không gian; khử trùng lặp theo loại đối tượng và OSM ID; cắt theo polygon tỉnh tại `data/processed/province.geojson`; xuất GeoJSON theo schema dự án. Quy tắc gắn `is_alley` theo logic chuẩn hóa của project.

**Hạn chế:** OSM do cộng đồng đóng góp nên nhiều tuyến không có `name`, độ chi tiết khác nhau theo khu vực và chưa được xác minh thực địa. File gần 20 MiB có thể làm chậm hiển thị; không tự simplify ở bước T047 khi chưa có phương án giữ hình học đã được nhóm thống nhất.

## 4. Thống kê dữ liệu địa điểm quan tâm – PoI

File: `data/processed/pois.geojson`  
Nguồn chính: OpenStreetMap (OSM), truy vấn qua Overpass API.

| Nhóm `category` | Số lượng |
|---|---:|
| `other` | 1.145 |
| `retail` | 822 |
| `transport` | 411 |
| `education` | 241 |
| `food` | 239 |
| `government` | 176 |
| `health` | 165 |
| `tourism` | 146 |
| **Tổng** | **3.345** |

Có 1.481 đối tượng thiếu tên (`name` rỗng), tương đương 44,28%. Dữ liệu được truy vấn từ các nhóm tag OSM như `amenity`, `shop`, `tourism`, `office`, `healthcare`, `leisure`; thu thập node/way/relation, lấy vị trí đại diện cho đối tượng vùng, khử trùng lặp, lọc theo ranh giới tỉnh và chuẩn hóa hình học thành Point. Category được gom về 8 nhóm như bảng trên; `raw_type` được giữ để truy xuất loại OSM gốc.

**Hạn chế:** độ phủ phụ thuộc dữ liệu OSM tại thời điểm truy vấn; có thể thiếu địa điểm, tên, địa chỉ hoặc trạng thái hoạt động. Dữ liệu chưa được xác minh thực địa.

## 5. Thống kê dữ liệu doanh nghiệp – Companies

File: `data/processed/companies.geojson`  
Nguồn danh sách: CSDL doanh nghiệp tỉnh Hưng Yên, Cổng thông tin đăng ký doanh nghiệp, Thư viện Pháp luật và các tài liệu/danh sách công khai của Ban Quản lý các khu công nghiệp tỉnh. URL nguồn theo từng hồ sơ được lưu trong `data/raw/companies/companies.csv` và `data/processed/companies_geocode_review.csv`.

### 5.1. Số lượng và trạng thái geocode

| Trạng thái | Số lượng | Tỷ lệ trên 113 điểm |
|---|---:|---:|
| `approximate` | 111 | 98,23% |
| `manual` | 2 | 1,77% |
| `exact` | 0 | 0% |
| `failed` | 0 | 0% |
| **Tổng** | **113** | **100%** |

GeoJSON có 113 Point features. Snapshot CSV nguồn được mô tả trong `data/raw/companies/SOURCE.md` có 120 bản ghi; 7 hồ sơ chưa có feature được chấp nhận trong GeoJSON. Không diễn giải 113 điểm là 113 doanh nghiệp đang hoạt động đã được xác minh pháp lý đầy đủ.

### 5.2. Nguồn và phương pháp geocode

- **WeMap Geocoding API v2:** script `scripts/geocode_companies.py` gọi endpoint `https://apis.wemap.asia/v2/geocode-2/search`; API key đọc từ `backend/.env`, không lưu vào GeoJSON/CSV/cache/log.
- **Documented fallback:** dùng khi có tài liệu/địa danh tham chiếu và ghi kèm `coordinate_method`, `coordinate_source_url`, `coordinate_note`; có thể là điểm đại diện địa danh/xã-phường, trung điểm đoạn đường hoặc centroid khu đất.
- **Nguyên tắc gán trạng thái:** không tự nâng kết quả chỉ khớp cấp địa danh, POI, đường hoặc khu vực thành `exact`. Trường `geocode_precision` và `coordinate_note` phải được đọc cùng `geocode_status` để hiểu cấp độ tin cậy.
- **Kiểm tra hành chính:** `point_inside_current_ward = True` có 113/113 điểm trong review hiện tại. Điều này xác nhận điểm nằm trong polygon xã/phường được gán, không chứng minh điểm là đúng số nhà, trụ sở hoặc cổng nhà máy.

### 5.3. Rà soát mẫu đã có trong project

- Báo cáo T037 `data/processed/T037_30_DOANH_NGHIEP_OSM_DOI_CHIEU.md` ghi nhận 30 mẫu được đối chiếu với OSM/địa danh tham chiếu: 10 `area_consistent`, 18 `approximate_only`, 2 `unverified`; không có trường hợp nào được xác nhận chính xác cấp doanh nghiệp/nhà máy chỉ bằng OSM.
- Báo cáo T022 `data/processed/T022_COMPANY_SPOTCHECK.md` ghi nhận 10/10 điểm được kiểm tra nằm trong polygon xã/phường khớp với `ward_name`/`ward_code`. Đây là kiểm tra nhất quán hành chính, không đồng nghĩa tọa độ doanh nghiệp chính xác tuyệt đối.
- Các kết quả trên cần được giữ đúng phạm vi diễn giải. Chúng không thay thế việc xác nhận hoàn tất toàn bộ tiêu chí kiểm tra thủ công 30 điểm của T042 nếu nhóm chưa xác nhận hồ sơ/ảnh QGIS hoặc WeMap tương ứng.

### 5.4. Hạn chế cần công bố

- 111/113 điểm là `approximate`; không dùng trực tiếp như tọa độ chính xác của cổng/trụ sở/nhà máy.
- Có 11 nhóm tọa độ trùng, bao gồm 80/113 features; một số điểm là tọa độ đại diện cấp khu vực/KCN/xã-phường, không phải vị trí cơ sở độc lập.
- Hai trạng thái `manual` cần giữ kèm nguồn và ghi chú kiểm tra.
- 7 hồ sơ trong CSV đầu vào chưa có feature được chấp nhận; không tự tạo tọa độ để tăng số lượng.
- Không dùng các điểm approximate/fallback để kết luận khoảng cách chính xác, nearest-neighbour hoặc routing đến cổng cơ sở.

## 6. Ảnh minh chứng QGIS

Đưa ảnh đã chụp vào `docs/screenshots/` và đặt tên thống nhất như sau (thay tên trong báo cáo nếu file thực tế khác):

1. `T047_01_overview.png` – bản đồ tổng quan, thấy đủ các layer `companies`, `pois`, `roads`, `wards`.
2. `T047_02_companies.png` – lớp công ty và/hoặc bảng thuộc tính có `name`, `geocode_status`, `ward_name`.
3. `T047_03_roads_pois.png` – lớp roads/PoI và các trường `is_alley`, `category`.

Ảnh phải được lưu trong repo, không chỉ nằm ở clipboard hoặc thư mục Screenshots mặc định trên máy cá nhân. Trước khi bàn giao, mở từng ảnh để bảo đảm chữ và bảng thuộc tính đọc được.

## 7. Nội dung bàn giao P5

Có thể gửi P5 phần tóm tắt sau:

> P2 đã rà soát snapshot dữ liệu động: `roads.geojson` có 85.655 tuyến (78.513 ngõ/ngách, 7.142 tuyến còn lại); `pois.geojson` có 3.345 điểm thuộc 8 nhóm; `companies.geojson` có 113 điểm (111 approximate, 2 manual, 0 exact, 0 failed). Lệnh `python scripts/check_data.py --partial` cho kết quả 0 lỗi và 83.767 cảnh báo; cảnh báo chủ yếu là thiếu tên ở Roads/PoI và dung lượng roads khoảng 19,91 MiB. Tọa độ doanh nghiệp phần lớn ở mức approximate; có các tọa độ đại diện/trùng nhau nên không diễn giải là vị trí cơ sở chính xác. Báo cáo nguồn, phương pháp, hạn chế và ảnh QGIS được lưu trong repo.

## 8. Checklist trước khi đánh dấu hoàn thành

- [ ] Ba ảnh QGIS được đặt trong `docs/screenshots/` và mở kiểm tra được.
- [x] Ba file dữ liệu động pass schema với 0 lỗi.
- [x] Số lượng Roads/PoI/Companies và tỷ lệ geocode đã được tính từ file hiện tại.
- [ ] Đối chiếu T042: xác nhận hồ sơ kiểm tra thủ công 30 điểm trên QGIS/WeMap, sửa các điểm sai nếu có và cập nhật kết quả.
- [ ] Gửi số liệu và báo cáo cho P5.
- [ ] Cập nhật trạng thái T037/T042/T047 trên bảng kế hoạch theo bằng chứng thực tế; không tự đánh dấu hoàn thành T042 nếu chưa đủ 30 điểm kiểm tra theo yêu cầu.

## 9. Tài liệu tham chiếu trong repo

- `data/raw/roads/SOURCE.md`
- `data/raw/pois/SOURCE.md`
- `data/raw/companies/SOURCE.md`
- `data/processed/T037_30_DOANH_NGHIEP_OSM_DOI_CHIEU.md`
- `data/processed/T022_COMPANY_SPOTCHECK.md`
- `docs/03-du-lieu-va-schema.md`

## 10. Nguồn ngoài được sử dụng trong dữ liệu

- OpenStreetMap: https://www.openstreetmap.org/
- Overpass API: https://overpass-api.de/api/interpreter
- OpenStreetMap copyright/ODbL: https://www.openstreetmap.org/copyright
- WeMap Geocoding API v2: https://apis.wemap.asia/v2/geocode-2/search
- CSDL doanh nghiệp tỉnh Hưng Yên: https://hungyenbusiness.gov.vn/wggUgjkjgkgjg-0-255.aspx
- Cổng thông tin đăng ký doanh nghiệp: https://dichvuthongtin.dkkd.gov.vn/inf/default.aspx
- Ban Quản lý các KCN tỉnh Hưng Yên: https://banqlkcn.hungyen.gov.vn/
- Nghị quyết 1666/NQ-UBTVQH15 về sắp xếp đơn vị hành chính cấp xã tỉnh Hưng Yên năm 2025: https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1666-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-hung-yen-nam-2025-119250616195158879.htm
