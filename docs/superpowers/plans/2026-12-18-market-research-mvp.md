# Market Research MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng web dashboard bản đồ WeMap hiển thị đủ 6 nhóm dữ liệu (ranh giới tỉnh, xã/phường, dân số theo xã/phường, đường phố, PoI, công ty có tọa độ) cho 01 tỉnh, kèm slide + báo cáo + demo.

**Architecture:** Dữ liệu làm sạch dạng GeoJSON đặt trong `data/processed/`; FastAPI phục vụ manifest + file tĩnh; React + Vite + WeMap GL JS đọc manifest, thêm Source/Layer GeoJSON và vẽ biểu đồ từ dữ liệu thật. Không dùng database.

**Tech Stack:** Python 3.11+ (script chuẩn + geopandas khi cần), FastAPI, React 19 + Vite, `wemap-gl-js`, ECharts (P5), Git.

**Spec:** `docs/01-de-bai-va-pham-vi.md`, `docs/03-du-lieu-va-schema.md`, `docs/04-phan-cong-5-nguoi.md`, `docs/05-ke-hoach-thoi-gian.md`.

## Global Constraints

- Tọa độ GeoJSON WGS84, thứ tự `[lng, lat]`; mọi file là `FeatureCollection` UTF-8.
- Tên file cố định: `province.geojson`, `wards.geojson`, `roads.geojson`, `pois.geojson`, `companies.geojson`, `layers.json`.
- Trường dữ liệu và giá trị enum đúng `scripts/schema.py` và `docs/03`.
- Không commit token/API key hoặc file `.env`; chỉ commit `.env.example`.
- `python scripts/check_data.py` phải báo 0 lỗi trước khi merge dữ liệu; `npm run build` phải thành công trước khi merge frontend.
- Mỗi người chỉ sửa file thuộc phạm vi của mình (xem `CONTRIBUTING.md`).
- `companies.geojson` chỉ chứa điểm có `geocode_status` thuộc `exact`, `approximate`, `manual`; điểm `failed` giữ ở file thô.

## Review Focus

- Tọa độ bị nhập ngược `[lat, lng]` hoặc nằm ngoài tỉnh: `check_data.py` phải báo lỗi và P4 phải thấy điểm nằm đúng tỉnh trên bản đồ.
- File quá lớn (>30 MB) làm bản đồ lag: P2 phải simplify/lọc trước khi giao; P3 đo kích thước.
- Xã/phường thiếu dân số hoặc `ward_code` không khớp: dùng `null` + `source_population` ghi rõ, không tự bịa số; choropleth phải xử lý `null` (màu xám riêng).
- Token chưa có hoặc hết hạn: frontend hiện hướng dẫn thay vì trang trắng; P3 có phương án key dự phòng.
- Đổi style bản đồ làm mất layer riêng: nếu dùng `WeStyleSelector`, phải thêm lại source/layer sau `style.load`; nếu không làm kịp thì không đưa nút đổi style.

## File Structure

- `data/processed/*.geojson`, `data/processed/layers.json` — nguồn dữ liệu duy nhất backend phục vụ.
- `scripts/schema.py` — nguồn sự thật cho kiểm tra dữ liệu (đã có).
- `scripts/check_data.py`, `scripts/build_manifest.py` — kiểm tra + manifest (đã có).
- `scripts/fetch_osm.py`, `scripts/clean_roads_pois.py`, `scripts/geocode_companies.py`, `scripts/join_population.py` — script dữ liệu do P1/P2 viết khi làm.
- `backend/app/main.py` — API `/api/health`, `/api/layers`, static `/data/*` (đã có).
- `frontend/src/App.jsx` — gọi manifest, giữ state lớp/bộ lọc (P4 sở hữu chính).
- `frontend/src/components/MapView.jsx` — khởi tạo WeMap, thêm Source/Layer, popup (P4).
- `frontend/src/components/SidePanel.jsx` — danh sách lớp, bộ lọc, thẻ số liệu (P5 tạo).
- `frontend/src/components/Charts.jsx` — biểu đồ ECharts (P5 tạo).
- `docs/qa-checklist.md` — checklist kiểm thử (P5 tạo).
- `deliverables/` — slide.pdf, report.pdf, video demo hoặc link (P5).

### Task 1: Token WeMap + backend phục vụ dữ liệu mẫu (P3, Ngày 1–2)

**Files:**
- Create (local, không commit): `frontend/.env`, `backend/.env`
- Verify: `backend/app/main.py`, `frontend/.env.example`, `backend/.env.example`

**Interfaces:**
- Produces: token WeMap hợp lệ cấp cho P4/P5; `GET /api/health` → `{"status":"ok"}`; `GET /api/layers` trả manifest trong `DATA_DIR`; `GET /data/<file>` trả GeoJSON.

- [ ] **Step 1:** Tạo tài khoản/xin `accessToken` + API key WeMap. Điền `VITE_WEMAP_TOKEN` vào `frontend/.env`, `WEMAP_API_KEY` vào `backend/.env`.
- [ ] **Step 2:** Chạy `python scripts/build_manifest.py --data-dir data/samples`; chạy backend với `DATA_DIR=data/samples`; kiểm tra `http://localhost:8000/api/health` và `/api/layers` có 5 lớp.
- [ ] **Step 3:** Chạy `npm install` và `npm run dev` trong `frontend/`; xác nhận bản đồ WeMap hiện ra bằng token (chưa cần lớp dữ liệu).
- [ ] **Step 4:** Kiểm tra `git status` không thấy `.env`; thông báo token cho P4/P5 qua kênh riêng.

### Task 2: Ranh giới tỉnh + xã/phường + dân số (P1, Ngày 2–5)

**Files:**
- Create: `data/processed/province.geojson`, `data/processed/wards.geojson`
- Create/Modify: `data/raw/province/SOURCE.md`, `data/raw/wards/SOURCE.md`, `data/raw/population/SOURCE.md`
- Optional: `scripts/join_population.py` (nếu join bằng Python)

**Interfaces:**
- Consumes: `scripts/schema.py` LAYER_SPECS `province`, `wards`.
- Produces: `province.geojson` đúng trường `province_code,name,area_km2,source`; `wards.geojson` đúng trường `ward_code,name,province_code,area_km2,population,population_year,density,source_population`.

- [ ] **Step 1:** Ghi tỉnh đã chọn vào `docs/01-de-bai-va-pham-vi.md` mục 3.
- [ ] **Step 2:** Tạo `province.geojson` + `wards.geojson` (chưa dân số: `population=null`, `density=null`, `population_year=null`, `source_population="Chưa có số liệu"`); chạy `python scripts/check_data.py --partial` → 2 file OK.
- [ ] **Step 3:** Ghi nguồn dân số + năm vào `SOURCE.md`; join theo `ward_code`; tính `density = round(population / area_km2, 1)` nếu có dữ liệu.
- [ ] **Step 4:** Đối chiếu tổng dân số các xã với tổng tỉnh, ghi sai số vào báo cáo; chạy lại `check_data.py --partial` → 0 lỗi.
- [ ] **Step 5:** Commit các file trên (không commit file thô lớn) với message `feat(data): add province wards population`.

### Task 3: Đường phố + PoI (P2, Ngày 2–5)

**Files:**
- Create/Modify: `scripts/fetch_osm.py`, `scripts/clean_roads_pois.py` (nếu cần)
- Create: `data/processed/roads.geojson`, `data/processed/pois.geojson`, `data/raw/roads/SOURCE.md`, `data/raw/pois/SOURCE.md`

**Interfaces:**
- Produces: `roads.geojson` (`osm_id,name,highway,surface,is_alley,source`), `pois.geojson` (`osm_id,name,category,raw_type,address,source`), `category` thuộc `POI_CATEGORIES`.

- [ ] **Step 1:** Query/tải OSM `way["highway"]` và PoI trong ranh giới tỉnh; lưu thô vào `data/raw/roads/`, `data/raw/pois/`.
- [ ] **Step 2:** Xuất 2 file đúng schema, gắn `is_alley` theo quy tắc `docs/03` mục 3.3; chạy `python scripts/check_data.py --partial` → 0 lỗi.
- [ ] **Step 3:** Nếu file >20 MB: simplify hoặc lọc bớt đường nhỏ; đo lại kích thước và ghi vào báo cáo.
- [ ] **Step 4:** Ghi `SOURCE.md` (OSM + ngày tải + ODbL); commit `feat(data): add roads and pois`.

### Task 4: Danh sách công ty + geocode tọa độ (P2, Ngày 4–9; P3 hỗ trợ key/cache)

**Files:**
- Create: `data/raw/companies/companies.csv` (hoặc json), `data/raw/companies/SOURCE.md`, `data/raw/companies/geocode_cache.json`
- Create/Modify: `scripts/geocode_companies.py`
- Create: `data/processed/companies.geojson`

**Interfaces:**
- Consumes: `WEMAP_API_KEY` từ `backend/.env` hoặc `scripts/.env`; endpoint WeMap `https://apis.wemap.asia/v2/geocode-2/search?q=<địa chỉ>&limit=1&key=<key>`.
- Produces: `companies.geojson` trường `company_id,name,tax_code,sector,address,ward_code,geocode_status,source`; chỉ chứa `exact|approximate|manual`.

- [ ] **Step 1:** Thu thập 100–300 công ty đa ngành (tên, mã số thuế, ngành, địa chỉ) từ nguồn công khai; lưu `companies.csv` + `SOURCE.md`.
- [ ] **Step 2:** Viết `scripts/geocode_companies.py`: đọc CSV, gọi WeMap Geocoder, lưu cache theo `company_id`/địa chỉ, ghi tọa độ + `geocode_status`; giới hạn tốc độ ~2 request/giây.
- [ ] **Step 3:** Kiểm tra thủ công 30 điểm trên bản đồ; sửa tay điểm sai thành `manual`; bỏ các điểm `failed` khỏi file processed.
- [ ] **Step 4:** Chạy `python scripts/check_data.py --partial` → 0 lỗi; ghi số lượng + tỷ lệ trạng thái vào báo cáo; commit `feat(data): add companies with geocoded coordinates`.

### Task 5: Chốt manifest + kiểm tra tích hợp backend (P3, Ngày 5, 10)

**Files:**
- Modify: `backend/app/main.py` (chỉ khi cần sửa lỗi), `backend/README` nếu thiếu hướng dẫn (trong `docs/06`)
- Generate: `data/processed/layers.json`

**Interfaces:**
- Consumes: 5 file GeoJSON từ Task 2–4.
- Produces: `layers.json` `complete: true`; API trả đủ 5 layer.

- [ ] **Step 1:** Chạy `python scripts/check_data.py` → 0 lỗi; chạy `python scripts/build_manifest.py` → “Đủ 5 file / 6 nhóm dữ liệu.”
- [ ] **Step 2:** Chạy backend với `DATA_DIR=data/processed`; kiểm tra `/api/layers` `province` đúng tên tỉnh, `layers` có 5 phần tử; tải thử 1 file `/data/wards.geojson`.
- [ ] **Step 3:** Thử clone repo sạch ở thư mục tạm, làm theo `README.md`/`docs/06` đến khi bản đồ chạy; sửa tài liệu nếu thiếu bước.
- [ ] **Step 4:** Commit `feat(backend): finalize manifest and run guide`.

### Task 6: Bản đồ WeMap hiển thị đủ lớp + tương tác (P4, Ngày 3–9)

**Files:**
- Modify: `frontend/src/components/MapView.jsx`, `frontend/src/App.jsx`, `frontend/src/styles.css`
- Create: `frontend/src/map/layers.js` (style expressions theo lớp)

**Interfaces:**
- Consumes: `manifest.layers[i]` (`id`, `file`, `url`, `mapLayerType`); GeoJSON qua `fetch(API_BASE_URL + layer.url)`.
- Produces: prop `MapView({ layers, visibleIds, poiCategory, companySector })`; source/layer ID cố định: `src-<id>` và `layer-<id>` cho `id` thuộc `province|wards|roads|pois|companies`.

- [ ] **Step 1:** Viết `loadLayers(map, manifest, filters)`: sau `map.on('load'/'style.load')`, với mỗi layer đang bật thêm source `src-<id>` và layer `layer-<id>`:
  - `province`: `fill` + `line` viền.
  - `wards`: `fill` màu theo `density`/`population` dùng `match`/`step` expression; `null` → màu xám; viền mảnh.
  - `roads`: `line`; `is_alley=true` nét mảnh/nhạt hơn.
  - `pois`: `circle` màu theo `category`.
  - `companies`: `circle` màu khác biệt, bán kính theo zoom.
- [ ] **Step 2:** Fit bounds theo `province.geojson`; thêm nút “Về toàn tỉnh”; xử lý click từng layer mở popup (tên + thuộc tính chính).
- [ ] **Step 3:** Bật/tắt lớp bằng `map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')`; lọc PoI/công ty bằng `map.setFilter` theo `category`/`sector`.
- [ ] **Step 4:** Kiểm tra trên trình duyệt: đủ 6 nhóm dữ liệu, không lỗi đỏ console; `npm run build` thành công; commit `feat(map): render all data layers`.

### Task 7: Dashboard biểu đồ + bộ lọc + QA (P5, Ngày 1–11)

**Files:**
- Create: `frontend/src/components/SidePanel.jsx`, `frontend/src/components/Charts.jsx`, `docs/qa-checklist.md`
- Modify: `frontend/package.json` (thêm `echarts`), `frontend/src/App.jsx` (phối hợp P4)

**Interfaces:**
- Consumes: `manifest.layers`, GeoJSON `wards.geojson` + `companies.geojson` từ API.
- Produces: biểu đồ top 10 xã/phường theo dân số, cơ cấu công ty theo ngành, tổng số liệu; bộ lọc `poiCategory`, `companySector` truyền lên `MapView`.

- [ ] **Step 1:** Cài `npm install echarts`; tạo component biểu đồ đọc dữ liệu GeoJSON thật; xử lý trường hợp chưa có dữ liệu.
- [ ] **Step 2:** Tạo `SidePanel` hiển thị danh sách lớp có checkbox bật/tắt, bộ lọc, thẻ số liệu; responsive ở 1366×768 và 390×844.
- [ ] **Step 3:** Viết `docs/qa-checklist.md`: kiểm tra bản đồ, lớp, popup, filter, biểu đồ, responsive, lỗi mạng, token thiếu; ghi trạng thái + ảnh bug.
- [ ] **Step 4:** `npm run build` thành công; commit `feat(dashboard): add charts filters and qa checklist`.

### Task 8: Tính năng P1 (tuỳ chọn — P4, Ngày 9–13)

**Files:** Modify `frontend/src/components/MapView.jsx`

- [ ] **Step 1:** Thêm `wemapgl.WeGeocoder` với `provider: wemapgl.weGeoCoderProvider({ version: 2 })`, gắn control góc trên trái; kiểm tra tìm kiếm + bay tới kết quả.
- [ ] **Step 2:** (Nếu còn thời gian) Thêm `WeStyleSelector`; khi style đổi, thêm lại toàn bộ source/layer đang bật trong `style.load`.
- [ ] **Step 3:** Nếu không kịp hoặc lỗi: gỡ nút/không đưa vào demo; ghi rõ trong báo cáo. `npm run build` thành công; commit.

### Task 9: Đóng gói slide, báo cáo, demo (P5 + cả nhóm, Ngày 11–19)

**Files:**
- Create: `deliverables/slide.pdf`, `deliverables/report.pdf`, `deliverables/README.md` (link video/demo), `docs/screenshots/`

- [ ] **Step 1:** Thu nội dung từng phần từ P1–P4 (mục dữ liệu, kiến trúc, giao diện); P5 biên tập theo dàn ý `docs/07`.
- [ ] **Step 2:** Chụp màn hình bản đồ đủ lớp + biểu đồ + popup, lưu vào `docs/screenshots/`; đưa vào slide/báo cáo.
- [ ] **Step 3:** Dry run lần 1 Ngày 15; ghi lỗi; sửa; dry run lần 2 Ngày 18; quay video dự phòng.
- [ ] **Step 4:** Kiểm tra danh sách nộp theo `docs/07` mục 5; xác nhận repo không có token; nộp.