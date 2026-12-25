# T082 – Bảng nguồn và hạn chế dữ liệu động

- Người phụ trách: P2 – Viết Cường
- Phạm vi: Roads, PoI, Companies
- Công việc: T082
- Phụ thuộc: T077
- Ước lượng: 3,5 giờ
- Trạng thái: Bản nháp baseline; chưa xác nhận hoàn tất kiểm tra cuối sau dry run và chưa bàn giao bản cuối cho P5.
- Ngày snapshot baseline đang dùng: 25/12/2026

## 1. Mục tiêu và phạm vi

T082 thực hiện các việc sau:

1. Kiểm tra lại dữ liệu động Roads, PoI và Companies sau các bước sửa lỗi.
2. Chốt bảng nguồn dữ liệu và các hạn chế cần công bố.
3. Kiểm tra chéo lần cuối với P1 và ghi nhận kết quả/điểm còn chờ xác nhận.
4. Gửi P5 bản dữ liệu và thông tin cuối đã được xác minh.

Tài liệu này trước mắt ghi nhận nguồn, hạn chế và kết quả baseline đang có trong repo. Kết quả baseline ngày 25/12/2026 không thay thế kết quả kiểm tra sau dry run T072/T077.

## 2. Bảng tổng hợp nguồn dữ liệu động

| Lớp dữ liệu | File đầu ra | Nguồn chính | Phương pháp / công cụ | Phạm vi và cấu trúc | Giấy phép / ghi công |
|---|---|---|---|---|---|
| Roads | `data/processed/roads.geojson` | OpenStreetMap (OSM) | `scripts/fetch_osm.py`; Overpass API; truy vấn đối tượng có tag `highway`; chia 7 ô không gian; khử trùng lặp theo loại đối tượng và OSM ID; lọc theo `province.geojson` | Toàn tỉnh; 85.655 features trong snapshot 25/12/2026; LineString và MultiLineString | ODbL 1.0; ghi công © OpenStreetMap contributors; https://www.openstreetmap.org/copyright |
| PoI | `data/processed/pois.geojson` | OpenStreetMap (OSM) | `scripts/fetch_osm.py`; Overpass API; truy vấn nhóm tag `amenity`, `shop`, `tourism`, `office`, `healthcare`, `leisure`; thu thập node/way/relation; chuẩn hóa về Point; chia 7 ô và khử trùng lặp | Toàn tỉnh; 3.345 Point features; phân thành 8 nhóm `category` | ODbL 1.0; ghi công © OpenStreetMap contributors; https://www.openstreetmap.org/copyright |
| Companies | `data/processed/companies.geojson` | CSV tổng hợp từ nhiều nguồn công khai; tọa độ từ WeMap Geocoding API v2 và documented fallback có bằng chứng | `data/raw/companies/companies.csv`; `scripts/geocode_companies.py`; rà soát trong `companies_geocode_review.csv` | 120 hồ sơ đầu vào (17 cột), 120 Point features trong snapshot 25/12/2026; gồm doanh nghiệp, chi nhánh và địa điểm nhà máy/dự án | Nguồn và URL theo từng hồ sơ được lưu trong `companies.csv`; cần giữ ghi chú nguồn và provenance của tọa độ |

### 2.1. Nguồn chi tiết của Roads và PoI

- Overpass API: https://overpass-api.de/api/interpreter
- OpenStreetMap: https://www.openstreetmap.org/
- Thông tin bản quyền/ghi công: https://www.openstreetmap.org/copyright
- Metadata và quy trình: `data/raw/roads/SOURCE.md`, `data/raw/pois/SOURCE.md`.

Roads được truy vấn theo tag `highway`; PoI được truy vấn theo các nhóm tag địa điểm. Phạm vi thu thập toàn tỉnh dựa trên `data/processed/province.geojson` do P1 bàn giao. OSM phản ánh dữ liệu do cộng đồng đóng góp tại thời điểm truy vấn, không phải kết quả xác minh thực địa.

### 2.2. Nguồn chi tiết của Companies

Theo `data/raw/companies/SOURCE.md`, 120 hồ sơ hiện được tổng hợp từ các nhóm nguồn sau:

| Nhóm nguồn ghi trong CSV | Số hồ sơ | Lưu ý |
|---|---:|---|
| CSDL doanh nghiệp tỉnh Hưng Yên – nguồn cung cấp từ Phòng ĐKKD | 10 | Đối chiếu URL và thông tin từng hồ sơ. |
| Thư viện Pháp luật – tra cứu mã số thuế | 20 | Nguồn danh bạ thứ cấp, không thay thế nguồn đăng ký chính thức. |
| Ban Quản lý các KCN tỉnh Hưng Yên – danh sách dự án/doanh nghiệp kèm văn bản ngày 12/01/2026 | 54 | Có thể là địa điểm dự án/cơ sở, không mặc nhiên là trụ sở đăng ký. |
| Ban Quản lý các KCN / hồ sơ doanh nghiệp hoặc địa điểm nhà máy công khai | 22 | Đối chiếu nguồn địa điểm theo từng dòng. |
| Ban Quản lý các KCN – danh sách dự án/doanh nghiệp, có đối chiếu bổ sung nguồn địa điểm cơ sở công khai | 7 | Cần phân biệt địa điểm cơ sở với địa chỉ pháp lý. |
| Cơ quan tỉnh / hồ sơ môi trường / dữ liệu đăng ký thuế, cập nhật T057 | 7 | Đọc ghi chú và nguồn theo từng hồ sơ. |
| **Tổng** | **120** | |

Một số URL nguồn được ghi trong `companies.csv` và `SOURCE.md`:

- CSDL doanh nghiệp tỉnh Hưng Yên: https://hungyenbusiness.gov.vn/wggUgjkjgkgjg-0-255.aspx
- Cổng Dịch vụ thông tin quốc gia về đăng ký doanh nghiệp: https://dichvuthongtin.dkkd.gov.vn/inf/default.aspx
- Ban Quản lý các KCN tỉnh Hưng Yên: https://banqlkcn.hungyen.gov.vn/
- Danh sách dự án/doanh nghiệp kèm văn bản ngày 12/01/2026: https://banqlkcn.hungyen.gov.vn/ckfinder/userfiles/files/vanban/32_BQL.pdf
- WeMap Geocoding API v2: https://apis.wemap.asia/v2/geocode-2/search

API key WeMap chỉ được đọc từ cấu hình môi trường; không ghi key vào tài liệu, CSV, cache, log hoặc Git.

## 3. Snapshot dữ liệu động – baseline ngày 25/12/2026

Các số liệu dưới đây được tổng hợp từ `docs/T067_bao_cao_du_lieu_dong.md`, các file `SOURCE.md` và kết quả chạy `check_data.py --partial` do người phụ trách cung cấp ngày 25/12/2026.

### 3.1. Roads

| Chỉ tiêu | Giá trị baseline |
|---|---:|
| Tổng số features | 85.655 |
| LineString | 85.543 |
| MultiLineString | 112 |
| `is_alley = true` | 78.513 (91,66%) |
| `is_alley = false` | 7.142 (8,34%) |
| Thiếu `name` | 82.285 (96,07%) |
| Dung lượng file | Khoảng 19,9 MB |

### 3.2. PoI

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

Có 1.481/3.345 PoI thiếu `name` (44,28%).

### 3.3. Companies

| Chỉ tiêu | Số lượng | Tỷ lệ / ghi chú |
|---|---:|---|
| CSV đầu vào | 120 | 17 cột |
| GeoJSON đầu ra | 120 | Point features |
| Geocode coverage | 120/120 | 100% hồ sơ có feature tọa độ |
| `approximate` | 116 | 96,67% |
| `manual` | 4 | 3,33% |
| `exact` | 0 | 0% |
| `failed` | 0 | 0% |
| `wemap_v2` | 105 | 87,50% nguồn tọa độ |
| `documented_fallback` | 15 | 12,50% nguồn tọa độ |
| Nhóm tọa độ trùng | 12 nhóm | Bao gồm 85/120 features |
| Thiếu `sector` | 69/120 | Không tự suy đoán ngành khi chưa có nguồn |

Coverage 100% chỉ biểu thị 120/120 hồ sơ có feature tọa độ; không đồng nghĩa accuracy 100%. Có 7 hồ sơ thay thế trong cập nhật T057 được ghi là bản đề xuất cần P5 xem xét/duyệt theo `data/raw/companies/SOURCE.md`.

## 4. Kết quả kiểm tra schema baseline ngày 25/12/2026

Đã chạy tại thư mục gốc repo:

```powershell
python scripts/check_data.py --partial
```

Kết quả:

| File | Số features | Kết quả |
|---|---:|---|
| `province.geojson` | 1 | OK |
| `wards.geojson` | 104 | OK |
| `roads.geojson` | 85.655 | OK, có cảnh báo |
| `pois.geojson` | 3.345 | OK, có cảnh báo |
| `companies.geojson` | 120 | OK |
| **Tổng** | | **0 lỗi, 83.767 cảnh báo** |

Cơ cấu cảnh báo theo output terminal:

| Loại cảnh báo | Số lượng |
|---|---:|
| Roads thiếu `name` | 82.285 |
| Roads dung lượng khoảng 19,9 MB | 1 |
| PoI thiếu `name` | 1.481 |
| **Tổng** | **83.767** |

Kết luận của script: **Dữ liệu hợp lệ theo schema.** Các cảnh báo thiếu tên là hạn chế về độ đầy đủ thuộc tính, không phải lỗi schema. Không tự tạo tên, xóa feature hoặc simplify thêm Roads chỉ để giảm cảnh báo khi chưa có bằng chứng và đánh giá tác động.

**Lưu ý:** Đây là kết quả baseline được chạy ngày 25/12/2026. Cần chạy lại sau khi hoàn tất các bước T072/T077 và mọi sửa lỗi có căn cứ; không dùng baseline này thay cho kết quả kiểm tra cuối T082.

## 5. Hạn chế dữ liệu cần công bố

### 5.1. Roads

- 82.285/85.655 đối tượng thiếu `name`; nhiều đối tượng OSM không có tag tên.
- Mức độ đầy đủ và chi tiết phụ thuộc đóng góp cộng đồng OSM theo từng khu vực.
- File khoảng 19,9 MB, có thể ảnh hưởng thời gian tải/hiển thị.
- Chưa xác minh thực địa. Không tự suy diễn tên đường hoặc simplify thêm nếu chưa đánh giá ảnh hưởng hình học.

### 5.2. PoI

- 1.481/3.345 đối tượng thiếu `name`; có thể vẫn là đối tượng hợp lệ khi nguồn OSM không cung cấp tên.
- Có thể thiếu địa chỉ hoặc trạng thái hoạt động; dữ liệu chưa được xác minh thực địa.
- Category là nhóm chuẩn hóa của dự án; giữ `raw_type` để truy xuất loại OSM gốc.

### 5.3. Companies

- 116/120 tọa độ là `approximate`; 4/120 là `manual`, không có kết quả `exact` trong snapshot T067.
- Tọa độ trùng có thể đại diện một khu vực, KCN hoặc địa danh chung, không phải điểm cơ sở độc lập.
- 69/120 bản ghi chưa có `sector`; không tự điền ngành khi chưa có nguồn.
- Danh sách có thể gồm doanh nghiệp, chi nhánh và vị trí nhà máy/dự án; địa chỉ cơ sở không mặc nhiên là địa chỉ trụ sở đăng ký.
- Trạng thái pháp lý của tất cả hồ sơ chưa được xác minh độc lập đầy đủ; cần xem `verification_note`, `status_note` và URL nguồn theo từng dòng.
- Kiểm tra điểm nằm trong polygon xã/phường chỉ xác nhận tính nhất quán hành chính, không chứng minh tọa độ đúng số nhà, cổng vào, trụ sở hoặc vị trí nhà máy.

## 6. Kiểm tra chéo với P1 – căn cứ T062

Tài liệu `docs/T062_phieu_kiem_tra_cheo_P1.md` ghi nhận:

- `wards.geojson`: 104 features; 104/104 mã duy nhất; tên không rỗng; dữ liệu dân số có đủ theo lần kiểm tra T062.
- Bảng thống kê P1 và `wards.geojson` khớp 104/104 bản ghi về các trường đã đối chiếu nội bộ.
- 5/5 xã/phường mẫu khớp giữa GeoJSON và bảng thống kê P1.
- 120/120 điểm Companies nằm trong polygon xã/phường tương ứng và có `ward_code`, `ward_name` khớp polygon chứa tọa độ tại thời điểm T062.
- Tuy nhiên, có 44/104 polygon xã/phường có phần diện tích nằm ngoài polygon tỉnh lớn hơn ngưỡng 0,001 km². T062 ghi tổng phần ngoài cộng theo từng polygon là 55,138 km²; diện tích trong tỉnh chưa được phủ bởi hợp 104 xã/phường là 29,865 km².

**Đánh giá:** Đây là sai khác hình học giữa hai lớp trong snapshot T062; chưa đủ căn cứ kết luận dữ liệu P1 sai. T062 đề nghị P1 xác nhận hai lớp có cùng bộ nguồn/phiên bản và mốc hành chính hay không, đồng thời kiểm tra các polygon sai khác lớn. T062 cũng ghi rõ chưa có raw/cache gốc để đối chiếu độc lập 5 mẫu với nguồn API ban đầu.

**Việc cần chốt trong T082:**

| Việc cần xác nhận với P1 | Trạng thái | Bằng chứng / phản hồi |
|---|---|---|
| P1 xác nhận phiên bản và nguồn của `province.geojson`, `wards.geojson` | Chưa có xác nhận trong tài liệu đang kiểm tra | Bổ sung phản hồi P1 |
| P1 giải thích sai khác hình học 44/104 polygon và hướng xử lý (nếu có) | Chưa có xác nhận trong tài liệu đang kiểm tra | Bổ sung phản hồi P1 |
| P1 cung cấp raw/cache hoặc xác nhận nguồn để đối chiếu độc lập mẫu | Chưa có xác nhận trong tài liệu đang kiểm tra | Bổ sung file/URL hoặc ghi rõ chưa cung cấp |
| Kiểm tra tính nhất quán hành chính của 120 Companies với phiên bản dữ liệu nền cuối | Đã có kết quả T062, cần xác nhận lại nếu P1 cập nhật geometry | Chạy lại spatial check nếu có bản P1 mới |

P2 không tự cắt hoặc chỉnh `province.geojson`/`wards.geojson`; chỉ cập nhật kiểm tra Companies theo geometry đã được P1 xác nhận và có nguồn/bằng chứng kèm theo.

## 7. Kết quả sau dry run / sau sửa lỗi – cần cập nhật trước khi chốt T082

T072 ghi dry run lần 1 dự kiến ngày 08/01/2027. Tại snapshot tài liệu ngày 25/12/2026, buổi dry run chưa thực hiện; T077 cũng ghi đang chờ kết quả T072 để xác nhận/sửa lỗi. Do đó, các trường sau chưa được phép kết luận hoàn thành:

| Hạng mục | Kết quả cuối T082 | Bằng chứng cần lưu |
|---|---|---|
| Roads sau rà soát/sửa lỗi | Chưa cập nhật | Log/checklist dry run và số feature sau xử lý |
| PoI sau rà soát/sửa lỗi | Chưa cập nhật | Log/checklist dry run và số feature sau xử lý |
| Companies sau rà soát/sửa lỗi | Chưa cập nhật | Coverage, trạng thái geocode, review CSV và spatial check |
| `check_data.py --partial` sau xử lý | Chưa chạy trong T082 | Log mới, ngày chạy, số lỗi và cảnh báo |
| Phản hồi kiểm tra chéo P1 | Chưa ghi nhận trong tài liệu đang kiểm tra | Link trao đổi/biên bản hoặc xác nhận từ P1 |
| Bản dữ liệu cuối gửi P5 | Chưa bàn giao | Commit/branch, danh sách file và xác nhận nhận bàn giao |

Sau khi có kết quả T072/T077, cập nhật bảng này bằng số liệu thực tế. Nếu không có lỗi cần sửa, ghi rõ đã hoàn tất các bước rà soát và không phát hiện lỗi mới; không thay đổi dữ liệu chỉ để giảm cảnh báo.

## 8. Thông tin bàn giao P5

Chỉ điền và gửi bảng này sau khi hoàn tất các bước ở Mục 7.

| Nội dung | Giá trị bàn giao cuối |
|---|---|
| Ngày chốt dữ liệu | Chưa cập nhật |
| Commit / branch chứa dữ liệu | Chưa cập nhật |
| Roads – số features | Chưa cập nhật sau dry run |
| PoI – số features | Chưa cập nhật sau dry run |
| Companies – số features | Chưa cập nhật sau dry run |
| Companies – trạng thái geocode | Chưa cập nhật sau dry run |
| Kết quả `check_data.py --partial` | Chưa cập nhật sau dry run |
| Các hạn chế cần đưa vào báo cáo/slide | Theo Mục 5; cập nhật nếu snapshot thay đổi |
| Kết quả xác nhận của P1 | Chưa cập nhật |
| Người nhận P5 / xác nhận nhận | Chưa cập nhật |

## 9. Checklist hoàn thành T082

- [x] Đã tổng hợp metadata nguồn Roads, PoI và Companies từ các `SOURCE.md` hiện có.
- [x] Đã ghi snapshot baseline 25/12/2026 và kết quả kiểm tra schema do người phụ trách cung cấp.
- [x] Đã ghi các hạn chế chính của ba lớp dữ liệu động.
- [x] Đã tổng hợp các điểm kiểm tra chéo P1 từ T062 và phân biệt kết quả đã có với nội dung còn chờ xác nhận.
- [ ] Đã đọc kết quả dry run và kết quả sửa lỗi của T072/T077.
- [ ] Đã chạy lại `python scripts/check_data.py --partial` sau xử lý và cập nhật log/số liệu cuối.
- [ ] Đã nhận hoặc ghi nhận rõ phản hồi cuối cùng của P1 về sai khác hình học và dữ liệu nền.
- [ ] Đã đối chiếu lần cuối số liệu dữ liệu động với nội dung báo cáo/slide của P5.
- [ ] Đã gửi bản dữ liệu và tài liệu cuối cho P5, có ghi nhận người nhận/ngày bàn giao.

## 10. Kết luận tạm thời

Baseline ngày 25/12/2026 gồm 85.655 Roads, 3.345 PoI và 120 Companies. Lệnh `python scripts/check_data.py --partial` cho kết quả 0 lỗi và 83.767 cảnh báo; dữ liệu hợp lệ theo schema. Cảnh báo tập trung ở trường `name` rỗng của Roads/PoI và dung lượng file Roads.

Nguồn và hạn chế của ba lớp đã được tổng hợp trong tài liệu này. Tuy nhiên, T082 phụ thuộc T077; tại baseline 25/12/2026, dry run T072 chưa diễn ra và T062 vẫn còn điểm chờ P1 xác nhận về sai khác hình học. Vì vậy, **T082 hiện là bản chuẩn bị/baseline, chưa được đánh dấu hoàn thành và chưa phải bản bàn giao cuối cho P5**.

## 11. Tài liệu tham chiếu

- `data/raw/roads/SOURCE.md`
- `data/raw/pois/SOURCE.md`
- `data/raw/companies/SOURCE.md`
- `docs/T057_bang_thong_ke_du_lieu_dong.md`
- `docs/T062_phieu_kiem_tra_cheo_P1.md`
- `docs/T067_bao_cao_du_lieu_dong.md`
- `docs/T072_ghi_chu_dry_run_du_lieu_dong.md`
- `docs/T077_QA_du_lieu_dong.md`
- `scripts/check_data.py`
