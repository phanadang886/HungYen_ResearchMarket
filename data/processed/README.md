# Dữ liệu đã xử lý (`data/processed/`)

Thư mục này chứa các lớp dữ liệu không gian đã chuẩn hóa để backend/frontend sử dụng. Tên file, cấu trúc GeoJSON và các thuộc tính phải thống nhất với schema của project trong `docs/03-du-lieu-va-schema.md`.

## 1. Các lớp dữ liệu chính

| File | Nội dung | Phụ trách / nguồn |
|---|---|---|
| `province.geojson` | Ranh giới tỉnh Hưng Yên | P1 – dữ liệu hành chính |
| `wards.geojson` | Ranh giới xã/phường và các thuộc tính dân số đã join | P1 – dữ liệu hành chính |
| `roads.geojson` | Mạng lưới đường phố, đường/ngõ trong phạm vi nghiên cứu | P2 – dữ liệu đường |
| `pois.geojson` | Các điểm quan tâm (PoI) | P2 – dữ liệu PoI |
| `companies.geojson` | Các điểm doanh nghiệp/chi nhánh/địa điểm cơ sở có tọa độ được chấp nhận | P2 – dữ liệu doanh nghiệp, T032 |
| `companies_geocode_review.csv` | Bảng giải thích nguồn tọa độ, phương pháp, độ chính xác và trạng thái của từng feature trong `companies.geojson` | P2 – kiểm tra geocoding |
| `layers.json` | Danh mục lớp và metadata phục vụ frontend; được tạo/cập nhật theo workflow của project | P3 / script build |

Dữ liệu đầu vào doanh nghiệp và cache không nằm trong thư mục này:

- `data/raw/companies/companies.csv`: danh sách hồ sơ doanh nghiệp/chi nhánh/địa điểm cơ sở.
- `data/raw/companies/SOURCE.md`: mô tả nguồn, cách chuẩn hóa và giới hạn dữ liệu doanh nghiệp.
- `data/raw/companies/geocode_cache.json`: cache truy vấn và provenance geocoding; không chứa API key.

## 2. Snapshot kết quả T032

Theo lần chạy T032 gần nhất được ghi nhận ngày 23/12/2026:

| Chỉ tiêu | Kết quả |
|---|---:|
| Hồ sơ trong `companies.csv` | 120 |
| Số cột của CSV | 17 |
| Features trong `companies.geojson` | 113 |
| Dòng trong `companies_geocode_review.csv` | 113 |
| `approximate` | 111 |
| `manual` | 2 |
| `exact` | 0 |
| Hồ sơ chưa có feature được chấp nhận | 7 |

Bảy hồ sơ chưa có feature được chấp nhận: `cty_153`, `cty_154`, `cty_155`, `cty_161`, `cty_162`, `cty_165`, `cty_166`. Các hồ sơ này vẫn nằm trong `data/raw/companies/companies.csv`; không tự tạo tọa độ thay thế khi chưa có bằng chứng phù hợp.

Hai điểm `manual` là `cty_032` và `cty_115`. Chúng sử dụng centroid của đa giác ranh giới khu đất lấy từ tài liệu công khai (`documented_site_boundary_centroid`), không phải tọa độ cổng vào hoặc tâm nhà xưởng.

## 3. Cách đọc chất lượng tọa độ doanh nghiệp

Các thuộc tính quan trọng có trong `companies.geojson` và `companies_geocode_review.csv`:

- `geocode_status`: trạng thái chấp nhận của tọa độ (`approximate` hoặc `manual` trong snapshot T032; hiện không có `exact`).
- `geocode_precision`: cấp độ/độ chính xác mô tả kết quả.
- `coordinate_method`: phương pháp tạo tọa độ.
- `coordinate_source` và `coordinate_source_url`: kết quả hoặc tài liệu nguồn.
- `coordinate_note`: giải thích giới hạn và cách diễn giải tọa độ.
- `provider`: nguồn tạo tọa độ, ví dụ `wemap_v2` hoặc `documented_fallback`.
- `ward_code`, `ward_name`: xã/phường được gán theo `wards.geojson`.
- `point_inside_current_ward`: kết quả kiểm tra điểm nằm trong polygon xã/phường được gán.

**Giới hạn quan trọng:** `point_inside_current_ward = True` chỉ xác nhận điểm nằm trong polygon hành chính được gán; điều đó không chứng minh điểm là vị trí chính xác của trụ sở hoặc nhà máy. `approximate` không đồng nghĩa với địa chỉ doanh nghiệp đã được xác minh ở cấp số nhà/lô đất.

Trong snapshot T032 có 11 nhóm tọa độ trùng, bao gồm 80/113 features. Một số tọa độ là tham chiếu chung cho khu công nghiệp, địa bàn, địa danh, đường hoặc POI. Vì vậy:

- Không coi 113 features là 113 vị trí nhà máy/trụ sở độc lập đã được xác minh.
- Không dùng tọa độ tham chiếu chung để tính khoảng cách chính xác đến cổng doanh nghiệp, nearest-neighbour hoặc routing đến cơ sở.
- Khi phân tích, cần đọc `geocode_precision`, `coordinate_method` và `coordinate_note`, không chỉ nhìn longitude/latitude.

## 4. Kiểm tra dữ liệu sau khi cập nhật

Chạy từ thư mục gốc project:

```powershell
python scripts/check_data.py --partial
```

Nếu workflow bàn giao yêu cầu tạo lại manifest lớp dữ liệu, chạy tiếp:

```powershell
python scripts/build_manifest.py
```

Sau khi chạy kiểm tra, xem số lượng features và trạng thái geocoding trực tiếp từ các file hiện hành; không lấy số liệu từ log hoặc backup cũ. Các cảnh báo thiếu `name` ở `roads.geojson`/`pois.geojson` cần được đánh giá riêng, không nhầm với lỗi schema của `companies.geojson`.

## 5. Quy tắc cập nhật và quản lý file

1. Không sửa trực tiếp `companies.geojson` để thêm điểm nếu chưa có bản ghi nguồn, phương pháp và ghi chú tương ứng trong CSV/review/cache.
2. Không tự đổi `approximate` hoặc `manual` thành `exact` khi chưa có bằng chứng vị trí chính xác.
3. Không thay điểm thiếu bằng tâm xã, tâm KCN hoặc POI không liên quan chỉ để tăng số lượng features.
4. Giữ `companies.csv` là danh sách đầu vào đầy đủ; hồ sơ chưa geocode được vẫn nằm trong CSV và được ghi nhận riêng, không xóa chỉ vì thiếu tọa độ.
5. Không commit API key hoặc file bí mật như `backend/.env`.
6. Không đưa backup, ZIP trung gian, log chạy thử hoặc script import dùng một lần vào commit dữ liệu chính thức, trừ khi task yêu cầu lưu trữ các artefact đó.

## 6. Tài liệu liên quan

- `data/raw/companies/SOURCE.md`: nguồn và phương pháp dữ liệu doanh nghiệp.
- `data/processed/T032_final_report.md`: báo cáo kết quả, chất lượng và hạn chế của T032.
- `docs/03-du-lieu-va-schema.md`: định nghĩa schema dữ liệu của project.
