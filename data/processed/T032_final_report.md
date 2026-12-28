# T032 – Báo cáo kết quả dữ liệu doanh nghiệp và geocoding

**Ngày chốt dữ liệu:** 23/12/2026  
**Phạm vi:** 120 hồ sơ doanh nghiệp/chi nhánh/địa điểm cơ sở trong CSV; kết quả tọa độ được xuất sang GeoJSON.  
**Trạng thái:** Đạt mốc số lượng tối thiểu 100 features; còn 7 hồ sơ chưa có tọa độ được chấp nhận.

## 1. Kết quả tổng quan

| Chỉ tiêu | Kết quả |
|---|---:|
| Hồ sơ trong `data/raw/companies/companies.csv` | 120 |
| Số cột CSV | 17 |
| Features trong `data/processed/companies.geojson` | 113 |
| Dòng trong `data/processed/companies_geocode_review.csv` | 113 |
| `approximate` | 111 |
| `manual` | 2 |
| `exact` | 0 |
| Hồ sơ chưa có feature được chấp nhận | 7 |
| Điểm nằm trong polygon xã/phường được gán | 113/113 |

Bảy hồ sơ chưa có feature được chấp nhận: `cty_153`, `cty_154`, `cty_155`, `cty_161`, `cty_162`, `cty_165`, `cty_166`. Các hồ sơ này vẫn được giữ trong `companies.csv`; không tạo tọa độ thay thế khi chưa có bằng chứng phù hợp.

## 2. Nguồn dữ liệu doanh nghiệp

CSV hiện hành gồm 120 bản ghi, giữ nguyên cấu trúc 17 cột. Phân bố theo nhóm mô tả nguồn trong cột `source`:

| Nhóm nguồn | Số bản ghi | Ghi chú |
|---|---:|---|
| CSDL doanh nghiệp tỉnh Hưng Yên – nguồn cung cấp từ Phòng ĐKKD | 10 | Danh sách địa phương; cần xem URL và ghi chú từng dòng. |
| Thư viện Pháp luật – tra cứu mã số thuế | 20 | Nguồn danh bạ thứ cấp, không thay thế xác nhận từ cơ quan đăng ký. |
| Ban Quản lý các KCN tỉnh Hưng Yên – danh sách dự án/doanh nghiệp kèm văn bản ngày 12/01/2026 | 54 | Địa điểm dự án/cơ sở trong phụ lục, không mặc nhiên là trụ sở đăng ký. |
| Ban Quản lý các KCN / hồ sơ doanh nghiệp hoặc địa điểm nhà máy công khai | 22 | Có đối chiếu nguồn địa điểm theo từng hồ sơ. |
| Ban Quản lý các KCN – danh sách dự án/doanh nghiệp, đối chiếu bổ sung nguồn địa điểm cơ sở công khai | 14 | Ghi nhận địa điểm cơ sở theo thông tin nguồn; cần phân biệt với địa chỉ pháp lý. |
| **Tổng** | **120** | |

Danh sách có thể bao gồm doanh nghiệp, chi nhánh và địa điểm nhà máy/dự án. Không diễn giải 120 bản ghi là 120 pháp nhân đang hoạt động đã được xác minh đầy đủ. Nguồn chi tiết, MST, ngành nghề và ghi chú tình trạng pháp lý (nếu có) nằm trong các cột của từng dòng CSV.

## 3. Nguồn và phương pháp tọa độ

Theo `companies_geocode_review.csv`:

| Provider | Số bản ghi |
|---|---:|
| `wemap_v2` | 100 |
| `documented_fallback` | 13 |
| **Tổng** | **113** |

Các phương pháp/độ chính xác được ghi trong review:

| Method / precision | Số lượng | Diễn giải |
|---|---:|---|
| `wemap_v2_nominatim_geocoding` | 100 | Kết quả WeMap; phần lớn ở mức địa danh/khu vực, không khẳng định chính xác tới cổng hoặc nhà xưởng. |
| `ward_polygon_representative_point` | 8 | Điểm đại diện polygon xã/phường; chỉ đại diện địa bàn hành chính. |
| `official_gazetteer_place_point` | 2 | Điểm địa danh theo gazetteer; không mặc nhiên là vị trí doanh nghiệp. |
| `osm_named_road_segment_midpoint` | 1 | Trung điểm đoạn đường có tên; không phải vị trí cơ sở. |
| `documented_site_boundary_centroid` | 2 | Tâm đa giác ranh giới khu đất có tài liệu, gồm `cty_032` và `cty_115`; không phải cổng vào. |

Không có điểm nào được gắn `exact`, vì bằng chứng hiện có chưa đủ để xác nhận tọa độ chính xác của cổng vào hoặc công trình doanh nghiệp.

## 4. Chất lượng và giới hạn sử dụng tọa độ

- `point_inside_current_ward = True` cho cả 113 features. Điều này xác nhận điểm nằm trong polygon hành chính được gán, không chứng minh điểm nằm đúng khu đất hoặc trụ sở doanh nghiệp.
- Có **11 nhóm tọa độ trùng**, bao gồm **80/113 features**. Một số điểm là tham chiếu chung ở cấp khu công nghiệp, địa bàn, địa danh hoặc điểm đại diện; không được diễn giải là 80 vị trí cơ sở độc lập.
- `approximate` không đồng nghĩa với vị trí trụ sở/nhà máy đã xác minh. Khi phân tích, cần phân biệt điểm địa bàn/KCN/đường/POI với vị trí cơ sở có tài liệu ranh giới.
- Không dùng các điểm tham chiếu chung để tính khoảng cách chính xác tới cổng doanh nghiệp, nearest-neighbour hoặc routing đến cơ sở.
- Hai điểm `manual` (`cty_032`, `cty_115`) là centroid của đa giác khu đất từ tài liệu; phù hợp để đại diện khu đất ở cấp site parcel, không phải vị trí cổng hoặc tâm nhà xưởng.
- Bảy hồ sơ chưa có tọa độ vẫn được giữ trong CSV và không được tự tạo tọa độ để đủ số lượng.

## 5. Kiểm tra dữ liệu

Đã kiểm tra bằng:

```powershell
python scripts/check_data.py --partial
```

Kết quả trên snapshot có 113 features: `companies.geojson` hợp lệ theo schema; **0 lỗi**. Tổng 83.767 cảnh báo trong lần kiểm tra thuộc các lớp khác, chủ yếu:

- `roads.geojson`: 82.281 cảnh báo thiếu `name`; dung lượng khoảng 19,9 MB.
- `pois.geojson`: 1.476 cảnh báo thiếu `name`.

Các cảnh báo roads/POI không phải lỗi schema của lớp companies. Khi cập nhật lại dữ liệu, nên chạy lại lệnh kiểm tra để xác nhận trạng thái mới nhất trên máy.

## 6. Các file hiện hành liên quan đến T032

Báo cáo này chỉ tham chiếu các file dữ liệu/code chính còn được giữ trong project; không phụ thuộc vào các ZIP, backup, manifest hoặc file audit trung gian đã dọn:

- `data/raw/companies/companies.csv` – 120 hồ sơ đầu vào, 17 cột.
- `data/raw/companies/SOURCE.md` – mô tả nguồn và phương pháp dữ liệu doanh nghiệp.
- `data/raw/companies/geocode_cache.json` – cache geocoding và provenance.
- `data/processed/companies.geojson` – 113 Point features.
- `data/processed/companies_geocode_review.csv` – review 113 features.
- `data/processed/wards.geojson` – polygon xã/phường dùng kiểm tra không gian.
- `scripts/geocode_companies.py` – quy trình geocoding.
- `scripts/check_data.py` – kiểm tra schema/lớp dữ liệu.
- `data/processed/T032_final_report.md` – báo cáo này.

## 7. Kết luận

T032 đạt mốc số lượng tối thiểu về đầu ra bản đồ với **113 Point features**, từ 120 hồ sơ CSV. Dữ liệu có 111 approximate và 2 manual; chưa có exact. Cả 113 điểm nằm trong polygon xã/phường được gán và lớp GeoJSON qua kiểm tra schema với 0 lỗi. Tuy nhiên, số lượng features không đồng nghĩa với 113 vị trí nhà máy/trụ sở độc lập đã xác minh: 11 nhóm tọa độ trùng bao gồm 80 features, và 7 hồ sơ chưa được định vị. Các giới hạn này cần được giữ rõ khi bàn giao và khi sử dụng dữ liệu cho phân tích không gian.
