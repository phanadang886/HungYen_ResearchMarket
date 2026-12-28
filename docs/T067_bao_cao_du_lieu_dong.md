# T067 – Báo cáo tổng hợp dữ liệu động

**Người phụ trách:** P2 – Cường\
**Ngày kiểm tra:** 25/12/2026\
**Phạm vi:** `roads.geojson`, `pois.geojson`, `companies.geojson` và kiểm tra schema toàn bộ dữ liệu processed\
**Tài liệu liên quan:** T047, T052, T057 và phiếu kiểm tra chéo T062

## 1. Mục tiêu

Tổng hợp snapshot hiện hành của ba lớp dữ liệu động phục vụ dự án nghiên cứu thị trường tỉnh Hưng Yên; cập nhật tỷ lệ geocoding doanh nghiệp; ghi nhận hạn chế dữ liệu; chuẩn bị nội dung Q&A và xác nhận kết quả kiểm tra schema.

Báo cáo này bổ sung cho các báo cáo T047/T052/T057, không thay thế lịch sử các snapshot trước đó.

## 2. Kết quả kiểm tra schema

Đã chạy tại thư mục gốc dự án:

```powershell
python scripts/check_data.py --partial
```

Kết quả terminal ngày 25/12/2026:

| File | Số feature | Kết quả |
|---|---:|---|
| `province.geojson` | 1 | OK |
| `wards.geojson` | 104 | OK |
| `roads.geojson` | 85.655 | OK |
| `pois.geojson` | 3.345 | OK |
| `companies.geojson` | 120 | OK |

**Tổng kết:** 0 lỗi, 83.767 cảnh báo. Dữ liệu hợp lệ theo schema của script kiểm tra.

Cơ cấu cảnh báo được đọc từ output:

- Roads: 82.285 đối tượng thiếu `name` và 1 cảnh báo dung lượng file khoảng 19,9 MB.
- PoI: 1.481 đối tượng thiếu `name`.
- Companies: không có cảnh báo schema trong output lần chạy này.

Các cảnh báo thiếu tên là vấn đề về độ đầy đủ thuộc tính, không phải lỗi schema. Không tự tạo tên hoặc xóa đối tượng chỉ để làm giảm số cảnh báo. Log chạy được lưu cục bộ tại `docs/T067_check_data_partial.log`; quy tắc `.gitignore` hiện bỏ qua `*.log`, giống log T042, nên log không được đưa vào Git trong báo cáo này.

## 3. Dữ liệu đường giao thông – Roads

**File:** `data/processed/roads.geojson`\
**Nguồn:** OpenStreetMap (OSM), truy vấn qua Overpass API.

| Chỉ tiêu | Số lượng | Tỷ lệ |
|---|---:|---:|
| Tổng tuyến | 85.655 | 100% |
| `is_alley = true` | 78.513 | 91,66% |
| `is_alley = false` | 7.142 | 8,34% |
| Thiếu tên (`name` rỗng) | 82.285 | 96,07% |

Dữ liệu có 85.543 `LineString` và 112 `MultiLineString`. Kích thước file khoảng 19,9 MB.

**Phương pháp:** truy vấn các đối tượng có tag `highway`; chia khu vực thành các ô không gian; khử trùng lặp theo loại đối tượng và OSM ID; lọc theo ranh giới tỉnh; chuẩn hóa và xuất GeoJSON theo schema dự án.

**Hạn chế:** nhiều đối tượng OSM không có tag `name`; độ phủ và mức độ chi tiết phụ thuộc đóng góp cộng đồng. Dung lượng file có thể ảnh hưởng thời gian tải/hiển thị. Không tự simplify thêm khi chưa có phương án và xác nhận của nhóm để tránh làm thay đổi hình học cần dùng.

## 4. Dữ liệu địa điểm quan tâm – PoI

**File:** `data/processed/pois.geojson`\
**Nguồn:** OpenStreetMap (OSM), truy vấn qua Overpass API.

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

Có 1.481 PoI thiếu tên (`name` rỗng), tương đương 44,28%.

**Phương pháp:** thu thập node/way/relation từ các nhóm tag OSM liên quan; chuẩn hóa vị trí đại diện thành Point; khử trùng lặp; lọc trong phạm vi tỉnh; phân loại thành 8 nhóm và giữ `raw_type` để truy xuất loại OSM gốc.

**Hạn chế:** một PoI thiếu tên vẫn có thể là một đối tượng địa lý hợp lệ; dữ liệu có thể thiếu địa chỉ, trạng thái hoạt động hoặc thông tin cập nhật. Chưa coi dữ liệu OSM là kết quả xác minh thực địa.

## 5. Dữ liệu doanh nghiệp – Companies

**File đầu vào:** `data/raw/companies/companies.csv`\
**File đầu ra:** `data/processed/companies.geojson`\
**File rà soát:** `data/processed/companies_geocode_review.csv`

### 5.1. Coverage và trạng thái geocoding

| Chỉ tiêu | Kết quả |
|---|---:|
| CSV đầu vào | 120 bản ghi |
| GeoJSON đầu ra | 120 features |
| Review CSV | 120 dòng |
| Geocode coverage | 120/120 = 100% |

| Trạng thái | Số lượng | Tỷ lệ trên 120 |
|---|---:|---:|
| `approximate` | 116 | 96,67% |
| `manual` | 4 | 3,33% |
| `exact` | 0 | 0% |
| `failed` | 0 | 0% |
| **Tổng** | **120** | **100%** |

### 5.2. Nguồn tọa độ

| Provider | Số lượng | Tỷ lệ |
|---|---:|---:|
| `wemap_v2` | 105 | 87,50% |
| `documented_fallback` | 15 | 12,50% |
| **Tổng** | **120** | **100%** |

Các fallback có provenance và phương pháp được ghi trong `coordinate_method`, `coordinate_source_url`, `coordinate_note` và `geocode_precision`. Không đưa API key vào báo cáo, CSV, cache, log hoặc Git.

### 5.3. Kiểm tra nhất quán hành chính và hạn chế

Theo kết quả đối chiếu ghi trong T062, 120/120 điểm có `ward_code` và `ward_name` khớp polygon xã/phường chứa tọa độ; không có điểm nằm ngoài polygon tỉnh trong lần kiểm tra đó. Đây chỉ là xác nhận nhất quán hành chính, không chứng minh tọa độ là đúng vị trí cổng, trụ sở hoặc nhà máy.

Một số giới hạn cần công bố:

- 116/120 điểm ở trạng thái `approximate`; không được diễn giải là tọa độ chính xác cấp cơ sở.
- Có 12 nhóm tọa độ trùng, bao gồm 85 features; một tọa độ có thể đại diện cho cùng khu vực/địa danh, không nhất thiết là vị trí độc lập của từng doanh nghiệp.
- 69/120 bản ghi chưa có `sector`; không tự suy đoán ngành khi thiếu nguồn xác minh.
- Danh sách có thể gồm doanh nghiệp, chi nhánh và địa điểm nhà máy/dự án; địa điểm cơ sở không mặc nhiên là địa chỉ trụ sở đăng ký.
- T062 ghi nhận sai khác hình học giữa lớp tỉnh và các polygon xã/phường, đang cần P1 xác nhận. P2 không tự ý cắt/sửa `province.geojson` hoặc `wards.geojson` khi chưa có phản hồi và nguồn chuẩn.

## 6. Năm câu hỏi và trả lời (Q&A)

**Câu 1. Roads và PoI được lấy từ nguồn nào?**\
Roads và PoI được thu thập từ OpenStreetMap thông qua Overpass API. Roads dựa trên các đối tượng có tag `highway`; PoI dựa trên các nhóm tag địa điểm liên quan. Độ phủ phụ thuộc dữ liệu OSM do cộng đồng đóng góp.

**Câu 2. Vì sao nhiều Roads và PoI bị thiếu tên?**\
Vì nhiều đối tượng OSM không được gắn tag `name` hoặc nguồn không cung cấp tên. Script kiểm tra ghi nhận đây là cảnh báo thuộc tính; không tự bịa tên và không xóa đối tượng hợp lệ chỉ để giảm cảnh báo.

**Câu 3. Coverage geocode doanh nghiệp 100% có nghĩa là cả 120 tọa độ đều chính xác tuyệt đối không?**\
Không. Coverage 100% nghĩa là 120/120 hồ sơ có feature tọa độ. Trong đó 116 là `approximate`, 4 là `manual`, không có `exact`. Coverage phản ánh mức độ có dữ liệu tọa độ, không phải độ chính xác tuyệt đối.

**Câu 4. Điểm doanh nghiệp nằm đúng polygon xã/phường có chứng minh vị trí doanh nghiệp chính xác không?**\
Không. Kiểm tra polygon chỉ xác nhận tính nhất quán hành chính giữa tọa độ và xã/phường được gán. Nó không xác nhận số nhà, cổng vào, trụ sở hay vị trí nhà xưởng.

**Câu 5. Có thể dùng toàn bộ tọa độ doanh nghiệp để tính khoảng cách chính xác hoặc routing tới cổng nhà máy không?**\
Chưa nên. Phần lớn tọa độ ở mức approximate, có tọa độ trùng và có fallback đại diện cấp khu vực/địa danh. Muốn phân tích khoảng cách hoặc routing tới cổng cơ sở cần tọa độ được xác minh ở cấp địa điểm và ghi nhận nguồn tương ứng.

## 7. Kết luận và khuyến nghị sử dụng

Snapshot hiện tại có 85.655 tuyến Roads, 3.345 PoI và 120 điểm Companies. Lệnh `python scripts/check_data.py --partial` cho kết quả 0 lỗi và 83.767 cảnh báo; cảnh báo tập trung ở tên Roads/PoI còn trống và dung lượng Roads.

Companies đạt coverage 120/120, nhưng 96,67% là approximate và 3,33% là manual. Khi phân tích không gian, cần giữ nguyên trạng thái và độ chính xác của từng điểm; không gọi coverage 100% là accuracy 100%. Các vấn đề chồng xếp ranh giới tỉnh – xã/phường tiếp tục chờ P1 xác nhận theo T062.

## 8. Tệp và tài liệu tham chiếu

- `docs/T047_bao_cao_du_lieu_dong.md`
- `docs/T052_bao_cao_du_lieu_dong.md`
- `docs/T057_bang_thong_ke_du_lieu_dong.md`
- `docs/T057_manual_coordinate_evidence.md`
- `docs/T057_thay_the_7_doanh_nghiep.md`
- `docs/T062_phieu_kiem_tra_cheo_P1.md`
- `data/raw/roads/SOURCE.md`
- `data/raw/pois/SOURCE.md`
- `data/raw/companies/SOURCE.md`
- `data/processed/companies_geocode_review.csv`
- `scripts/check_data.py`
