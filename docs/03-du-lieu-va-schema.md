# 03. Dữ liệu và schema

Tài liệu này là **hợp đồng dữ liệu** giữa P1/P2 (Minh Tuấn, Viết Cường – tạo dữ liệu), P3 (Phan Anh – backend) và P4/P5 (Minh Quân, Tuấn Anh – frontend). Muốn đổi tên file hoặc tên trường, phải thống nhất cả nhóm và cập nhật tài liệu này trước.

## 1. Nguyên tắc chung

- Chuẩn: **GeoJSON RFC 7946**, hệ tọa độ **WGS84 (EPSG:4326)**.
- Tọa độ luôn theo thứ tự **`[kinh độ (lng), vĩ độ (lat)]`**.
- Mỗi file là một `FeatureCollection`; mỗi đối tượng là một `Feature` có `properties` và `geometry`.
- Tiếng Việt có dấu giữ nguyên (UTF-8), không mã hóa HTML.
- Mã hành chính (`province_code`, `ward_code`) lưu dạng **chuỗi** (kể cả số 0 ở đầu).
- Dữ liệu thô để ở `data/raw/<lop>/`; dữ liệu đã xử lý để ở `data/processed/`.
- Tên file cố định, chữ thường.

## 2. Bảng tổng hợp các file

| Lớp | File | Geometry | Ai tạo | Mô tả |
|---|---|---|---|---|
| Địa giới tỉnh | `province.geojson` | Polygon / MultiPolygon | P1 – Minh Tuấn | 1 feature ranh giới tỉnh Hưng Yên |
| Xã/phường + dân số | `wards.geojson` | Polygon / MultiPolygon | P1 – Minh Tuấn | Mỗi xã/phường 1 feature, đã gắn dân số |
| Đường phố | `roads.geojson` | LineString / MultiLineString | P2 – Viết Cường | Đường, ngõ, ngách, hẻm |
| PoI | `pois.geojson` | Point | P2 – Viết Cường | Trường học, bệnh viện, quán ăn, chợ... |
| Công ty | `companies.geojson` | Point | P2 – Viết Cường | Doanh nghiệp có tọa độ |
| Danh mục lớp | `layers.json` | – | Script / P3 – Phan Anh | Manifest do `build_manifest.py` sinh ra |

## 3. Schema từng lớp

### 3.1. `province.geojson`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `province_code` | string | Có | Mã tỉnh; duy nhất |
| `name` | string | Có | Tên tỉnh/thành phố |
| `area_km2` | number | Có | Diện tích km² (>= 0) |
| `source` | string | Có | Nguồn dữ liệu |

```json
{
  "type": "FeatureCollection",
  "features": [{
    "type": "Feature",
    "properties": { "province_code": "33", "name": "Hưng Yên", "area_km2": 2514.81, "source": "OSM" },
    "geometry": { "type": "MultiPolygon", "coordinates": [ /* ... */ ] }
  }]
}
```

### 3.2. `wards.geojson`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `ward_code` | string | Có | Mã xã/phường; duy nhất; dùng để join dân số |
| `name` | string | Có | Tên xã/phường |
| `province_code` | string | Có | Mã tỉnh |
| `area_km2` | number | Có | Diện tích km² (>= 0) |
| `population` | number \| null | Có trường | Dân số; để `null` nếu chưa có số liệu |
| `population_year` | integer \| null | Có trường | Năm số liệu (1999..2100) |
| `density` | number \| null | Có trường | Mật độ = population / area_km2 (người/km²) |
| `source_population` | string \| null | Có trường | Nguồn dân số |

Quy tắc tính `density`: nếu có `population` và `area_km2 > 0` thì `density = round(population / area_km2, 1)`. Nếu thiếu dữ liệu thì để `null` cho cả `population`, `density`, `population_year` và ghi `source_population = "Chưa có số liệu"`; ghi chú trong báo cáo.

### 3.3. `roads.geojson`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `osm_id` | string | Có | ID duy nhất (ví dụ `way/123456`) |
| `name` | string | Có trường | Tên đường; rỗng `""` nếu không có tên |
| `highway` | string | Có | Giá trị gốc OSM: `primary`, `secondary`, `residential`, `service`... |
| `surface` | string \| null | Có trường | Mặt đường nếu có |
| `is_alley` | boolean | Có | `true` nếu là ngõ/ngách/hẻm |
| `source` | string | Có | Thường là `OSM` |

Quy tắc gán `is_alley` (thống nhất, ghi vào báo cáo nếu khác):
- `true` nếu `highway` thuộc `service`, `living_street`, `track`, `alley`, `footway` (xem xét);
- hoặc `highway = residential` nhưng `name` rỗng.
- Còn lại `false`.

### 3.4. `pois.geojson`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `osm_id` | string | Có | ID duy nhất (ví dụ `node/987`) |
| `name` | string | Có trường | Tên PoI; rỗng nếu không có |
| `category` | string | Có | Một trong các giá trị chuẩn hóa bên dưới |
| `raw_type` | string | Có trường | Giá trị gốc (amenity/shop/tourism...) |
| `address` | string \| null | Có trường | Địa chỉ nếu có |
| `source` | string | Có | Thường là `OSM` |

Giá trị hợp lệ của `category`:

| `category` | Gồm các loại OSM như |
|---|---|
| `education` | school, university, college, kindergarten, library |
| `health` | hospital, clinic, pharmacy, doctors, dentist |
| `food` | restaurant, cafe, fast_food, bar, pub, bakery |
| `retail` | supermarket, convenience, market, shop=* |
| `government` | townhall, police, post_office, courthouse |
| `transport` | bus_station, fuel, parking, ferry_terminal |
| `tourism` | hotel, museum, attraction, viewpoint |
| `other` | loại khác |

### 3.5. `companies.geojson`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `company_id` | string | Có | ID duy nhất (`cty_001`, hoặc mã số thuế nếu có) |
| `name` | string | Có | Tên công ty |
| `tax_code` | string | Có trường | Mã số thuế nếu có, rỗng nếu không |
| `sector` | string | Có trường | Ngành đơn giản hóa (ví dụ `Thương mại`, `Sản xuất`, `Xây dựng`, `CNTT`, `Vận tải`, `Khác`) |
| `address` | string | Có | Địa chỉ dùng để geocode |
| `ward_code` | string | Có trường | Mã xã/phường nếu xác định được, rỗng nếu không |
| `geocode_status` | string | Có | `exact`, `approximate`, `manual` (xem bên dưới) |
| `source` | string | Có | Nguồn danh sách công ty |

`geocode_status`:
- `exact`: WeMap Geocoder trả kết quả khớp địa chỉ.
- `approximate`: chỉ khớp tới phường/xã/đường, không khớp số nhà.
- `manual`: người tự đặt tọa độ sau khi kiểm tra.
- `failed`: không tìm được tọa độ. **Không đưa các điểm `failed` vào `companies.geojson`** (giữ ở file thô, ghi số lượng vào báo cáo).

Quy mô gợi ý: **100–300 công ty** đa ngành, ưu tiên các công ty lớn/đại diện, ghi rõ tiêu chí chọn mẫu. Không cần toàn bộ doanh nghiệp của tỉnh.

## 4. Manifest `layers.json`

Do script sinh tự động, không sửa tay:

```powershell
python scripts/build_manifest.py
```

Ví dụ kết quả:

```json
{
  "province": { "code": "33", "name": "Hưng Yên" },
  "updatedAt": "2026-12-18T03:00:00Z",
  "complete": true,
  "layers": [
    {
      "id": "province",
      "name": "Ranh giới tỉnh",
      "file": "province.geojson",
      "url": "/data/province.geojson",
      "mapLayerType": "fill",
      "geometryTypes": ["MultiPolygon", "Polygon"],
      "featureCount": 1,
      "fields": ["area_km2", "name", "province_code", "source"]
    }
  ]
}
```

Frontend gọi `GET {API_BASE_URL}/api/layers` để lấy manifest, sau đó tải từng file qua `{API_BASE_URL}{layer.url}`.

## 5. Nguồn dữ liệu gợi ý

Ghi lại nguồn, link, ngày tải, năm số liệu vào `data/raw/<lop>/SOURCE.md`.

| Lớp | Nguồn đề xuất | Lưu ý |
|---|---|---|
| Tỉnh, xã/phường | OSM (Overpass API / Geofabrik / quan hệ boundary), cổng thông tin tỉnh, dữ liệu giảng viên cung cấp | Với Hưng Yên: dùng địa bàn **sau sáp nhập 2025** (gồm Thái Bình cũ, 34 tỉnh, 3.321 xã/phường toàn quốc). Đối chiếu số xã/phường với nguồn chính thức. OSM có thể cũ hơn. |
| Dân số | Niên giám thống kê tỉnh, Cục Thống kê tỉnh, Tổng điều tra dân số, công bố UBND tỉnh/xã | Ghi rõ năm; ghép theo tên + mã xã/phường; ghi rõ nếu phải ước tính |
| Đường, ngõ ngách | OSM Overpass: `way["highway"]` trong ranh giới tỉnh | OSM có thể thiếu ngõ nhỏ; ghi rõ độ phủ trong báo cáo |
| PoI | OSM Overpass: `nwr["amenity"]`, `["shop"]`, `["tourism"]`, `["office"]`, `["healthcare"]`, `["leisure"]` | Giới hạn trong ranh giới tỉnh; phân loại theo bảng mục 3.4 |
| Công ty | Cổng thông tin đăng ký doanh nghiệp quốc gia, Sở KH&ĐT tỉnh, danh bạ doanh nghiệp công khai, OSM `office`/`company` | Chỉ thu thập danh bạ công khai, không vượt giới hạn truy cập; lấy mẫu 100–300 công ty |
| Tọa độ công ty | WeMap Geocoding API v2: `GET https://apis.wemap.asia/v2/geocode-2/search` | Cần API key; `q` = địa chỉ + tỉnh; dùng `viewbox`/`bounded` để ưu tiên trong tỉnh; tiết kiệm quota bằng cache |

> **Ghi chú dữ liệu Hưng Yên (P1 – Minh Tuấn kiểm tra):** số liệu tham chiếu sau sáp nhập 2025 là 2.514,81 km²; 3.567.943 người; 104 đơn vị hành chính cấp xã (11 phường, 93 xã). Cuối tháng 8/2026 HĐND tỉnh có nghị quyết tán thành chủ trương thành lập 36 phường trên cơ sở 36 xã (dự kiến 47 phường, 57 xã). P1 phải đối chiếu nguồn chính thức, xác nhận danh mục đang có hiệu lực và ghi rõ mốc hành chính + ngày hiệu lực vào `SOURCE.md`.

Lưu ý pháp lý/đạo đức:
- Dữ liệu OSM phải ghi công: `© OpenStreetMap contributors, ODbL 1.0`.
- Không dùng công cụ crawl phá hoại; tôn trọng điều khoản trang nguồn.
- Không tự bịa dữ liệu. Chỗ nào thiếu thì để `null`/ghi chú hạn chế.

## 6. Quy tắc chất lượng (script kiểm tra tự động)

Chạy:

```powershell
python scripts/check_data.py            # kiểm tra đủ 5 file
python scripts/check_data.py --partial  # khi mới có vài file
```

Script báo lỗi khi:
- Thiếu file hoặc không phải GeoJSON `FeatureCollection`.
- Sai loại geometry (ví dụ `wards.geojson` chứa Point).
- Thiếu trường bắt buộc; trường không được rỗng lại rỗng.
- Trùng `ward_code`, `osm_id`, `company_id`, `province_code`.
- Số âm ở `population`, `density`, `area_km2`; năm không hợp lệ.
- `category` / `geocode_status` không nằm trong danh sách cho phép.
- Tọa độ nằm ngoài khung Việt Nam (bắt lỗi nhập nhầm vĩ độ/kinh độ).

Cảnh báo (không chặn):
- Xã/phường chưa có `population`.
- Tên đường/PoI để rỗng (nhiều dữ liệu OSM không có tên).
- File > 10 MB (cân nhắc simplify), > 30 MB (nên xử lý).

## 7. Giới hạn cần ghi vào báo cáo

- WeMap không cung cấp API tải GeoJSON ranh giới/đường/PoI; các lớp này do nhóm tự thu thập từ nguồn khác.
- OSM có thể thiếu ngõ/ngách nhỏ hoặc dữ liệu cũ trước sáp nhập 2025; với Hưng Yên phải kiểm tra ranh giới/xã/phường theo địa bàn sau sáp nhập.
- Dân số cấp xã/phường có thể chỉ có ở một số năm, hoặc phải ước tính.
- Danh sách công ty có thể chỉ là mẫu đại diện, không đầy đủ.
- Tọa độ công ty có tỷ lệ `approximate`/`failed`; nêu rõ tỷ lệ trong báo cáo.