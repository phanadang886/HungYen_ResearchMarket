# T042 – Kiểm tra 30 điểm doanh nghiệp và mô tả phương pháp geocoding

**Người phụ trách:** P2 – Viết Cường (Data động)  
**Mã công việc:** T042  
**Hạn theo bảng phân công:** 31/12/2026  
**Phụ thuộc:** T037  
**Đầu ra theo bảng phân công:** `data/processed/companies.geojson` và mục dữ liệu động trong báo cáo nhóm.

## 1. Phạm vi và cách kiểm tra

T042 yêu cầu kiểm tra 30 điểm công ty trên QGIS/WeMap, sửa thủ công các điểm sai khi có căn cứ, xác nhận lớp `companies.geojson` không còn trạng thái `failed`, chạy `check_data.py --partial`, và mô tả nguồn cùng phương pháp geocoding.

Danh sách 30 mã được kế thừa từ mẫu đối chiếu T037 (`T037_30_DOANH_NGHIEP_OSM_DOI_CHIEU.csv`). Với mỗi điểm, thực hiện đối chiếu không gian giữa tọa độ Point trong `companies.geojson` và polygon có `ward_code` tương ứng trong `wards.geojson` bằng phép `covers` của hình học. Kết quả này xác nhận tính nhất quán ở cấp xã/phường; **không chứng minh điểm là cổng, nhà xưởng hay trụ sở chính xác của doanh nghiệp**.

Đồng thời kế thừa các ghi chú đối chiếu OSM của T037 làm bằng chứng tham chiếu khu vực. Phân loại OSM được giữ tách biệt với `geocode_status`: `area_consistent`, `approximate_only`, `unverified` là mức độ đối chiếu địa danh/khu vực, không phải trạng thái API geocoding.

## 2. Kết quả kiểm tra không gian

- `companies.geojson`: 113 điểm.
- `wards.geojson`: 104 polygon xã/phường.
- Toàn bộ lớp công ty: **113/113** điểm nằm trong polygon có `ward_code` được khai báo.
- Mẫu T042: **30/30** điểm nằm trong polygon có `ward_code` được khai báo.
- Điểm trong mẫu bị phát hiện nằm ngoài polygon tương ứng: **0**.

Không có điểm nào trong mẫu bị lệch khỏi polygon hành chính khai báo, nên **không tự ý di chuyển tọa độ**. Các điểm dùng tọa độ đại diện cấp xã/phường, trung điểm đường hoặc centroid khu đất tiếp tục giữ nhãn độ chính xác đúng như provenance hiện tại; không nâng từ `approximate` thành `exact`.

## 3. Trạng thái geocoding và độ phủ

### 3.1. Toàn bộ dữ liệu đã chấp nhận trong `companies.geojson`

| Chỉ tiêu | Số lượng | Tỷ lệ trên 113 điểm |
|---|---:|---:|
| `approximate` | 111 | 98.23% |
| `manual` | 2 | 1.77% |
| `exact` | 0 | 0.00% |
| `failed` | 0 | 0.00% |
| **Tổng** | **113** | **100%** |

Theo provider: `wemap_v2` = 100 (88.50%); `documented_fallback` = 13 (11.50%).

### 3.2. Mẫu 30 điểm T042

| Chỉ tiêu | Số lượng | Tỷ lệ trên 30 điểm |
|---|---:|---:|
| `approximate` | 28 | 93.33% |
| `manual` | 2 | 6.67% |
| `exact` | 0 | 0.00% |
| `failed` | 0 | 0.00% |

Provider trong mẫu: `wemap_v2` = 17; `documented_fallback` = 13.

Đối chiếu OSM kế thừa từ T037: `area_consistent` = 10; `approximate_only` = 18; `unverified` = 2. Kết quả T037 ghi nhận 0/30 điểm được OSM xác minh chính xác ở cấp công ty/nhà máy. Đây là giới hạn của nguồn OSM, không phải `failed` trong GeoJSON.

## 4. Nguồn và phương pháp geocoding

### 4.1. Nguồn danh sách doanh nghiệp

Snapshot đầu vào trong `data/raw/companies/companies.csv` có 120 bản ghi tại ngày 23/12/2026. Trong đó 113 bản ghi có tọa độ đủ điều kiện được đưa vào `companies.geojson`; 7 hồ sơ `cty_153`, `cty_154`, `cty_155`, `cty_161`, `cty_162`, `cty_165`, `cty_166` chưa có feature tọa độ được chấp nhận và không được tự tạo tọa độ. Nguồn được khai báo trong `data/raw/companies/SOURCE.md`, gồm:

- CSDL doanh nghiệp tỉnh Hưng Yên / nguồn Phòng Đăng ký kinh doanh;
- Thư viện Pháp luật – tra cứu mã số thuế (nguồn thứ cấp);
- Ban Quản lý các khu công nghiệp tỉnh Hưng Yên và hồ sơ doanh nghiệp/địa điểm nhà máy công khai.

Một bản ghi địa điểm nhà máy/dự án không mặc nhiên là địa chỉ trụ sở đăng ký. URL và ghi chú cụ thể được lưu theo từng hồ sơ ở CSV nguồn.

### 4.2. Chuẩn hóa địa chỉ và geocoding

Địa chỉ gốc (`address_original`) được giữ để truy vết; địa chỉ hành chính hiện hành (`address_current_admin`/`address`) được chuẩn hóa theo danh mục xã/phường trong `wards.geojson`, có tham chiếu Nghị quyết 1666/NQ-UBTVQH15 ngày 16/06/2025.

Script `scripts/geocode_companies.py` sử dụng WeMap Geocoding API v2 (`https://apis.wemap.asia/v2/geocode-2/search`), tạo biến thể truy vấn từ địa chỉ hiện hành, địa chỉ gốc, địa danh rút gọn và xã/phường. Có cache theo truy vấn, timeout/retry, giới hạn khoảng 2 request/giây. API key được đọc từ `backend/.env`; không ghi vào GeoJSON, CSV review hay log.

Khi không có kết quả phù hợp, dự án chỉ dùng `documented_fallback` nếu có tài liệu và ghi rõ `coordinate_method`, `coordinate_source_url`, `coordinate_note`. Các phương pháp fallback trong mẫu gồm:

- `official_gazetteer_place_point`: điểm đại diện địa danh;
- `ward_polygon_representative_point`: điểm đại diện bên trong polygon xã/phường;
- `osm_named_road_segment_midpoint`: trung điểm đoạn đường có tên;
- `documented_site_boundary_centroid`: centroid ranh giới khu đất theo tài liệu công khai; không phải cổng vào hay tâm công trình.

### 4.3. Quy tắc trạng thái

- `exact`: chỉ dùng khi kết quả khớp địa chỉ cụ thể của cơ sở.
- `approximate`: kết quả chỉ khớp cấp địa danh, xã/phường, đường hoặc khu vực.
- `manual`: tọa độ được xác lập thủ công từ tài liệu không gian có ghi nguồn và phương pháp.
- `failed`: không có kết quả đủ căn cứ; không đưa vào `companies.geojson`.

## 5. Trường hợp cần lưu ý, không tự ý chỉnh tọa độ

- `cty_004`: điểm cách tham chiếu Bần Yên Nhân khoảng 1,382 km; provenance là điểm đại diện địa danh Phố Bần, không xác định số nhà 114.
- `cty_023`: địa chỉ là thôn Huệ Lai, trong khi đối chiếu trước đó dùng địa danh Phạm Ngũ Lão ở cấp khu vực; cần nguồn vị trí cụ thể hơn để xác minh điểm cơ sở.
- `cty_017`, `cty_040`, `cty_149`: cùng tọa độ 106.05079286, 20.87196500; đây là điểm đại diện xã/phường, không phải ba vị trí nhà máy đã xác minh độc lập.
- `cty_021`, `cty_061`: T037 chưa tìm được đối tượng OSM đủ rõ để xác minh riêng doanh nghiệp.
- `cty_032`, `cty_115`: trạng thái `manual`, tọa độ theo centroid ranh giới khu đất; không diễn giải là tọa độ cổng nhà máy.

Không có nguồn tọa độ chính xác cấp số nhà/cổng cơ sở mới được cung cấp trong bộ hồ sơ hiện tại. Vì vậy báo cáo ghi nhận hạn chế thay vì đoán tọa độ hoặc thay điểm không có căn cứ.

## 6. Kiểm tra schema

Đã chạy trong bản làm việc từ dữ liệu trong ZIP:

```powershell
python scripts/check_data.py --partial
```

Kết quả:

```text
province.geojson: 1 feature -> OK
wards.geojson: 104 feature -> OK
roads.geojson: 85655 feature -> OK
pois.geojson: 3345 feature -> OK
companies.geojson: 113 feature -> OK
Kết quả: 0 lỗi, 83767 cảnh báo.
Dữ liệu hợp lệ theo schema.
```

Tổng 83.767 cảnh báo gồm 82.285 đối tượng đường thiếu `name`, 1 cảnh báo kích thước `roads.geojson` khoảng 19,9 MB và 1.481 PoI thiếu `name`. Đây là cảnh báo không chặn theo `check_data.py`, không phải lỗi schema. Bằng chứng log nằm trong `docs/T042_check_data_partial.log`.

## 7. Kết luận và trạng thái bàn giao

- Đã lập lớp riêng 30 điểm, bảng rà soát 30 dòng và QGIS project có layer `T042 – 30 điểm kiểm tra`.
- Đối chiếu point-in-polygon: 30/30 điểm nằm trong polygon của `ward_code` đã khai báo.
- `companies.geojson` có 113 điểm được chấp nhận, 0 `failed`; 7 hồ sơ đầu vào chưa có feature hợp lệ được giữ ngoài processed, không tự tạo tọa độ.
- Đã chạy `check_data.py --partial`: 0 lỗi schema.
- Chưa có cơ sở để tuyên bố 30/30 tọa độ là vị trí chính xác cấp cơ sở. OSM review cũ cho thấy 10 khớp cấp khu vực, 18 gần đúng, 2 chưa xác minh; mọi hạn chế được liệt kê ở bảng kiểm tra.
- Không sửa tọa độ nguồn vì tất cả điểm đều nhất quán với polygon hành chính và chưa có nguồn đủ tin cậy để đặt lại các điểm gần đúng.

**Câu mô tả ngắn gửi P5:** “Lớp doanh nghiệp có 113 điểm được chấp nhận (111 approximate – 98,23%; 2 manual – 1,77%; 0 failed). Mẫu 30 điểm được chọn từ T037 đều nằm trong polygon xã/phường theo `ward_code`; đối chiếu OSM có 10 trường hợp khớp cấp khu vực, 18 gần đúng và 2 chưa xác minh. Tọa độ approximate/centroid chỉ hỗ trợ phân tích ở cấp khu vực, không đại diện vị trí cổng hoặc nhà máy chính xác.”

---

## Nguồn nội bộ sử dụng

- `data/raw/companies/SOURCE.md`
- `data/processed/T037_30_DOANH_NGHIEP_OSM_DOI_CHIEU.md`
- `data/processed/T037_30_DOANH_NGHIEP_OSM_DOI_CHIEU.csv`
- `data/processed/companies_geocode_review.csv`
- `docs/03-du-lieu-va-schema.md`
