# Báo cáo Dữ liệu nền: Ranh giới Tỉnh, Xã/Phường và Dân số tỉnh Hưng Yên (P1 – Minh Tuấn)

**Người thực hiện:** P1 – Minh Tuấn (Phụ trách Data nền)  
**Ngày hoàn thiện:** 23/12/2026  
**Phạm vi phục vụ:**
- Ghép trực tiếp vào **Mục 2 (Dữ liệu)**, **Mục 5 (Kết quả thống kê)** và **Mục 6 (Hạn chế)** của Báo cáo cuối kỳ (gửi **P5 – Tuấn Anh**).
- Nội dung cô đọng cho **Slide 3, Slide 5, Slide 6, Slide 7** và kịch bản thuyết trình / **5 câu Q&A** của P1 theo [`docs/07-thuyet-trinh-va-bao-cao.md`](07-thuyet-trinh-va-bao-cao.md).
- Hoàn thành các đầu việc: `T036`, `T041`, `T046`, `T051`, `T056`, `T066`, `T076`, `T081`.

---

## 1. Tổng quan địa bàn nghiên cứu: Tỉnh Hưng Yên sau sáp nhập 2025

Từ ngày **01/07/2025**, thực hiện mô hình chính quyền địa phương hai cấp (Tỉnh/Thành phố trực thuộc Trung ương $\rightarrow$ Xã/Phường, bỏ cấp quận/huyện trung gian):
- Theo **Nghị quyết số 202/2025/QH15** của Quốc hội, tỉnh Hưng Yên hợp nhất với tỉnh Thái Bình thành **tỉnh Hưng Yên** mới (mã hành chính cấp tỉnh: **`"33"`**), mở rộng không gian phát triển từ vùng kinh tế trọng điểm cửa ngõ Đông Nam Hà Nội kéo dài ra hành lang kinh tế biển Vịnh Bắc Bộ (khu vực Thái Thụy – Tiền Hải).
- Theo **Nghị quyết số 1666/NQ-UBTVQH15** ngày 16/06/2025 của Ủy ban Thường vụ Quốc hội, toàn tỉnh Hưng Yên mới có tổng diện tích tự nhiên **`2.514,81 km²`**, quy mô dân số **`3.567.943 người`**, được tổ chức thành **`104 đơn vị hành chính cấp xã`** (gồm **`11 phường`** và **`93 xã`**).
- **Xác minh tình trạng pháp lý năm 2026:** Ngày 09/07/2026, HĐND tỉnh Hưng Yên ban hành Nghị quyết số `52/NQ-HĐND` tán thành chủ trương thành lập 36 phường trên cơ sở nguyên trạng diện tích và dân số của 36 xã hiện hữu (kèm Đề án số `455/ĐA-UBND` tháng 12/2026 trình Chính phủ, Bộ Nội vụ và Ủy ban Thường vụ Quốc hội). Tính đến thời điểm chốt dữ liệu (12/2026), hồ sơ mới ở bước trình cấp Trung ương xem xét và **chưa có Nghị quyết của UBTVQH có hiệu lực pháp lý**. Do đó, nhóm sử dụng danh mục chính thức hiện hành gồm **104 đơn vị (11 phường, 93 xã)** theo Nghị quyết `1666/NQ-UBTVQH15` (đồng thời ranh giới hình học 104 đơn vị hoàn toàn không thay đổi).

---

## 2. Nguồn dữ liệu, Giấy phép và Quy trình thu thập – chuẩn hóa

### 2.1. Bảng tổng hợp 3 nhóm dữ liệu nền (2 file GeoJSON đầu ra)

| Nhóm dữ liệu | File xuất (`data/processed/`) | Nguồn gốc & Căn cứ pháp lý | Năm số liệu | Giấy phép / Điều khoản | Số bản ghi | Dung lượng |
|---|---|---|---|---|---:|---:|
| **1. Địa giới hành chính tỉnh** | `province.geojson` | Kho GIS `thanglequoc/vietnamese-provinces-database` (trích xuất từ `sapnhap.bando.com.vn`), chuẩn hóa theo NQ `202/2025/QH15` | 2025 (hiệu lực 01/07/2025) | MIT License & Dữ liệu công khai cơ quan nhà nước | 1 (`MultiPolygon`) | `0,07 MiB` |
| **2. Ranh giới các xã/phường** | `wards.geojson` (phần hình học & mã) | Kho GIS `thanglequoc/vietnamese-provinces-database` (`33_hung_yen/wards/`), đồng bộ mã 5 số theo NQ `1666/NQ-UBTVQH15` | 2025 (hiệu lực 01/07/2025) | MIT License | 104 (`Polygon` / `MultiPolygon`) | `6,90 MiB` |
| **3. Dân số phân bố theo xã/phường** | `wards.geojson` (`population`, `density`) | Cổng Bản đồ sáp nhập ĐVHC – Cục Đo đạc, Bản đồ & TTĐL Việt Nam (`https://sapnhap.bando.com.vn/p.co_dvhc_id`) & NQ `1666/NQ-UBTVQH15` ([Văn bản Chính phủ](https://vanban.chinhphu.vn/?pageid=27160&docid=213992)) | 2025 | Dữ liệu công bố công khai từ văn bản quy phạm pháp luật | 104 / 104 (`0` xã `null`) | *(gộp trong `wards.geojson`)* |

*(Chi tiết nguồn và ngày tải được lưu tại `data/raw/province/SOURCE.md`, `data/raw/wards/SOURCE.md` và `data/raw/population/SOURCE.md`).*

### 2.2. Quy trình xử lý kỹ thuật (Pipeline tự động hóa bằng Python)

1. **Chuẩn hóa hình học và mã định danh (`scripts/build_p1_boundaries.py`):**
   - Đọc dữ liệu thô hệ tọa độ chuẩn **WGS84 (`EPSG:4326`)**, thứ tự tọa độ `[kinh độ (lng), vĩ độ (lat)]` đúng chuẩn GeoJSON RFC 7946 và yêu cầu của **WeMap GL JS**.
   - Kiểm tra và sửa lỗi hình học tự cắt (`shapely.validation.make_valid`), xác nhận **0 lỗi hình học** trên cả `province.geojson` và 104 đa giác của `wards.geojson`.
   - Chuẩn hóa khóa chính `ward_code` dạng chuỗi 5 chữ số duy nhất (`"11953"` .. `"13279"`), giữ tiền tố `"Phường "` / `"Xã "` trong trường `name`. Tổng dung lượng `wards.geojson` đạt **`6,90 MiB`** (nhỏ hơn ngưỡng 10 MB nên giữ nguyên độ chi tiết đường biên mà không cần cắt giảm đỉnh).
2. **Thu thập tự động bảng dân số (`scripts/fetch_p1_population.py`):**
   - Sử dụng khóa liên kết `gisServerId` (`diaphanhanhchinhcapxa_2025.*`) của từng đơn vị cấp xã để truy vấn API chính thức của `sapnhap.bando.com.vn`, lưu cache phản hồi gốc (`sapnhap_metadata_cache.json`) và chuẩn hóa định dạng phân tách hàng nghìn tiếng Việt sang số nguyên trong `population_hung_yen.csv`.
3. **Ghép nối (Join) và tính mật độ dân số (`scripts/join_population.py`):**
   - Thực hiện phép kết 1–1 (`equi-join`) vào `wards.geojson` theo khóa `ward_code`.
   - Áp dụng công thức chuẩn của hợp đồng dữ liệu (`docs/03-du-lieu-va-schema.md`):
     $$\text{density} = \text{round}\left(\frac{\text{population}}{\text{area\_km2}}, 1\right) \quad (\text{người/km}^2)$$
4. **Kiểm định tự động (`scripts/check_data.py --partial`):**
   - Cả 2 file `province.geojson` và `wards.geojson` đều đạt **`0 lỗi, 0 cảnh báo`**.

---

## 3. Kết quả kiểm định & Đối chiếu độ chính xác (`T036`)

### 3.1. Đối chiếu tổng cộng dồn cấp xã với số liệu công bố toàn tỉnh

| Chỉ tiêu kiểm định | Số liệu công bố (NQ 202 & NQ 1666) | Tổng cộng dồn từ `wards.geojson` | Chênh lệch / Sai số | Đánh giá |
|---|---:|---:|---:|---|
| Số lượng ĐVHC cấp xã | 104 (11 phường, 93 xã) | 104 (11 phường, 93 xã) | `0` đơn vị | Khớp 100% |
| Tổng diện tích tự nhiên (`km²`) | `2.514,81` | `2.514,81` | `0,00 km²` (`0,00%`) | Khớp tuyệt đối |
| Tổng quy mô dân số (`người`) | `3.567.943` | `3.567.943` | `0 người` (`0,00%`) | Khớp tuyệt đối |
| Mật độ dân số trung bình (`người/km²`) | `1.418,8` | `1.418,8` | `0,0` | Khớp công thức |
| Số xã/phường khuyết dân số (`null`) | `0` | `0` | `0` | Đầy đủ 104/104 |

### 3.2. Kiểm tra ngẫu nhiên 10 xã/phường (`seed = 33`)

| STT | `ward_code` | Tên đơn vị | Diện tích (`km²`) | Dân số (`người`) | Mật độ tính tay (`pop / area`) | `density` trong GeoJSON | Kết luận |
|:-:|:---:|---|---:|---:|---:|---:|:---:|
| 1 | `12424` | Xã Tiên Tiến | 25,80 | 28.936 | 1.121,55 | `1.121,6` | Khớp |
| 2 | `12004` | Xã Như Quỳnh | 27,32 | 77.703 | 2.844,18 | `2.844,2` | Khớp |
| 3 | `12133` | Phường Đường Hào | 25,62 | 39.028 | 1.523,34 | `1.523,3` | Khớp |
| 4 | `12427` | Xã Tống Trân | 20,73 | 19.937 | 961,75 | `961,7` | Khớp |
| 5 | `12685` | Xã Hồng Minh | 23,32 | 24.579 | 1.053,99 | `1.054,0` | Khớp |
| 6 | `12688` | Xã Đông Hưng | 24,95 | 49.134 | 1.969,30 | `1.969,3` | Khớp |
| 7 | `13066` | Xã Hưng Phú | 45,08 | 25.802 | 572,36 | `572,4` | Khớp |
| 8 | `13132` | Xã Quang Lịch | 14,92 | 18.832 | 1.262,20 | `1.262,2` | Khớp |
| 9 | `13246` | Xã Tân Thuận | 22,11 | 29.462 | 1.332,52 | `1.332,5` | Khớp |
| 10 | `13120` | Xã Lê Lợi | 21,39 | 25.505 | 1.192,38 | `1.192,4` | Khớp |

---

## 4. Phân tích thống kê phục vụ Market Research (`T056`)

*(Bảng xếp hạng đầy đủ cả 104 xã/phường đã xuất tại [`docs/p1-bang-thong-ke-104-xa-phuong.csv`](p1-bang-thong-ke-104-xa-phuong.csv); 3 ảnh minh chứng lưu tại `docs/screenshots/p1-01..03.png`).*

### 4.1. Thống kê mô tả theo loại hình đơn vị hành chính

| Phân nhóm | Số đơn vị | Tổng diện tích (`km²`) | Tỷ trọng DT | Tổng dân số (`người`) | Tỷ trọng DS | Dân số TB / đơn vị | Mật độ chung (`người/km²`) |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Khối Phường (Đô thị)** | 11 | 256,83 | 10,21% | 543.096 | 15,22% | 49.372 | **2.114,6** |
| **Khối Xã** | 93 | 2.257,98 | 89,79% | 3.024.847 | 84,78% | 32.525 | **1.339,6** |
| **Toàn tỉnh Hưng Yên** | **104** | **2.514,81** | **100,00%** | **3.567.943** | **100,00%** | **34.307** | **1.418,8** |

- **Đơn vị đông dân nhất:** Phường Trần Lãm (`92.136` người) — gấp `5,56` lần đơn vị ít dân nhất là Xã Tây Thụy Anh (`16.565` người).
- **Đơn vị có mật độ dân số cao nhất:** Phường Trần Hưng Đạo (`4.898,8` người/km², diện tích `9,32 km²`) — gấp `8,56` lần đơn vị thưa dân nhất là Xã Hưng Phú ven biển Tiền Hải (`572,4` người/km², diện tích rộng nhất tỉnh `45,08 km²`).

### 4.2. Bảng Top 10 xã/phường theo quy mô dân số & mật độ dân số

| Hạng | Top 10 Quy mô dân số lớn nhất | Dân số (`người`) | Mật độ (`người/km²`) | Top 10 Mật độ dân số cao nhất | Mật độ (`người/km²`) | Dân số (`người`) |
|:-:|:---|---:|---:|:---|---:|---:|
| 1 | **Phường Trần Lãm** (`12454`) | 92.136 | 2.660,6 | **Phường Trần Hưng Đạo** (`12452`) | 4.898,8 | 45.657 |
| 2 | **Xã Như Quỳnh** (`12004`) | 77.703 | 2.844,2 | **Phường Phố Hiến** (`11953`) | 3.208,5 | 68.982 |
| 3 | **Xã Yên Mỹ** (`12073`) | 75.876 | 2.290,9 | **Xã Như Quỳnh** (`12004`) | 2.844,2 | 77.703 |
| 4 | **Phường Phố Hiến** (`11953`) | 68.982 | 3.208,5 | **Phường Trần Lãm** (`12454`) | 2.660,6 | 92.136 |
| 5 | **Phường Thái Bình** (`13225`) | 67.922 | 2.423,2 | **Phường Thái Bình** (`13225`) | 2.423,2 | 67.922 |
| 6 | **Phường Mỹ Hào** (`12103`) | 57.676 | 2.033,7 | **Xã Yên Mỹ** (`12073`) | 2.290,9 | 75.876 |
| 7 | **Xã Hưng Hà** (`12586`) | 54.891 | 1.410,0 | **Xã Nguyễn Văn Linh** (`12064`) | 2.290,3 | 47.867 |
| 8 | **Xã Thái Thụy** (`12826`) | 51.837 | 1.460,2 | **Xã Phụng Công** (`12025`) | 2.156,2 | 31.524 |
| 9 | **Xã Quỳnh Phụ** (`12472`) | 51.820 | 1.620,4 | **Phường Trà Lý** (`12817`) | 2.097,9 | 43.929 |
| 10 | **Xã Đông Hưng** (`12688`) | 49.134 | 1.969,3 | **Xã Nghĩa Trụ** (`12031`) | 2.042,1 | 46.561 |

### 4.3. Nhận xét góc nhìn Nghiên cứu thị trường (Market Research Insights)

1. **Cấu trúc thị trường đa cực rõ nét:** Dân cư và sức mua tập trung mạnh tại **3 cực đô thị – công nghiệp**:
   - **Cực phía Bắc giáp Hà Nội (Như Quỳnh – Yên Mỹ – Nguyễn Văn Linh – Mỹ Hào – Văn Giang/Phụng Công/Nghĩa Trụ):** Dù nhiều đơn vị đang mang danh xưng "Xã" (như Như Quỳnh `2.844,2` người/km², Yên Mỹ `2.290,9` người/km², Nguyễn Văn Linh `2.290,3` người/km², Nghĩa Trụ `2.042,1` người/km²), mật độ dân cư thực tế đã ngang ngửa các phường nội thị nhờ tập trung khu công nghiệp lớn (Phố Nối A, Yên Mỹ II, Thăng Long II) và đại đô thị (Ecopark, Vinhomes Ocean Park 2–3). Đây là vùng vàng cho bán lẻ hiện đại, F&B, logistics và dịch vụ B2B.
   - **Cực trung tâm hành chính (Phường Phố Hiến – Sơn Nam):** Mật độ cao (`3.208,5` người/km² tại Phố Hiến), phù hợp dịch vụ hành chính, giáo dục, y tế, tài chính – ngân hàng.
   - **Cực đô thị lớn phía Đông Nam (Phường Trần Hưng Đạo – Trần Lãm – Thái Bình – Trà Lý):** Quy tụ quy mô dân số tiêu dùng rất lớn (`> 249.000` người chỉ tính riêng 4 phường này), mật độ lõi lên tới `4.898,8` người/km² — thị trường trọng điểm cho thương mại dịch vụ dân sinh, y tế và siêu thị.
2. **Vùng ven biển (Thái Thụy – Tiền Hải – Hưng Phú):** Diện tích tự nhiên rộng (`35–45 km²/xã`), mật độ dân cư thấp (`572 – 1.460` người/km²), quỹ đất dồi dào, phù hợp quy hoạch khu kinh tế ven biển, công nghiệp năng lượng và logistics cảng hơn là bán lẻ mật độ dày.

---

## 5. Hạn chế của dữ liệu nền cần nêu trong Báo cáo (`T046`, `T081`)

1. **WeMap SDK không cung cấp API tải GeoJSON hành chính và dân số:** Toàn bộ ranh giới `province.geojson`, `wards.geojson` và thuộc tính dân số phải thu thập độc lập từ nguồn GIS mở kết hợp cổng dữ liệu bản đồ sáp nhập của cơ quan nhà nước.
2. **Đặc thù thời điểm chuyển tiếp hành chính (2025–2026):** Số liệu dân số `population_year = 2025` là quy mô dân số công bố chính thức tại thời điểm sáp nhập theo Nghị quyết `1666/NQ-UBTVQH15` (cộng gộp từ các xã/phường cũ), chưa phản ánh biến động dân số cơ học tạm trú/nhập cư nhanh tại các khu đô thị mới (như Xã Nghĩa Trụ, Phụng Công) hay khu công nghiệp trong năm 2026.
3. **Chủ trương nâng cấp 36 xã lên phường năm 2026:** Nghị quyết `52/NQ-HĐND` và Đề án `455/ĐA-UBND` đang trong quá trình trình UBTVQH phê duyệt nên tên gọi trong hệ thống giữ nguyên theo danh mục hiệu lực hiện hành (11 phường, 93 xã); khi có Nghị quyết mới của UBTVQH chỉ cần cập nhật tiền tố `"Xã"` $\rightarrow$ `"Phường"` trong thuộc tính `name` mà không phải vẽ lại hình học.

---

## 6. Nội dung tóm tắt cho Slide (≤ 6 dòng/slide) & Kịch bản nói của P1

### Gợi ý nội dung chữ đưa vào Slide 3, 5, 6, 7 (gửi P5 – Tuấn Anh)

- **Slide 3 – Giới thiệu tỉnh Hưng Yên (sau sáp nhập 01/07/2025):**
  - Hợp nhất Hưng Yên + Thái Bình (NQ `202/2025/QH15`), mã tỉnh **`33`**.
  - Vị trí chiến lược: kết nối Thủ đô Hà Nội – Hải Phòng và mở rộng ra bờ biển Vịnh Bắc Bộ.
  - Diện tích: **`2.514,81 km²`** | Quy mô dân số: **`3.567.943 người`** | Mật độ TB: **`1.418,8 người/km²`**.
  - Tổ chức hành chính 2 cấp: **`104 đơn vị cấp xã`** (**`11 phường`**, **`93 xã`** theo NQ `1666/NQ-UBTVQH15`).
  - *(Chèn ảnh `docs/screenshots/p1-01-ban-do-mat-do-dan-so.png`)*.
- **Slide 5 & 6 – Lớp Ranh giới, Xã/Phường & Quy trình Join Dân số:**
  - Nguồn ranh giới: GIS 34 tỉnh mới (`sapnhap.bando.com.vn` / `vietnamese-provinces-database`, hệ tọa độ `EPSG:4326`).
  - Nguồn dân số (2025): API `sapnhap.bando.com.vn` & Nghị quyết `1666/NQ-UBTVQH15` (`104/104` xã/phường, `0` xã `null`).
  - Quy trình: Chuẩn hóa hình học (`make_valid`) $\rightarrow$ Join 1–1 theo `ward_code` 5 số $\rightarrow$ Tính `density = round(pop / area, 1)`.
  - Kiểm định: Tổng diện tích & dân số cộng dồn khớp **100% (`sai số = 0`)**; `check_data.py` báo `0 lỗi, 0 cảnh báo`.
  - *(Chèn ảnh `docs/screenshots/p1-03-doi-chieu-tong-va-phan-bo.png`)*.
- **Slide 7 – Phân bố Dân số & Insight Thị trường:**
  - Khối 11 Phường chiếm `10,2%` diện tích nhưng tập trung `15,2%` dân số (mật độ TB `2.114,6` người/km²).
  - Đông dân nhất: **P. Trần Lãm** (`92.136`), **X. Như Quỳnh** (`77.703`), **X. Yên Mỹ** (`75.876`), **P. Phố Hiến** (`68.982`).
  - Mật độ cao nhất: **P. Trần Hưng Đạo** (`4.898,8`), **P. Phố Hiến** (`3.208,5`), **X. Như Quỳnh** (`2.844,2` người/km²).
  - **Insight:** Tập trung 3 cực tiêu dùng lớn (Bắc công nghiệp/đô thị giáp Hà Nội – Trung tâm Phố Hiến – Đô thị Đông Nam Thái Bình); vùng ven biển mật độ thấp (`572–1.460`), giàu quỹ đất công nghiệp.
  - *(Chèn ảnh `docs/screenshots/p1-02-top10-dan-so-va-mat-do.png`)*.

### Lời nói Demo 60 giây của P1 (Phút `0:30 – 1:30`)
> *"Tiếp theo em xin trình bày lớp dữ liệu nền hành chính và dân số của tỉnh Hưng Yên theo địa giới mới sau sáp nhập từ 01/07/2025. Toàn tỉnh có diện tích 2.514,81 km² với 3,57 triệu dân, chia làm 104 đơn vị cấp xã gồm 11 phường và 93 xã. Trên bản đồ Choropleth, màu càng đậm thể hiện mật độ dân số càng cao: nổi bật là 3 cực thị trường gồm cụm đô thị - công nghiệp phía Bắc giáp Hà Nội như Như Quỳnh, Yên Mỹ, Mỹ Hào; trung tâm hành chính Phố Hiến; và cụm phường đô thị phía Đông Nam như Trần Hưng Đạo, Trần Lãm với mật độ lên tới gần 4.900 người/km². Khi click vào từng xã/phường, popup hiển thị đầy đủ mã xã, diện tích, dân số năm 2025 theo Nghị quyết 1666 của UBTVQH và mật độ dân số đã được kiểm định khớp 100% không có xã nào khuyết dữ liệu."*

---

## 7. Bộ 5 câu hỏi & trả lời Q&A Hội đồng về Dữ liệu nền (`T066`, `T076`)

1. **Câu 1: Tỉnh Hưng Yên sau sáp nhập 2025 thay đổi như thế nào và làm sao nhóm đảm bảo không dùng nhầm dữ liệu cũ?**
   - *Trả lời:* Từ 01/07/2025 theo Nghị quyết `202/2025/QH15` và `1666/NQ-UBTVQH15`, tỉnh Hưng Yên hợp nhất với tỉnh Thái Bình, bỏ cấp huyện, gồm 104 đơn vị cấp xã (11 phường, 93 xã) và có đường bờ biển. Nhóm kiểm chứng bằng 3 chốt chặn: (1) Khung tọa độ trải dài ra tận bờ biển Tiền Hải – Thái Thụy (`106,65°Đ`); (2) Số lượng feature trong `wards.geojson` đúng bằng `104`; (3) Tổng diện tích cộng dồn khớp đúng `2.514,81 km²` và tổng dân số cộng dồn khớp đúng `3.567.943 người` (`sai số = 0`).
2. **Câu 2: Nguồn dân số lấy từ đâu, năm nào? Có xã/phường nào bị thiếu phải ước tính không?**
   - *Trả lời:* Dân số được thu thập tự động từ Cổng thông tin Bản đồ sáp nhập ĐVHC của Cục Đo đạc, Bản đồ và Thông tin địa lý Việt Nam (`sapnhap.bando.com.vn`), căn cứ theo số liệu công bố tại Nghị quyết `1666/NQ-UBTVQH15` (`population_year = 2025`). Toàn bộ **104/104 xã/phường đều có số liệu chính thức**, **0 xã bị `null`**, không phải nội suy hay ước tính bất kỳ xã nào.
3. **Câu 3: Năm 2026 tỉnh Hưng Yên có chủ trương nâng 36 xã lên phường, vì sao bản đồ vẫn để 11 phường và 93 xã?**
   - *Trả lời:* Nhóm đã tra cứu Nghị quyết `52/NQ-HĐND` (07/2026) và Đề án `455/ĐA-UBND` (12/2026) của tỉnh Hưng Yên. Theo Luật Tổ chức chính quyền địa phương, việc thành lập phường phải do **Ủy ban Thường vụ Quốc hội** ban hành Nghị quyết mới có hiệu lực pháp lý; hiện đề án mới ở bước trình Trung ương xem xét nên danh mục pháp lý đang có hiệu lực vẫn là 11 phường, 93 xã. Hơn nữa, đề án nâng cấp *nguyên trạng* 36 xã nên ranh giới 104 polygon hoàn toàn giữ nguyên.
4. **Câu 4: Ghép dân số vào GeoJSON bằng tên xã rất dễ lỗi dấu tiếng Việt (như `Thuỵ` vs `Thụy`) hoặc trùng tên, nhóm xử lý thế nào?**
   - *Trả lời:* Nhóm **không ghép theo chuỗi tên xã** mà ghép theo khóa chính **`ward_code` 5 chữ số chuẩn quốc gia** (`"11953"` .. `"13279"`), đồng thời truy xuất dân số trực tiếp qua định danh `gisServerId` (`malk`) của từng polygon gốc. Nhờ đó tránh được 100% lỗi khác kiểu bỏ dấu Unicode (`Thuỵ`/`Thụy`, `Hoà`/`Hòa`) và đạt tỷ lệ khớp 104/104 ngay từ lần đầu.
5. **Câu 5: File `wards.geojson` chứa 104 đa giác chi tiết của cả tỉnh, đưa lên WebGL của WeMap có nặng không?**
   - *Trả lời:* File `wards.geojson` có dung lượng **`6,90 MiB`** (dưới ngưỡng cảnh báo 10 MB của dự án), và khi truyền qua FastAPI đã bật `GZipMiddleware` (do P3 cấu hình) dung lượng truyền mạng giảm xuống chỉ còn khoảng **~1,5–2 MB**, đồng thời WeMap GL JS render bằng WebGL `fill`/`line` layer nên thao tác zoom, pan và hover hoàn toàn mượt ở 60 FPS mà không phải làm méo ranh giới bằng thuật toán simplify mạnh.
