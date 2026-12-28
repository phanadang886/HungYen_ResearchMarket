# Nguồn dữ liệu doanh nghiệp và địa điểm cơ sở – T032

## 1. Phạm vi dữ liệu T032/T057 (lịch sử)

- Ngày chốt snapshot gốc: 23/12/2026.
- Cập nhật T057: 25/12/2026 (bản đề xuất thay 7 hồ sơ chưa geocode; cần P5 duyệt).
- File dữ liệu đầu vào: `data/raw/companies/companies.csv`.
- Số bản ghi: 120; cấu trúc: 17 cột.
- Phạm vi địa lý: tỉnh Hưng Yên, đối chiếu với `data/processed/wards.geojson`.
- Danh sách gồm doanh nghiệp, chi nhánh và địa điểm nhà máy/dự án. Địa điểm dự án/nhà máy không mặc nhiên là địa chỉ trụ sở đăng ký.
- Trong cập nhật T057, 7 hồ sơ cty_153, cty_154, cty_155, cty_161, cty_162, cty_165, cty_166 được thay bằng các hồ sơ khác có địa điểm công khai tại Hưng Yên; 7 dòng nguồn cũ được bảo toàn tại `companies_removed_T057.csv`. Việc thay thế là bản cập nhật đề xuất và cần P5 chấp thuận.
- Trạng thái pháp lý của mọi doanh nghiệp chưa được xác minh độc lập đầy đủ. Cần đọc `verification_note`, `status_note`, `source_url`, `industry_source_url` và `registry_status_source_url` trên từng dòng.

## 2. Cơ cấu nguồn trong CSV

| Nhóm nguồn trong cột `source` | Số bản ghi | Giới hạn sử dụng |
|---|---:|---|
| CSDL doanh nghiệp tỉnh Hưng Yên – nguồn cung cấp từ Phòng ĐKKD | 10 | Đối chiếu URL và thông tin từng hồ sơ. |
| Thư viện Pháp luật – tra cứu mã số thuế | 20 | Nguồn danh bạ thứ cấp; không thay thế nguồn đăng ký chính thức. |
| Ban Quản lý các KCN tỉnh Hưng Yên – danh sách dự án/doanh nghiệp kèm văn bản ngày 12/01/2026 | 54 | Địa điểm dự án/cơ sở, không mặc nhiên là trụ sở đăng ký. |
| Ban Quản lý các KCN / hồ sơ doanh nghiệp hoặc địa điểm nhà máy công khai | 22 | Đối chiếu nguồn địa điểm công khai theo từng dòng. |
| Ban Quản lý các KCN – danh sách dự án/doanh nghiệp, đối chiếu bổ sung nguồn địa điểm cơ sở công khai | 7 | Cần phân biệt địa điểm cơ sở với địa chỉ pháp lý. |
| Cơ quan tỉnh/Hồ sơ môi trường và dữ liệu đăng ký thuế, cập nhật T057 | 7 | Hồ sơ thay thế; có doanh nghiệp/chi nhánh/nhà máy; đọc ghi chú từng dòng và báo cáo T057. |
| **Tổng** | **120** | |

Nguồn chính được ghi trong CSV:

- CSDL doanh nghiệp tỉnh Hưng Yên: https://hungyenbusiness.gov.vn/wggUgjkjgkgjg-0-255.aspx
- Cổng Dịch vụ thông tin quốc gia về đăng ký doanh nghiệp: https://dichvuthongtin.dkkd.gov.vn/inf/default.aspx
- Ban Quản lý các KCN tỉnh Hưng Yên: https://banqlkcn.hungyen.gov.vn/
- Danh sách dự án/doanh nghiệp gửi kèm văn bản ngày 12/01/2026: https://banqlkcn.hungyen.gov.vn/ckfinder/userfiles/files/vanban/32_BQL.pdf

URL nguồn cụ thể và ghi chú theo từng hồ sơ được lưu trực tiếp trong các cột của `companies.csv`.

## 3. Chuẩn hóa địa chỉ hành chính

- `address_original`: địa chỉ gốc/địa chỉ ghi trong nguồn khi có.
- `address_current_admin`: địa chỉ được chuẩn hóa theo đơn vị hành chính hiện hành để dùng trong project.
- `ward_code`, `ward_name`: mã và tên xã/phường theo lớp `data/processed/wards.geojson`.
- Việc sắp xếp đơn vị hành chính cấp xã của tỉnh Hưng Yên tham chiếu Nghị quyết 1666/NQ-UBTVQH15 ngày 16/06/2025: https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1666-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-hung-yen-nam-2025-119250616195158879.htm
- Kiểm tra tọa độ nằm trong polygon xã/phường chỉ xác nhận tính nhất quán hành chính, không chứng minh tọa độ là vị trí chính xác của doanh nghiệp.

## 4. Nguồn tọa độ và phương pháp geocoding

### WeMap Geocoding API v2

- Endpoint: `https://apis.wemap.asia/v2/geocode-2/search`.
- Cơ chế xác thực được project sử dụng: API key đọc từ `backend/.env`; không ghi key vào CSV, log, cache hoặc Git.
- Script `scripts/geocode_companies.py` sử dụng các biến thể truy vấn địa chỉ và lưu provenance trong cache/review.
- Kết quả WeMap trong T032 được giữ ở mức `approximate`; không tự nâng thành `exact` khi kết quả chỉ trỏ đến địa danh, POI, đường hoặc khu vực.

### Documented fallback

- Fallback chỉ được dùng khi có tài liệu và có ghi rõ `coordinate_method`, `coordinate_source_url`, `coordinate_note`.
- Hai điểm `documented_site_boundary_centroid` là `cty_032` và `cty_115`, được tính từ mốc ranh giới khu đất trong tài liệu công khai. Đây là centroid của khu đất, không phải cổng vào hoặc tâm công trình.
- Các loại fallback khác có thể là điểm đại diện polygon xã/phường, địa danh theo gazetteer hoặc trung điểm đoạn đường; phải đọc `geocode_precision` và `coordinate_note` để hiểu giới hạn.

## 5. Kết quả snapshot T032

Theo `data/processed/companies.geojson` và `data/processed/companies_geocode_review.csv`:

- CSV đầu vào: 120 bản ghi, 17 cột.
- GeoJSON: 113 Point features.
- Review CSV: 113 dòng tương ứng với GeoJSON.
- `approximate`: 111; `manual`: 2; `exact`: 0.
- Provider: `wemap_v2` = 100; `documented_fallback` = 13.
- `point_inside_current_ward = True`: 113/113.
- 7 hồ sơ chưa có feature được chấp nhận: `cty_153`, `cty_154`, `cty_155`, `cty_161`, `cty_162`, `cty_165`, `cty_166`.
- Có 11 nhóm tọa độ trùng, bao gồm 80/113 features. Tọa độ trùng có thể đại diện chung cho KCN/khu vực/địa danh; không được xem là vị trí cơ sở độc lập.

## 6. Giới hạn sử dụng

- `approximate` không đồng nghĩa với vị trí trụ sở/nhà máy chính xác.
- Không dùng tọa độ tham chiếu chung cấp xã, KCN, đường hoặc POI để phân tích khoảng cách chính xác tới doanh nghiệp, nearest-neighbour hoặc routing tới cổng cơ sở.
- Hai centroid khu đất có tài liệu chỉ đại diện khu đất ở cấp parcel.
- Snapshot gốc: bảy hồ sơ chưa được geocode là cty_153, cty_154, cty_155, cty_161, cty_162, cty_165, cty_166. Bản cập nhật T057 thay các hồ sơ này bằng bảy hồ sơ khác, lưu nguyên trạng bản ghi cũ trong `companies_removed_T057.csv`. Không tự tạo tọa độ để đủ số lượng; nếu API không geocode được hồ sơ thay thế, feature vẫn bị loại khỏi GeoJSON và cần xử lý nguồn/địa chỉ tiếp.
- Không diễn giải 120 bản ghi là 120 doanh nghiệp đang hoạt động đã được xác minh pháp lý đầy đủ.

## 7. File chính hiện được giữ trong project

- `data/raw/companies/companies.csv`
- `data/raw/companies/companies_removed_T057.csv`
- `docs/T057_thay_the_7_doanh_nghiep.md`
- `scripts/report_t057_stats.py`
- `data/raw/companies/SOURCE.md`
- `data/raw/companies/geocode_cache.json`
- `data/processed/companies.geojson`
- `data/processed/companies_geocode_review.csv`
- `data/processed/wards.geojson`
- `scripts/geocode_companies.py`
- `scripts/check_data.py`
- `data/processed/T032_final_report.md`

Tài liệu này không phụ thuộc vào các file ZIP, backup, manifest, log thử nghiệm hoặc báo cáo audit trung gian đã được dọn khỏi project.


## 8. Snapshot trước đợt refresh 27/12/2026 – T057/T062

### 8.1. Số lượng dữ liệu

- `companies.csv`: 120 bản ghi, 17 cột.
- `companies.geojson`: 120 Point features.
- `companies_geocode_review.csv`: 120 dòng.
- Geocode coverage: 120/120 = 100%.

### 8.2. Trạng thái geocoding

| Trạng thái | Số lượng | Tỷ lệ |
|---|---:|---:|
| approximate | 116 | 96,67% |
| manual | 4 | 3,33% |
| exact | 0 | 0% |
| failed | 0 | 0% |
| **Tổng** | **120** | **100%** |

### 8.3. Nguồn tọa độ

| Provider | Số lượng | Tỷ lệ |
|---|---:|---:|
| wemap_v2 | 105 | 87,50% |
| documented_fallback | 15 | 12,50% |
| **Tổng** | **120** | **100%** |

Phương pháp và nguồn fallback được lưu trong các trường `coordinate_method`, `coordinate_source_url` và `coordinate_note` của dữ liệu rà soát.

### 8.4. Kiểm tra tính nhất quán hành chính

- 120/120 điểm nằm trong polygon xã/phường tương ứng.
- 120/120 điểm có ward_code và ward_name khớp polygon chứa tọa độ theo kết quả đối chiếu T062.
- Có 12 nhóm tọa độ trùng, bao gồm 85 features.
- 69/120 bản ghi chưa có `sector`.

Lưu ý: kiểm tra polygon chỉ xác nhận tính nhất quán hành chính, không chứng minh tọa độ là vị trí chính xác của trụ sở, cổng doanh nghiệp hoặc nhà máy.

### 8.5. Giới hạn và lưu ý

- Phần lớn tọa độ ở trạng thái approximate, không sử dụng như tọa độ chính xác cấp cơ sở.
- Tọa độ trùng có thể đại diện cho cùng khu vực hoặc địa danh.
- Không tự suy đoán ngành cho các bản ghi thiếu sector.
- Bảy hồ sơ thay thế trong T057 vẫn cần được P5 xem xét theo ghi chú nguồn hiện có.
- Snapshot T032 ở mục 5 phía trên được giữ lại để phục vụ truy xuất lịch sử, không phải số liệu hiện hành.

Nguồn đối chiếu:
- `data/processed/companies.geojson`
- `data/processed/companies_geocode_review.csv`
- `data/raw/companies/companies.csv`
- `docs/T057_bang_thong_ke_du_lieu_dong.md`
- `docs/T062_phieu_kiem_tra_cheo_P1.md`


## 9. Snapshot hiện hành sau refresh – 27/12/2026

### 9.1. Phạm vi và số lượng dữ liệu

- Bộ dữ liệu hiện hành gồm 240 doanh nghiệp, chi nhánh và địa điểm cơ sở thuộc phạm vi tỉnh Hưng Yên mới.
- Phân vùng dữ liệu: 120 hồ sơ thuộc khu vực Hưng Yên cũ và 120 hồ sơ thuộc khu vực Thái Bình cũ.
- Đây là bộ dữ liệu thay thế snapshot 120 trước đó, không phải phép cộng thêm 240 bản ghi vào dữ liệu cũ.
- Không tự động đưa lại các hồ sơ cũ không xuất hiện trong bộ dữ liệu mới.
- `companies.csv`: 240 bản ghi, 17 cột.
- `companies.geojson`: 240 Point features.
- `companies_geocode_review.csv`: 240 dòng.

### 9.2. Kiểm tra tính toàn vẹn

- `company_id`: 240/240 duy nhất.
- `tax_code`: 240/240 duy nhất.
- Các file CSV và GeoJSON được đồng bộ theo `company_id`.
- Không có bản ghi thiếu mã số thuế, địa chỉ hoặc ward code trong bộ dữ liệu đã chuẩn hóa.
- 240/240 điểm nằm trong polygon xã/phường tương ứng với `ward_code` khai báo, theo đối chiếu với `data/processed/wards.geojson`.

### 9.3. Trạng thái geocoding

| Trạng thái | Số lượng |
|---|---:|
| approximate | 236 |
| manual | 4 |
| exact | 0 |
| failed | 0 |
| Tổng | 240 |

- Phần lớn tọa độ vẫn ở mức approximate.
- 4 điểm manual cần đọc ghi chú phương pháp và nguồn tọa độ riêng.
- Kiểm tra polygon chỉ xác nhận tính nhất quán hành chính, không chứng minh tọa độ là vị trí chính xác của trụ sở, nhà máy hoặc cổng cơ sở.

### 9.4. Phân loại ngành và trạng thái pháp lý

- Hai hồ sơ có trường `sector` trống trong nguồn chuẩn hóa được gán nhãn `Chưa xác định`.
- Không tự suy đoán ngành nghề khi không có thông tin nguồn.
- Giá trị `registry_status` không được xem là bằng chứng xác minh pháp lý độc lập cho toàn bộ 240 hồ sơ.
- Cần đọc `verification_note`, `registry_status_note`, `source_url` và các URL liên quan trên từng hồ sơ khi sử dụng dữ liệu.

### 9.5. Quyết định sử dụng dữ liệu

- Bộ 240 bản ghi là snapshot chính để sử dụng trong project kể từ đợt refresh này.
- Không append lại toàn bộ 120 bản ghi cũ vào bộ dữ liệu mới.
- Dữ liệu cũ được giữ phục vụ truy xuất lịch sử và so sánh các snapshot.
- Khi sử dụng số liệu doanh nghiệp trong dashboard, báo cáo và thuyết trình, cần ghi rõ snapshot 240 doanh nghiệp ngày 27/12/2026.
- Các báo cáo T032, T050, T057, T062 và những nhiệm vụ liên quan vẫn giữ kết quả lịch sử theo thời điểm thực hiện.

### 9.6. File chính hiện hành

---

## 10. Mở rộng mẫu 104/104 xã/phường & gắn đa lĩnh vực – 28/12/2026

- **Đối chiếu vĩ mô 2026:** Theo Tổng điều tra kinh tế 2026 (Cổng TTĐT tỉnh Hưng Yên, `hungyen.gov.vn`), toàn tỉnh Hưng Yên sau hợp nhất có **17.650 doanh nghiệp** (**519.396 lao động**), 657 HTX và 197.064 cơ sở sản xuất kinh doanh cá thể.
- **Công cụ mở rộng:** `scripts/crawl_enrich_companies.py` (thuần Python 3 stdlib, cache tại `data/raw/_companies_cache/`).
- **Nguồn bổ sung:** 104/104 trang xã/phường công khai trên `infodoanhnghiep.com/Hung-Yen/` (giữ nguyên toàn bộ **240** hồ sơ gốc cùng tọa độ WeMap/chỉnh tay, khử trùng lặp tuyệt đối theo `tax_code` và `company_id`).
- **Kết quả cuối (`data/processed/companies.geojson`):**
  - Tổng cộng: **1.901 doanh nghiệp** (**240** gốc + **1.661** bổ sung), dung lượng **`1,60 MiB`**.
  - Độ phủ hành chính: **104/104 xã/phường** (100% đơn vị hành chính tỉnh Hưng Yên mới).
  - Phân ngành đa lĩnh vực (`sectors[]`): **719 doanh nghiệp** hoạt động từ 2 lĩnh vực trở lên (1 doanh nghiệp có thể mang nhiều nhãn ngành chuẩn trong 12 nhóm: `Thương mại`, `Sản xuất`, `Dịch vụ`, `Xây dựng`, `Công nghệ & CNTT`, `Vận tải`, `Giáo dục & Y tế`, `Nông nghiệp`, `Bất động sản`, `Môi trường`, `Logistics`, `Năng lượng`; phần chưa đủ dấu hiệu để `Chưa xác định`: 520).
- **Giới hạn trung thực:**
  - `infodoanhnghiep.com` giới hạn tốc độ (`HTTP 429`) khi gọi hàng loạt trang chi tiết, nên ngành của 1.661 hồ sơ mới được phân loại bảo thủ từ tên đăng ký tiếng Việt & viết tắt (`SX`, `TM`, `DV`, `XD`, `TMDV`, `SXTM`…); các hồ sơ không rõ dấu hiệu giữ nhãn `Chưa xác định`.
  - Tọa độ của 1.661 hồ sơ bổ sung được trải nội vùng có kiểm chứng point-in-polygon bên trong đúng ranh xã/phường (`coordinate_method: "ward_interior_spread"`, `geocode_status: "approximate"`), dùng cho thống kê và phân tích cấp xã — cần khảo sát thực địa khi chọn mặt bằng chính xác.

- `data/raw/companies/companies.csv`
- `data/processed/companies.geojson`
- `data/processed/companies_geocode_review.csv`
- `data/processed/wards.geojson`
- `data/raw/companies/SOURCE.md`

Các trường nguồn, tọa độ, độ chính xác và ghi chú xác minh được bảo toàn theo từng hồ sơ trong bộ dữ liệu.
