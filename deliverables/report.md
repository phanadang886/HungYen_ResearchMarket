# Báo cáo cuối kỳ: Hệ thống Market Research – Bản đồ dữ liệu tỉnh Hưng Yên (WeMap SDK)

**Tỉnh thực hiện:** Hưng Yên (mã 33, địa bàn sau sáp nhập 01/07/2025 theo NQ 202/2025/QH15 & NQ 1666/NQ-UBTVQH15)  
**Nhóm thực hiện (5 thành viên):** P1 – Minh Tuấn · P2 – Viết Cường · P3 – Phan Anh · P4 – Minh Quân · P5 – Tuấn Anh  
**Ngày hoàn thiện:** 28/12/2026

---

## 1. Mở đầu

### 1.1. Lý do chọn tỉnh Hưng Yên
Hưng Yên là địa bàn chiến lược kết nối trục Hà Nội – Hải Phòng, có tốc độ phát triển mạnh về công nghiệp, hạ tầng giao thông và đô thị hóa. Sau đợt sắp xếp đơn vị hành chính năm 2025 (có hiệu lực từ 01/07/2025, hợp nhất thêm địa bàn tỉnh Thái Bình cũ), không gian phát triển, quy mô dân số và mạng lưới doanh nghiệp của tỉnh mở rộng đáng kể (`2.514,81 km²`, `104` xã/phường, `3.567.943` người). Do đó, việc xây dựng bản đồ khảo sát thị trường trên địa bàn **Hưng Yên mới** mang lại giá trị thực tiễn cao hơn so với dữ liệu hành chính cũ.

### 1.2. Mục tiêu và phạm vi
Xây dựng ứng dụng web dashboard bản đồ **Market Research** dựa trên **WeMap GL JS**, trực quan hóa đầy đủ **6 nhóm dữ liệu**:
1. Địa giới hành chính tỉnh
2. Các xã/phường trong tỉnh
3. Dân số & mật độ phân bố theo xã/phường
4. Hệ thống đường phố, ngõ ngách
5. Các điểm tiện ích quan tâm (PoI)
6. Các doanh nghiệp trong tỉnh (có tọa độ)

Phạm vi ưu tiên: hoàn thành toàn bộ tính năng **P0** (bản đồ, 5 lớp GeoJSON, bật/tắt độc lập, choropleth, popup click chi tiết, bộ lọc tiếng Việt, tìm kiếm, 3 biểu đồ thống kê thật, chạy theo README, bảo mật không lộ token), đồng thời bổ sung cấu hình deploy **P1** (Render/Vercel) và chế độ bản đồ **"Nền trơn"** chạy offline khi mất mạng.

### 1.3. Phân công nhóm

| Mã | Thành viên | Vai trò chính |
|---|---|---|
| P1 | Minh Tuấn | Dữ liệu nền (địa giới tỉnh, xã/phường, dân số) |
| P2 | Viết Cường | Dữ liệu lớp động (đường phố, PoI, 240 doanh nghiệp + geocode) |
| P3 | Phan Anh | Backend FastAPI, tích hợp, quản lý token & bảo mật, cấu hình deploy |
| P4 | Minh Quân | Thiết kế UI/UX, bản đồ WeMap GL JS, layer/popup/zoom/filter |
| P5 | Tuấn Anh | Dashboard ECharts, kiểm thử QA, báo cáo & kịch bản demo |

---

## 2. Dữ liệu

### 2.1. Tổng hợp 5 file GeoJSON / 6 nhóm dữ liệu

| File | Nhóm dữ liệu | Loại hình học | Số bản ghi | Dung lượng gốc | Dung lượng GZip | Lỗi schema |
|---|---|---|---:|---:|---:|---:|
| `province.geojson` | Ranh giới tỉnh | `MultiPolygon` | `1` | 75,165 B (0,07 MiB) | 7,517 B (-90,0%) | `0` |
| `wards.geojson` | Xã/phường & dân số | `MultiPolygon` | `104` | 7,240,009 B (6,90 MiB) | 587,088 B (-91,9%) | `0` |
| `roads.geojson` | Đường phố, ngõ ngách | `LineString`, `MultiLineString` | `85,655` | 20,876,865 B (19,91 MiB) | 1,896,396 B (-90,9%) | `0` |
| `pois.geojson` | Điểm PoI (8 nhóm) | `Point` | `3,345` | 790,613 B (0,75 MiB) | 86,504 B (-89,1%) | `0` |
| `companies.geojson` | Doanh nghiệp | `Point` | **`240`** | 580,194 B (0,55 MiB) | — | `0` |

*Hệ tọa độ chung: `EPSG:4326` (WGS84, thứ tự `[lng, lat]`), mã hóa UTF-8, định dạng GeoJSON `FeatureCollection`. Kiểm định tự động bằng `python scripts/check_data.py` đạt **`0 lỗi`** (`83,767` cảnh báo không chặn chủ yếu do OSM thiếu tên đường/PoI và kích thước file đường gốc >10 MB).*

### 2.2. Nguồn dữ liệu và quy trình làm sạch

- **Địa giới tỉnh & xã/phường (P1):** lấy từ cơ sở dữ liệu hành chính sau sáp nhập 01/07/2025 (`vietnamese-provinces-database` / `sapnhap.bando.com.vn`, NQ 202/2025/QH15 & NQ 1666/NQ-UBTVQH15). Chuẩn hóa hình học bằng `shapely.make_valid` (0 lỗi tự cắt), tính lại `area_km2` (`2.514,81 km²`), bảo đảm `104` `ward_code` duy nhất.
- **Dân số cấp xã/phường (P1):** thu thập từ `sapnhap.bando.com.vn` (NQ 1666/NQ-UBTVQH15, năm `2025`). Ghép theo `ward_code` bằng `scripts/join_population.py`, tính `density = round(population / area_km2, 1)`. Kết quả: đủ **104/104** đơn vị (`0` null), tổng **`3.567.943`** người (sai số `0`), mật độ TB **`1.418,8`** người/km².
- **Đường phố & PoI (P2):** truy vấn OpenStreetMap qua Overpass API (`© OpenStreetMap contributors, ODbL 1.0`), cắt theo ranh giới tỉnh Hưng Yên mới. Loại trùng `osm_id`, gắn `is_alley` (`78.513/85.655` = `91,7%` ngõ/ngách), chuẩn hóa PoI về đúng `8` nhóm (`education`, `health`, `food`, `retail`, `government`, `transport`, `tourism`, `other`). Đã thử nghiệm simplify `roads.geojson` ở mức tolerance `10 m` giảm `39,26%` số đỉnh (từ `340.644` xuống `206.894`).
- **Doanh nghiệp & geocoding (P2):** tổng hợp từ Ban Quản lý các KCN tỉnh Hưng Yên, hồ sơ công khai Sở Công Thương / Sở NN&MT, CSDL doanh nghiệp Phòng ĐKKD và tra cứu mã số thuế công khai. Bản chốt cuối ngày `27/12/2026` gồm **`240 doanh nghiệp`** (`240` `company_id` và `240` `tax_code` duy nhất). Geocoding qua WeMap Geocoding API v2 (có cache, throttle ~2 req/s, retry 429/5xx, tắt redirect chống lộ key), kết hợp kiểm tra thủ công (`236` `approximate`, `4` `manual`, `0` `failed`). Chồng xếp không gian xác nhận **240/240 điểm nằm trong đúng đa giác xã/phường** (phủ `82/104` ĐVHC).

---

## 3. Thiết kế hệ thống

### 3.1. Kiến trúc tổng thể
Hệ thống theo kiến trúc **file tĩnh + API tối giản (không database)**:
`Nguồn thô (OSM, NQ 1666, BQL KCN, WeMap Geocoder)` → `Python Scripts / QGIS` → `data/processed/*.geojson + layers.json` → `Backend FastAPI (GZip, Cache-Control, CORS)` → `Frontend React + Vite + WeMap GL JS + ECharts`.

### 3.2. Lý do lựa chọn công nghệ
- **Không dùng PostGIS/Docker:** giảm độ phức tạp vận hành cho nhóm 5 người, dễ debug (mở trực tiếp file GeoJSON), hỗ trợ demo offline hoàn toàn khi chuyển sang chế độ **"Nền trơn"**.
- **FastAPI + `GZipMiddleware`:** đăng ký `GZipMiddleware` trước `CORSMiddleware` (thứ tự LIFO của Starlette) đảm bảo cả phản hồi nén và preflight đều giữ header CORS; nén GZip giảm tổng băng thông 5 lớp dữ liệu khoảng **91%**.
- **React + Vite + WeMap GL JS + ECharts:** tách riêng module `frontend/src/map/layers.js` (styling, zoom interpolation, popup data) và `frontend/src/map/stats.js` (tổng hợp biểu đồ thuần túy), giúp dễ viết unit test tự động bằng Node built-in test runner (`node --test`).

---

## 4. Cài đặt và chức năng đã triển khai

### 4.1. Hướng dẫn chạy local
1. **Backend:** tại `backend/`, tạo `.venv`, cài `requirements.txt`, cấu hình `DATA_DIR=data/processed` và chạy `.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000`.
2. **Frontend:** tại `frontend/`, chạy `npm.cmd ci`, tùy chọn điền `VITE_WEMAP_TOKEN` trong `frontend/.env`, chạy `npm.cmd run dev -- --strictPort` (cổng `5173`) hoặc `npm.cmd run build; npm.cmd run preview` (cổng `4173`).
3. **Kiểm tra tự động:** `python scripts/check_data.py`, `python scripts/build_manifest.py`, `python scripts/check_security.py`, `backend\.venv\Scripts\python.exe -m unittest discover -s backend/tests -v`, `node --test frontend/tests/frontend.test.mjs`, `scripts/smoke_test_backend.ps1`, `scripts/verify_deploy_ready.ps1`.

### 4.2. Các chức năng hoàn thiện
- **Bản đồ nền kép:** WeMap GL JS (online có token) và **"Nền trơn"** (offline 100% không cần Internet/token).
- **Quản lý 5 lớp độc lập:** công tắc bật/tắt, bộ đếm `x/5 đang bật`, khôi phục lớp tự động khi đổi nền (`style.load`).
- **Choropleth & Popup:** tô màu xã/phường theo `Mật độ dân số`, `Dân số` hoặc `Màu cơ bản`; hover tooltip trên xã/phường; **popup click chi tiết cho cả 4 lớp đối tượng** (`companies > pois > roads > wards`), tự động đóng khi tắt lớp, chống XSS bằng DOM API (`textContent`).
- **Tối ưu hiển thị theo zoom:** ẩn ngõ/ngách dưới zoom `11.5`, nội suy kích thước chấm PoI/công ty và độ dày đường theo zoom tránh rối bản đồ.
- **Bộ lọc & tìm kiếm:** lọc PoI đủ 8 nhãn tiếng Việt, lọc công ty theo ngành, tìm kiếm địa điểm theo tên (bay tới vùng/điểm), nút `⌖` về toàn tỉnh.
- **Dashboard thống kê:** 3 biểu đồ cột ngang ECharts (Top 10 dân số xã/phường, Cơ cấu 240 doanh nghiệp theo ngành, 3.345 PoI theo nhóm), bảng số lượng + tỷ lệ %, ghi nguồn chuẩn (`ODbL 1.0`), nút mở rộng bảng trên desktop (`⤢`/`⤡`).
- **Khả năng truy cập & responsive:** gán đầy đủ `id`/`name` cho mọi input/select, nút thu gọn mobile đạt kích thước chạm `44×44px`, bố cục chuẩn ở `1366×768`, `768×1024`, `390×844`.

---

## 5. Kết quả kiểm định và phân tích thống kê

### 5.1. Top 10 xã/phường đông dân nhất (năm 2025)

| Hạng | Đơn vị hành chính | Mã ĐVHC | Dân số (người) | Diện tích (km²) | Mật độ (người/km²) |
|:-:|:---|---:|---:|---:|---:|
| 1 | Phường Trần Lãm | 12454 | 92,136 | 34.63 | 2,660.6 |
| 2 | Xã Như Quỳnh | 12004 | 77,703 | 27.32 | 2,844.2 |
| 3 | Xã Yên Mỹ | 12073 | 75,876 | 33.12 | 2,290.9 |
| 4 | Phường Phố Hiến | 11953 | 68,982 | 21.50 | 3,208.5 |
| 5 | Phường Thái Bình | 13225 | 67,922 | 28.03 | 2,423.2 |
| 6 | Phường Mỹ Hào | 12103 | 57,676 | 28.36 | 2,033.7 |
| 7 | Xã Hưng Hà | 12586 | 54,891 | 38.93 | 1,410.0 |
| 8 | Xã Thái Thuỵ | 12826 | 51,837 | 35.50 | 1,460.2 |
| 9 | Xã Quỳnh Phụ | 12472 | 51,820 | 31.98 | 1,620.4 |
| 10 | Xã Đông Hưng | 12688 | 49,134 | 24.95 | 1,969.3 |

*Xã/phường có mật độ dân số cao nhất:* **Phường Trần Hưng Đạo** (`4.898,8` người/km², `45.657` dân / `9,32 km²`).  
*Xã/phường ít dân nhất:* **Xã Tây Thuỵ Anh** (`16.565` dân).

### 5.2. Cơ cấu 240 doanh nghiệp theo ngành nghề

| Ngành nghề | Số lượng | Tỷ lệ (%) |
|---|---:|---:|
| Sản xuất | 136 | 56.7% |
| Thương mại | 39 | 16.3% |
| Xây dựng | 18 | 7.5% |
| Bất động sản | 17 | 7.1% |
| Dịch vụ | 13 | 5.4% |
| Vận tải | 5 | 2.1% |
| Logistics | 4 | 1.7% |
| Năng lượng | 4 | 1.7% |
| Môi trường | 2 | 0.8% |
| Chưa xác định | 2 | 0.8% |
| **Tổng** | **240** | **100.0%** |

Nhận xét: khu vực **Sản xuất** chiếm ưu thế tuyệt đối (**56,7%**), phản ánh đặc trưng phát triển khu công nghiệp dày đặc tại Hưng Yên (như Phố Nối, Yên Mỹ, Thăng Long II, Như Quỳnh...). Doanh nghiệp phủ rộng trên **82/104** xã/phường.

### 5.3. Phân bố 3.345 điểm PoI theo 8 nhóm

| Nhóm PoI | Số lượng | Tỷ lệ (%) |
|---|---:|---:|
| Khác (`other`) | 1,145 | 34.2% |
| Bán lẻ (`retail`) | 822 | 24.6% |
| Giao thông (`transport`) | 411 | 12.3% |
| Giáo dục (`education`) | 241 | 7.2% |
| Ăn uống (`food`) | 239 | 7.1% |
| Cơ quan hành chính (`government`) | 176 | 5.3% |
| Y tế (`health`) | 165 | 4.9% |
| Du lịch (`tourism`) | 146 | 4.4% |
| **Tổng** | **3,345** | **100.0%** |

### 5.4. Kết quả kiểm thử chất lượng & bảo mật
- Toàn bộ 10 lỗi ghi nhận trong QA (`BUG-01` → `BUG-10`) đã được khắc phục trên `develop` (`0` lỗi P0/P1/P2 còn mở).
- `backend/tests/test_api.py`: **7/7 OK**; `frontend/tests/frontend.test.mjs`: **5/5 OK**; `npm run build`: **0 lỗi**; `check_data.py`: **0 lỗi**; `check_security.py`: **0 lỗi**.
- Sự cố bảo mật commit `0806eeb` (lỡ ghi khóa 30 ký tự vào `.env.example`) đã được script `check_security.py` phát hiện, xóa sạch trong PR #26 và cảnh báo thu hồi khóa cũ trên dashboard WeMap.

---

## 6. Hạn chế và bài học kinh nghiệm

1. **Giới hạn của WeMap SDK:** theo tài liệu công khai, WeMap cung cấp bản đồ nền, SDK vẽ GeoJSON và Geocoder nhưng **không có API tải ranh giới hành chính, dữ liệu dân số hay danh bạ doanh nghiệp**. Nhóm phải tự thu thập, làm sạch và lưu trữ tĩnh.
2. **Độ phủ OpenStreetMap:** `82.285/85.655` đoạn đường chưa có tên, ngõ/ngách chiếm `91,7%`; nhóm PoI "Khác" chiếm `34,2%` (sân thể thao, nơi thờ tự, công viên, nhà văn hóa...).
3. **Độ chính xác tọa độ doanh nghiệp:** `236/240` bản ghi ở mức `approximate` (đúng xã/phường nhưng chưa xác nhận từng số nhà/cổng nhà máy), `4/240` điểm chỉnh tay (`manual`).
4. **Dân số & hiệu lực hành chính:** dùng snapshot năm `2025` theo NQ 1666/NQ-UBTVQH15; cần rà soát nếu có nghị quyết nâng cấp xã thành phường năm 2026 trở về sau.
5. **Bài học quản trị Git & bảo mật:** không bao giờ commit `.env.example` có giá trị thật; cần chạy `scripts/check_security.py` và `scripts/check_data.py` trước khi merge PR; nên chia file sở hữu độc lập (`CONTRIBUTING.md`) để hạn chế xung đột.

---

## 7. Kết luận và hướng phát triển

Dự án đã hoàn thành đầy đủ mục tiêu **Market Research** cho tỉnh Hưng Yên (mã 33) sau sáp nhập 2025: hệ thống chạy ổn định cục bộ, tích hợp 6 nhóm dữ liệu thật (`104` xã/phường, `3.567.943` dân, `85.655` đoạn đường, `3.345` PoI, `240` doanh nghiệp), nén GZip tối ưu ~91% băng thông, tương tác mượt trên máy tính và điện thoại, đồng thời hỗ trợ chế độ offline **"Nền trơn"**.

**Hướng phát triển tiếp theo:**
- Tích hợp thêm chỉ đường (`WeRouting`) và tìm kiếm địa chỉ tự động (`WeGeocoder`).
- Xác minh thực địa và bổ sung `tax_code`/tọa độ `exact` từ Cổng thông tin quốc gia về ĐKDN.
- Mở rộng thành khung đa tỉnh (thay bộ 5 file GeoJSON và chạy lại `build_manifest.py`).
- Triển khai chính thức lên Render + Vercel khi có tài khoản cloud dài hạn.

---

## 8. Tài liệu tham khảo

- WeMap Web SDK & REST API Documentation: https://docs.wemap.asia/
- OpenStreetMap & Overpass API (`© OpenStreetMap contributors, ODbL 1.0`): https://www.openstreetmap.org/
- Nghị quyết 202/2025/QH15 & Nghị quyết 1666/NQ-UBTVQH15 (tra cứu tại `sapnhap.bando.com.vn`).
- Tài liệu FastAPI (https://fastapi.tiangolo.com/), React (https://react.dev/), Vite (https://vite.dev/), Apache ECharts (https://echarts.apache.org/).

---

## 9. Phụ lục

- **Bảng phân công & bằng chứng PR:** [`deliverables/phan-cong.md`](phan-cong.md)
- **Kịch bản demo & Q&A:** [`deliverables/demo-script.md`](demo-script.md)
- **QA Checklist (v5):** [`docs/qa-checklist.md`](../docs/qa-checklist.md)
- **Báo cáo kiểm định chốt dữ liệu:** [`docs/data-final-freeze-check.md`](../docs/data-final-freeze-check.md)
- **Báo cáo kiểm định repo & hệ thống cuối:** [`docs/p3-final-repo-audit.md`](../docs/p3-final-repo-audit.md)
- **Nguồn dữ liệu gốc:** `data/raw/{province,wards,population,roads,pois,companies}/SOURCE.md`
- **Ảnh chụp màn hình minh chứng:** `docs/screenshots/`
