# T062 – Phiếu kiểm tra chéo dữ liệu nền P1

**Người thực hiện:** Viết Cường – P2 (Data động)  
**Ngày kiểm tra:** 25/12/2026  
**Hạn dự kiến trên bảng phân công:** 06/01/2027  
**Ưu tiên / thời lượng:** P0 / 5 giờ  
**Phụ thuộc:** T057  
**Trạng thái trên bảng phân công:** Đang làm  

## 1. Mục tiêu và phạm vi

Theo nhiệm vụ T062, P2 kiểm tra chéo dữ liệu nền do P1 bàn giao, tập trung vào ranh giới tỉnh, tên xã/phường, dân số và mã xã; đối chiếu 5 xã/phường với nguồn; tổng hợp điểm nghi vấn gửi P1; xử lý các lỗi P1 phản hồi (nếu có); đồng thời cập nhật tài liệu nguồn của dữ liệu động.

Các tệp được kiểm tra trong project:

- `data/processed/province.geojson` – ranh giới tỉnh Hưng Yên.
- `data/processed/wards.geojson` – 104 xã/phường và thuộc tính dân số.
- `docs/p1-bang-thong-ke-104-xa-phuong.csv` – bảng thống kê P1 để đối chiếu thuộc tính.
- `data/processed/companies.geojson` – kiểm tra tính nhất quán hành chính của dữ liệu doanh nghiệp P2.
- `data/raw/{province,wards,population,companies}/SOURCE.md` – metadata và nguồn dữ liệu đã ghi trong project.

## 2. Nguồn đối chiếu

- [Nghị quyết 202/2025/QH15 về sắp xếp đơn vị hành chính cấp tỉnh](https://cms.baochinhphu.vn/nghi-quyet-cua-quoc-hoi-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-102250612191145158.htm): tỉnh Hưng Yên mới có diện tích tự nhiên 2.514,81 km² và quy mô dân số 3.567.943 người.
- [Nghị quyết 1666/NQ-UBTVQH15 về sắp xếp đơn vị hành chính cấp xã tỉnh Hưng Yên năm 2025](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1666-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-hung-yen-nam-2025-119250616195158879.htm): căn cứ pháp lý về danh mục và phương án sắp xếp xã/phường.
- `https://sapnhap.bando.com.vn`: nguồn tra cứu chỉ tiêu đơn vị hành chính được ghi trong `data/raw/population/SOURCE.md`.
- Kho dữ liệu GIS được ghi trong `data/raw/province/SOURCE.md` và `data/raw/wards/SOURCE.md`: `https://github.com/thanglequoc/vietnamese-provinces-database`.

**Giới hạn nguồn:** Bản ZIP dùng để kiểm tra không chứa 104 GeoJSON gốc trong `data/raw/wards/` và file `population_hung_yen.csv` (các file này được SOURCE.md ghi là dữ liệu cục bộ/được gitignore). Vì vậy, phép đối chiếu 5 mẫu dưới đây xác nhận sự khớp nhau giữa `wards.geojson` và bảng thống kê P1 đã xuất, đồng thời kiểm tra metadata nguồn; chưa phải lần tải lại độc lập từ API gốc. Cần P1 cung cấp lại raw/cache hoặc xác nhận trực tiếp nếu muốn đóng dấu “đã xác minh độc lập từ nguồn”.

## 3. Kết quả kiểm tra thuộc tính toàn bộ lớp hành chính

| Hạng mục | Kết quả | Đánh giá |
|---|---:|---|
| `province.geojson` | 1 feature; `province_code = 33`; `area_km2 = 2.514,81` | Đạt schema |
| `wards.geojson` | 104 features | Đạt số lượng theo bộ dữ liệu |
| Cơ cấu đơn vị | 11 phường, 93 xã | Khớp danh mục ghi trong SOURCE.md |
| Mã xã/phường | 104/104 mã duy nhất; tất cả `province_code = 33` | Đạt kiểm tra nội bộ |
| Tên xã/phường | Không có tên rỗng | Đạt kiểm tra nội bộ |
| Dân số | 104/104 có dữ liệu; không có giá trị null | Đạt kiểm tra đầy đủ |
| Tổng dân số | 3.567.943 người | Khớp tổng nêu trong NQ 202/2025/QH15 |
| Tổng `area_km2` thuộc tính | 2.514,81 km² | Khớp diện tích thuộc tính cấp tỉnh và tổng diện tích nêu trong NQ 202 |
| Mật độ dân số | 104/104 khớp `round(population / area_km2, 1)` | Đạt |
| Hình học | Province hợp lệ; 104/104 geometry xã/phường hợp lệ | Đạt kiểm tra geometry validity |

Bảng thống kê P1 có 104 dòng, 104 mã khác nhau. Khi ghép với `wards.geojson` theo `ward_code`, không có mã bị thiếu/thừa; các trường `name`, `area_km2`, `population`, `density` và `population_year` đều khớp 104/104 bản ghi.

## 4. Đối chiếu mẫu 5 xã/phường

Các mẫu được chọn ở nhiều khu vực khác nhau của tỉnh. Kết quả so sánh giữa `wards.geojson` và `docs/p1-bang-thong-ke-104-xa-phuong.csv`:

| `ward_code` | Tên xã/phường | Diện tích (km²) | Dân số (2025) | Mật độ (người/km²) | Kết quả giữa 2 file |
|---:|---|---:|---:|---:|---|
| 11953 | Phường Phố Hiến | 21.50 | 68,982 | 3,208.5 | Khớp |
| 11983 | Phường Sơn Nam | 23.62 | 30,471 | 1,290.1 | Khớp |
| 11992 | Xã Lạc Đạo | 22.22 | 42,213 | 1,899.8 | Khớp |
| 12004 | Xã Như Quỳnh | 27.32 | 77,703 | 2,844.2 | Khớp |
| 13066 | Xã Hưng Phú | 45.08 | 25,802 | 572.4 | Khớp |

**Kết quả:** 5/5 mẫu khớp hoàn toàn giữa GeoJSON và bảng thống kê P1 về mã, tên, diện tích, dân số, mật độ và năm dữ liệu. Trường `source_population` trong GeoJSON ghi nguồn `sapnhap.bando.com.vn (Nghị quyết số 1666/NQ-UBTVQH15)`. Việc xác minh độc lập với bản ghi API/raw vẫn cần P1 hỗ trợ vì raw file không có trong gói ZIP.

## 5. Kiểm tra chồng xếp ranh giới tỉnh – xã/phường

### 5.1. Phương pháp

- Đọc `province.geojson` và `wards.geojson` theo CRS WGS84 (`EPSG:4326`).
- Chuyển hai lớp sang hệ tọa độ diện tích bằng nhau `EPSG:6933` để tính diện tích chồng lấn/lệch.
- Tính phần `wards.geometry.difference(province.geometry)` cho từng xã/phường.
- Dùng ngưỡng `0,001 km²` để bỏ qua các mảnh sai khác rất nhỏ do sai số số học/hình học.
- Tính thêm phần diện tích tỉnh chưa được phủ bởi hợp (union) của 104 xã/phường.

### 5.2. Kết quả

- Có **44/104** polygon xã/phường có phần diện tích nằm ngoài polygon tỉnh lớn hơn 0,001 km².
- Tổng diện tích phần nằm ngoài, cộng theo từng polygon xã/phường: **55.138 km²**. Đây là tổng theo từng polygon; các phần có thể chồng nhau nên không phải diện tích duy nhất sau khi hợp nhất.
- Diện tích bên trong polygon tỉnh nhưng chưa được phủ bởi hợp 104 xã/phường: **29.865 km²**.

Các polygon có phần nằm ngoài lớn nhất:

| `ward_code` | Xã/phường | Diện tích nằm ngoài tỉnh (km²) |
|---:|---|---:|
| 13057 | Xã Nam Cường | 21.124 |
| 13003 | Xã Đồng Châu | 8.866 |
| 13066 | Xã Hưng Phú | 5.087 |
| 12862 | Xã Đông Thuỵ Anh | 4.129 |
| 13279 | Xã Vũ Tiên | 1.832 |
| 12391 | Xã Quang Hưng | 1.071 |
| 12127 | Phường Thượng Hồng | 0.981 |
| 12148 | Xã Phạm Ngũ Lão | 0.972 |
| 12523 | Xã Phụ Dực | 0.955 |
| 12499 | Xã A Sào | 0.791 |
| 12184 | Xã Nguyễn Trãi | 0.760 |
| 11980 | Phường Hồng Châu | 0.757 |
| 11995 | Xã Đại Đồng | 0.750 |
| 13186 | Xã Bình Định | 0.692 |
| 12988 | Xã Đông Tiền Hải | 0.641 |
| 13063 | Xã Nam Tiền Hải | 0.599 |
| 12517 | Xã Ngọc Lâm | 0.586 |
| 13246 | Xã Tân Thuận | 0.463 |
| 12133 | Phường Đường Hào | 0.424 |
| 12826 | Xã Thái Thuỵ | 0.404 |
| 12313 | Xã Đức Hợp | 0.384 |
| 12424 | Xã Tiên Tiến | 0.359 |
| 13264 | Xã Thư Vũ | 0.344 |
| 12922 | Xã Thái Ninh | 0.299 |
| 12850 | Xã Tây Thuỵ Anh | 0.279 |
| 13219 | Xã Vạn Xuân | 0.215 |
| 12427 | Xã Tống Trân | 0.196 |
| 12247 | Xã Châu Ninh | 0.160 |
| 11977 | Xã Tân Hưng | 0.150 |
| 12859 | Xã Bắc Thuỵ Anh | 0.145 |
| 12025 | Xã Phụng Công | 0.116 |
| 13192 | Xã Vũ Thư | 0.112 |
| 12511 | Xã Minh Thọ | 0.100 |
| 11992 | Xã Lạc Đạo | 0.093 |
| 13159 | Xã Hồng Vũ | 0.057 |
| 12004 | Xã Như Quỳnh | 0.052 |
| 12676 | Xã Lê Quý Đôn | 0.045 |
| 12049 | Xã Mễ Sở | 0.041 |
| 12526 | Xã Đồng Bằng | 0.040 |
| 12322 | Xã Hiệp Cường | 0.029 |
| 12466 | Phường Vũ Phúc | 0.018 |
| 11983 | Phường Sơn Nam | 0.011 |
| 12943 | Xã Đông Thái Ninh | 0.006 |
| 12271 | Xã Chí Minh | 0.002 |

### 5.3. Nhận xét và yêu cầu P1 xác nhận

Đây là sai khác hình học giữa hai lớp trong snapshot hiện tại, **chưa đủ căn cứ kết luận ranh giới P1 sai**. Nguyên nhân có thể liên quan đến phiên bản/trích xuất nguồn GIS, cách xử lý ranh giới ven biển – mặt nước hoặc sự không đồng nhất giữa polygon cấp tỉnh và cấp xã. P2 không tự cắt polygon xã/phường và không tự chỉnh `province.geojson`/`wards.geojson` khi chưa có xác nhận của P1.

**Đề nghị P1 kiểm tra:**

1. Xác nhận hai lớp `province.geojson` và `wards.geojson` được lấy từ cùng bộ dữ liệu/phiên bản và cùng mốc hành chính 01/07/2025 hay không.
2. Đối chiếu các polygon có phần nằm ngoài lớn, ưu tiên Nam Cường (13057), Đồng Châu (13003), Hưng Phú (13066), Đông Thuỵ Anh (12862), Vũ Tiên (13279).
3. Xác nhận các vùng sai khác ở ven biển/mặt nước là chủ ý của nguồn hay lỗi ghép/cắt geometry.
4. Gửi lại bản geometry chuẩn hoặc hướng dẫn xử lý nếu cần cập nhật; P2 chỉ sửa sau khi nhận phản hồi có căn cứ.

### 5.4. Ảnh minh chứng

**Bản đồ ranh giới tỉnh và các xã/phường (ảnh QGIS):**

![Bản đồ tỉnh Hưng Yên và ranh giới 104 xã/phường](screenshots/T062_kiem_tra_ranh_gioi.webp)

**Ảnh chồng xếp đường bao tỉnh (nét đỏ đậm) và ranh giới xã/phường (nét màu):**

![Ảnh chồng xếp province và wards](screenshots/T062_02_so_sanh_ranh_gioi.png)

## 6. Kiểm tra tính nhất quán của companies.geojson với dữ liệu P1

- Số feature doanh nghiệp: **120**.
- Điểm không nằm trong xã/phường nào: **0**.
- Điểm có `ward_code` khác với mã polygon chứa tọa độ: **0**.
- Điểm có `ward_name` khác với tên polygon chứa tọa độ: **0**.
- Điểm nằm ngoài polygon tỉnh: **0**.

Kết quả spatial join cho thấy 120/120 điểm doanh nghiệp nằm trong đúng một polygon xã/phường; mã và tên xã/phường lưu trong `companies.geojson` khớp polygon chứa tọa độ. Đây chỉ là kiểm tra tính nhất quán hành chính, **không chứng minh tọa độ doanh nghiệp là vị trí trụ sở/cổng cơ sở chính xác**.

Phân bố trạng thái geocoding trong snapshot hiện tại: 116 `approximate`, 4 `manual`, 0 `exact`, 0 `failed`. Có 69/120 bản ghi đang để trống `sector`; không tự suy đoán ngành nếu chưa có nguồn kiểm chứng.

**Xử lý lỗi P1 báo:** Trong bộ tài liệu hiện có chưa thấy danh sách lỗi tọa độ/mã xã cụ thể do P1 gửi để P2 sửa trong `companies.geojson`. Vì kiểm tra nhất quán hiện tại không phát hiện mismatch hành chính, P2 không tự thay đổi tọa độ doanh nghiệp. Khi P1 gửi lỗi cụ thể, ghi nhận `company_id`, lỗi, nguồn xác minh, giá trị cũ/mới và cập nhật file kèm bằng chứng.

## 7. Kiểm tra schema và chất lượng dữ liệu

Đã chạy:

```bash
python scripts/check_data.py --partial
```

Kết quả chạy trên snapshot project:

| Lớp | Số feature | Kết quả schema |
|---|---:|---|
| `province.geojson` | 1 | OK |
| `wards.geojson` | 104 | OK |
| `roads.geojson` | 85.655 | OK |
| `pois.geojson` | 3.345 | OK |
| `companies.geojson` | 120 | OK |

**Tổng:** 0 lỗi schema, 83.767 cảnh báo. Cảnh báo chủ yếu là `name` rỗng ở Roads/PoI; `roads.geojson` có dung lượng khoảng 19,9 MB. Đây không phải lỗi schema và không được xử lý bằng cách tự thêm tên giả.

## 8. Cập nhật tài liệu nguồn dữ liệu động (`SOURCE.md`)

Các tệp SOURCE hiện có mô tả nguồn và quy trình thu thập:

- `data/raw/roads/SOURCE.md`: OpenStreetMap / Overpass API; 85.655 đối tượng đường; 7 ô truy vấn.
- `data/raw/pois/SOURCE.md`: OpenStreetMap / Overpass API; 3.345 PoI; chuẩn hóa 8 category.
- `data/raw/companies/SOURCE.md`: nguồn danh bạ/doanh nghiệp công khai, WeMap Geocoding API v2 và fallback có provenance.

**Điểm cần cập nhật trong `data/raw/companies/SOURCE.md`:** phần “Snapshot T032” đang mô tả bản cũ 113 feature, 111 approximate, 2 manual và 7 hồ sơ chưa có feature. Cần giữ nguyên phần này như lịch sử T032, đồng thời bổ sung snapshot sau T057/T062 để người đọc không nhầm là số liệu hiện hành:

```markdown
## Snapshot hiện hành sau T057 – kiểm tra T062 (25/12/2026)
- companies.csv: 120 bản ghi.
- companies.geojson: 120 Point features.
- Geocode: 116 approximate, 4 manual, 0 exact, 0 failed.
- Provider: 105 wemap_v2, 15 documented_fallback.
- 120/120 điểm khớp ward_code và ward_name với polygon chứa tọa độ.
- 69/120 bản ghi chưa có sector; không suy đoán khi thiếu nguồn.
- Kiểm tra polygon chỉ xác nhận tính nhất quán hành chính, không xác nhận vị trí doanh nghiệp chính xác.
```

Không thay nội dung lịch sử T032; chỉ bổ sung snapshot mới có ngày cập nhật và chỉ rõ trạng thái geocoding.

## 9. Kết luận và trạng thái công việc

### Đã thực hiện trong lần kiểm tra này

- Kiểm tra cấu trúc và thuộc tính của 1 tỉnh, 104 xã/phường.
- Đối chiếu bảng thống kê P1 với `wards.geojson`: 104/104 dòng khớp các trường chính.
- Kiểm tra mẫu 5 xã/phường: 5/5 khớp giữa hai file P1.
- Phát hiện và lập danh sách các polygon có phần nằm ngoài ranh giới tỉnh để P1 xác nhận.
- Kiểm tra tính nhất quán hành chính 120 điểm doanh nghiệp P2: không có mismatch ward code/name.
- Chạy `check_data.py --partial`: 0 lỗi schema.

### Còn chờ / việc tiếp theo

- P1 xác nhận sai khác hình học, cung cấp nguồn raw/cache hoặc geometry chuẩn nếu cần.
- Đối chiếu độc lập 5 mẫu với dữ liệu raw/API gốc sau khi có file nguồn từ P1.
- Chỉ sửa `companies.geojson` nếu P1 gửi lỗi cụ thể hoặc có nguồn độc lập chứng minh điểm sai.
- Bổ sung snapshot hiện hành vào `data/raw/companies/SOURCE.md` và các SOURCE động khác nếu số liệu/nguồn đã thay đổi.
- Sau khi P1 phản hồi, chạy lại `python scripts/check_data.py --partial`, cập nhật báo cáo và commit/push branch T062.

**Kết luận tạm thời:** Các trường thuộc tính hành chính/dân số khớp nội bộ với bảng P1; dữ liệu doanh nghiệp khớp mã và tên xã/phường theo vị trí. Tuy nhiên, phép chồng xếp hình học cho thấy sai khác đáng kể giữa ranh giới tỉnh và hợp 104 xã/phường. T062 chưa nên đánh dấu hoàn thành cho đến khi P1 xác nhận nguyên nhân, đối chiếu nguồn gốc 5 mẫu và chốt việc cập nhật SOURCE.md.

## 10. Tệp liên quan

- `docs/T062_phieu_kiem_tra_cheo_P1.md` – phiếu tổng hợp này.
- `docs/screenshots/T062_kiem_tra_ranh_gioi.webp` – ảnh bản đồ QGIS do P2 lưu.
- `docs/screenshots/T062_02_so_sanh_ranh_gioi.png` – ảnh chồng xếp ranh giới để trao đổi với P1.
- `docs/p1-bang-thong-ke-104-xa-phuong.csv` – bảng đối chiếu 104 xã/phường.
- `data/processed/province.geojson`, `data/processed/wards.geojson`, `data/processed/companies.geojson` – dữ liệu được kiểm tra.
