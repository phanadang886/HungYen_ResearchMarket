# T017 – Báo cáo geocoding doanh nghiệp

**Ngày chốt:** 22/12/2026  
**Người phụ trách:** P2 – Viết Cường  
**Trạng thái:** Hoàn thành đầu ra kỹ thuật T017; các giới hạn về độ chính xác và xác minh hồ sơ được ghi rõ dưới đây.

## 1. Phạm vi và đầu ra

- Đầu vào: `data/raw/companies/companies.csv`.
- Số doanh nghiệp: 30 bản ghi, 30 `company_id` duy nhất.
- Script: `scripts/geocode_companies.py`.
- Cache: `data/raw/companies/geocode_cache.json`.
- Đầu ra: `data/processed/companies.geojson` và `data/processed/companies_geocode_review.csv`.
- Ranh giới dùng để kiểm tra: `data/processed/province.geojson` và `data/processed/wards.geojson`.

## 2. Kết quả theo doanh nghiệp

| Chỉ tiêu | Kết quả |
|---|---:|
| CSV đầu vào | 30 công ty |
| GeoJSON đầu ra | 30 features |
| Review CSV | 30 dòng |
| Nguồn tọa độ `wemap_v2` | 28/30 |
| Nguồn tọa độ `documented_fallback` | 2/30 |
| `exact` | 0 |
| `approximate` | 30 |
| `manual` | 0 |
| `failed` trong GeoJSON | 0 |
| Điểm trong polygon tỉnh | 30/30 |
| Điểm trong polygon xã/phường được gán | 30/30 |

Tất cả 30 điểm được gắn `approximate`. Các kết quả WeMap chủ yếu khớp ở cấp địa danh, thôn, xã/phường hoặc POI gần địa chỉ; không có căn cứ để khẳng định vị trí số nhà/trụ sở chính xác. Hai fallback được giữ lại có ghi nguồn và phương pháp riêng:

- `cty_008`: điểm đại diện thôn Thụy Lôi (`official_gazetteer_place_point`).
- `cty_018`: điểm đại diện hình học của xã Phụng Công (`ward_polygon_representative_point`).

Không gắn tọa độ fallback thành kết quả WeMap; không gắn bất kỳ điểm nào là `exact` hoặc `manual`.

## 3. Cấu hình WeMap Geocoding API v2

- Endpoint: `https://apis.wemap.asia/v2/geocode-2/search`.
- Xác thực: đọc `WEMAP_API_KEY` từ `backend/.env`, truyền qua query parameter `key`. Không dùng Bearer token, `X-API-Key` hoặc `api_key`.
- Tham số mặc định: `q`, `format=json`, `limit=5`, `countrycodes=vn`, `accept-language=vi`, `addressdetails=1`, `key`.
- Mặc định không gửi `viewbox`/`bounded`; chỉ gửi bổ sung khi bật cờ `--use-viewbox`. Cấu hình mặc định tương ứng với request probe `q=Hung Yen` đã nhận HTTP 200.
- Response thành công là JSON dạng list; parser đọc `lat`, `lon`, `display_name`, `name`, `address` và lưu provenance của candidate.
- Rate limit: tối thiểu 0,5 giây/request (xấp xỉ 2 request/giây). Lỗi kết nối và HTTP 429/5xx được retry theo backoff; không tự coi lỗi tạm thời là một geocode thành công.
- API key không được ghi vào log, cache hoặc Git.

## 4. Cache và khả năng dựng lại

`geocode_cache.json` lưu cache theo hash truy vấn/biến thể, không phải một dòng cho mỗi công ty. Ở snapshot này có 54 mục cache truy vấn: 26 mục `wemap_v2` và 28 mục `documented_fallback`. Do cache chứa các biến thể truy vấn, không dùng số mục cache để thay thế thống kê theo công ty.

Thống kê 30 công ty phải lấy từ `companies.geojson` hoặc `companies_geocode_review.csv`: 28 `wemap_v2`, 2 `documented_fallback`.

Đã kiểm tra chế độ dựng lại offline:

```powershell
python scripts/geocode_companies.py --limit 30 --cached-only
```

Kết quả: tạo lại 30 features theo đúng thứ tự CSV; 28 `wemap_v2`, 2 `documented_fallback`; 30 điểm nằm trong polygon xã/phường; `exact=0`, `approximate=30`, `manual=0`, `failed=0`. Lệnh này chỉ đọc cache, không gọi mạng.

## 5. Kiểm định dữ liệu

Đã chạy:

```powershell
python scripts/check_data.py --partial
```

Kết quả snapshot project:

- `companies.geojson`: 30 features – OK.
- Tổng lỗi schema: 0.
- Tổng cảnh báo toàn project: 83.767; phần lớn là `name` rỗng trong Roads/PoI và cảnh báo dung lượng Roads. Đây không phải lỗi schema của Companies.

Đã kiểm tra không gian riêng cho Companies: 30/30 điểm nằm trong polygon tỉnh; 30/30 điểm nằm trong polygon xã/phường theo `ward_code`; không có `company_id` trùng; mọi `geocode_status` thuộc tập cho phép.

## 6. Nguồn dữ liệu doanh nghiệp

- 10 bản ghi đầu (`cty_001`–`cty_010`): danh sách CSDL doanh nghiệp tỉnh Hưng Yên, nguồn và URL được ghi trong CSV/SOURCE.
- 20 bản ghi bổ sung (`cty_011`–`cty_030`): danh bạ tra cứu mã số thuế Thư viện Pháp luật; URL chi tiết lưu trong `source_url`. Đây là nguồn thứ cấp, tình trạng hoạt động cần đối chiếu nguồn chính thức trước khi công bố.
- Địa chỉ hiện hành được chuẩn hóa theo Nghị quyết 1666/NQ-UBTVQH15 và lớp `wards.geojson`; địa chỉ gốc được giữ riêng nếu có.

## 7. Hạn chế và công việc tiếp theo

1. Cả 30 điểm đang ở mức `approximate`; cần kiểm chứng thủ công hoặc nguồn địa chỉ đáng tin cậy nếu phân tích yêu cầu vị trí trụ sở chính xác.
2. Xác minh tình trạng pháp lý, địa chỉ và ngành nghề của 20 doanh nghiệp bổ sung bằng Cổng thông tin quốc gia về đăng ký doanh nghiệp/Cơ quan Thuế trước khi công bố.
3. Có 15 bản ghi chưa có `sector`/`industry` xác nhận trong CSV (`cty_014`–`cty_029`, trừ `cty_020`); không tự suy đoán ngành nghề.
4. Không đưa API key vào Git hoặc gói chia sẻ; `backend/.env` là file cục bộ, chỉ giữ `backend/.env.example` trong gói dự án.

## 8. Kết luận

T017 đạt đầu ra kỹ thuật theo yêu cầu: có script WeMap v2 với cache và giới hạn tốc độ; có 30 doanh nghiệp; có `companies.geojson` hợp lệ, 30 điểm thuộc tỉnh và xã/phường được gán; không có trạng thái `failed` trong GeoJSON. Kết quả gồm 28 điểm WeMap ở mức địa danh/POI gần đúng và 2 fallback được ghi nhãn rõ ràng. Tọa độ chưa được xác minh đến số nhà/trụ sở, vì vậy toàn bộ được giữ ở trạng thái `approximate`.
