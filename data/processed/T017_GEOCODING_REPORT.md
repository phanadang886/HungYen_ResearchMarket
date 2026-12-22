# T017 – Báo cáo geocoding doanh nghiệp (bản hoàn thiện)

**Ngày:** 22/12/2026  
**Người phụ trách:** P2 – Viết Cường  
**Đầu vào:** `data/raw/companies/companies.csv`  
**Đầu ra:** `data/processed/companies.geojson`, `data/raw/companies/geocode_cache.json`, `data/processed/companies_geocode_review.csv`  
**Trạng thái:** Hoàn thành T017 – đã chạy batch 30 công ty qua WeMap Geocoding API v2 và kiểm định schema đạt 0 lỗi.

## 1. Kết quả tổng hợp

| Chỉ tiêu | Kết quả |
|---|---:|
| Số công ty trong CSV | 30 |
| Số GeoJSON features | 30 |
| Điểm trong ranh giới tỉnh Hưng Yên | 30/30 (100%) |
| Điểm trong polygon xã/phường được gán | 30/30 (100%) |
| Nguồn `wemap_v2` (gọi WeMap API v2 thật) | 28/30 (93,3%) |
| Nguồn `documented_fallback` (giữ dự phòng) | 2/30 (6,7%) |
| `exact` | 0 |
| `approximate` | 30 |
| `manual` | 0 |
| `failed` trong `companies.geojson` | 0 |

## 2. Nguồn và mẫu dữ liệu
- 10 bản ghi đầu (`cty_001`–`cty_010`): lấy từ CSDL doanh nghiệp tỉnh Hưng Yên (Phòng ĐKKD).
- 20 bản ghi bổ sung (`cty_011`–`cty_030`): lấy từ danh bạ tra cứu MST Thư viện Pháp luật; URL chi tiết theo từng công ty lưu tại `source_url`.
- Địa chỉ hành chính hiện hành chuẩn hóa theo Nghị quyết 1666/NQ-UBTVQH15 và danh mục `ward_code` trong `data/processed/wards.geojson`.
- Tình trạng hoạt động của các doanh nghiệp từ danh bạ thứ cấp chưa được xác minh độc lập; không mặc định toàn bộ 30 doanh nghiệp đang hoạt động.

## 3. Cấu hình và chiến lược gọi WeMap Geocoding API v2
- **Endpoint:** `https://apis.wemap.asia/v2/geocode-2/search`
- **Xác thực:** đọc `WEMAP_API_KEY` từ `backend/.env` và truyền qua query parameter `key`; API key không được in ra log, không lưu vào `geocode_cache.json` và không commit lên Git.
- **Tham số truy vấn:** `format=json`, `limit=5`, `countrycodes=vn`, `accept-language=vi`, `addressdetails=1`, `key=<WEMAP_API_KEY>` (tắt `viewbox` mặc định để khớp mẫu probe HTTP 200; hỗ trợ cờ `--use-viewbox` nếu cần).
- **Giới hạn tốc độ & độ ổn định:** giãn cách tối thiểu `0,5 giây/request` (~2 request/giây), tự động thử lại tối đa 2 lần (backoff 1s, 2s) khi gặp `HTTP 429`/`5xx`, không lưu lỗi tạm thời thành `failed` vĩnh viễn trong cache.
- **Chiến lược biến thể địa chỉ:** thử lần lượt địa chỉ hiện hành → địa chỉ gốc → địa danh rút gọn bỏ số nhà/tổ/đội → địa danh bỏ tiền tố hành chính → tên xã/phường hiện hành; lọc ứng viên nằm trong polygon tỉnh và khớp địa danh (không phân biệt dấu) hoặc nằm trực tiếp trong polygon xã/phường được gán.
- **Phân loại trạng thái:** 28/30 bản ghi `wemap_v2` khớp ở cấp địa danh/xã/phường (chưa khớp tới số nhà) nên gắn `approximate`; 2/30 bản ghi chưa khớp qua WeMap giữ tọa độ `documented_fallback` (`approximate`) có ghi rõ nguồn gốc.

## 4. Kiểm định kỹ thuật
- `python scripts/geocode_companies.py --limit 30`: xử lý 30/30 công ty (`wemap_v2=28`, `documented_fallback=2`), 30/30 điểm nằm trong polygon xã/phường, giữ đúng thứ tự CSV, đồng bộ `companies_geocode_review.csv`.
- `python scripts/geocode_companies.py --limit 30 --cached-only`: dựng lại 30/30 features hoàn toàn từ cache không cần gọi mạng.
- `python scripts/check_data.py --partial`: `companies.geojson` (30 features) đạt **OK**, 0 lỗi schema.

## 5. Kết luận nghiệm thu T017

| Yêu cầu T017 | Trạng thái |
|---|---|
| Có `scripts/geocode_companies.py` gọi WeMap Geocoding API v2 (~2 req/s, có cache) | Đạt |
| Có `data/raw/companies/geocode_cache.json` lưu kết quả (không lộ key) | Đạt |
| 30–50 công ty tại Hưng Yên nằm trong ranh giới tỉnh | Đạt (30/30 trong tỉnh & trong xã/phường) |
| Chỉ chứa `exact` / `approximate` / `manual`, không có `failed` trong `companies.geojson` | Đạt (30 `approximate`, 0 `failed`) |
| `companies.geojson` qua `check_data.py --partial` 0 lỗi | Đạt |

**Lưu ý chuyển tiếp tuần 2 (T032 / T037):**
- Bổ sung trường `sector` cho 16 doanh nghiệp còn trống (`cty_014`–`cty_029`, trừ `cty_020`) để phục vụ bộ lọc và biểu đồ ngành của P4/P5.
- Mở rộng danh sách lên 100–300 công ty và rà soát thủ công (`manual`) 20–30 điểm trên bản đồ theo kế hoạch.