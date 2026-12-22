# Nguồn dữ liệu doanh nghiệp (Companies)

## 1. Phạm vi snapshot T017
- Ngày chốt bản nháp: 21/12/2026.
- Số doanh nghiệp trong `companies.csv`: 30 (10 bản ghi gốc + 20 bản ghi bổ sung).
- Phạm vi địa lý: tỉnh Hưng Yên theo lớp ranh giới `wards.geojson` đang dùng trong project.
- 20 bản ghi bổ sung được lấy từ trang tra cứu mã số thuế của Thư viện Pháp luật, là **nguồn danh bạ bên thứ ba**, không phải cơ sở dữ liệu đăng ký doanh nghiệp chính thức. Mỗi dòng có URL chi tiết trong cột `source_url`.
- Tình trạng hoạt động của 20 bản ghi bổ sung chưa được xác minh độc lập; không diễn giải danh sách này là 30 doanh nghiệp đang hoạt động.
- Các bản ghi có trạng thái đóng/giải thể/ngừng hoạt động hiển thị rõ trong đợt rà soát nguồn đã không được thêm vào danh sách mở rộng.

## 2. Nguồn danh sách
### 10 bản ghi gốc
- CSDL doanh nghiệp tỉnh Hưng Yên – nguồn cung cấp từ Phòng Đăng ký kinh doanh.
- Trang danh sách: https://hungyenbusiness.gov.vn/wggUgjkjgkgjg-0-255.aspx
- Các nguồn tra cứu bổ sung cho ngành nghề và một số địa chỉ được ghi tại `industry_source_url`, `registry_status_source_url` hoặc `source_url` của từng bản ghi.

### 20 bản ghi bổ sung (cty_011–cty_030)
- Trang kết quả tra cứu: https://thuvienphapluat.vn/ma-so-thue/tra-cuu-ma-so-thue-doanh-nghiep?page=28&pageSize=50&timtheo=dia-chi-tru-so&tinhthanhpho=33
- Các URL chi tiết theo mã số thuế được lưu tại từng dòng `companies.csv`.
- Trang kết quả được ghi ngày 21/12/2026; từng hồ sơ hiển thị nhãn đã cập nhật xã/phường, tỉnh/thành phố mới. Đây vẫn là nguồn tham khảo thứ cấp, cần đối chiếu với Cổng thông tin quốc gia về đăng ký doanh nghiệp hoặc Cơ quan Thuế trước khi công bố chính thức.
- Nguồn tra cứu giải thích rằng thông tin chi tiết có thể gồm MST, địa chỉ trụ sở, người đại diện và ngành nghề; đồng thời hướng dẫn kiểm tra trạng thái hoạt động qua Cục Thuế/Cổng đăng ký doanh nghiệp.

## 3. Chuẩn hóa địa chỉ hành chính
- Địa chỉ hành chính sau sáp nhập được chuẩn hóa theo Nghị quyết 1666/NQ-UBTVQH15 ngày 16/06/2025 và danh mục xã/phường hiện có trong `data/processed/wards.geojson`.
- Văn bản chính thức: https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1666-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-hung-yen-nam-2025-119250616195158879.htm
- Các trường `address` và `address_current_admin` lưu dạng địa chỉ hiện hành dùng trong project; `address_original` giữ lại địa chỉ cũ nếu có.
- `ward_code` là mã trong chính lớp `wards.geojson` của project; kiểm tra đồng thời mã và tên xã/phường khi dựng GeoJSON.
- Trường hợp có chênh lệch giữa địa chỉ gốc và nguồn cập nhật mới (ví dụ cty_006), ghi rõ trong `status_note`/`coordinate_note`, không tự khẳng định đã giải quyết.

## 4. Nguồn tọa độ và cách tạo cache
### WeMap Geocoding API v2
- Endpoint theo tài liệu project: `https://apis.wemap.asia/v2/geocode-2/search`.
- Cơ chế xác thực đã được kiểm chứng bằng request thành công HTTP 200: truyền API key qua query parameter `key` (`?key=<WEMAP_API_KEY>`), không dùng Bearer token, `X-API-Key` hoặc tên tham số `api_key`.
- Request dùng các tham số Nominatim-style: `q`, `format=json`, `limit=1`, `countrycodes=vn`, `accept-language=vi`, `addressdetails=1`, `key`; đồng thời dùng `viewbox` và `bounded=1` theo thiết kế project.
- Response thành công là JSON dạng list; mỗi kết quả có `lat`, `lon`, `display_name`, `name`, `address` và các trường OSM liên quan. Script đọc trực tiếp `lat`/`lon` dạng chuỗi và chuyển sang số.
- Mẫu kiểm thử đã được thành viên nhóm chạy thành công với truy vấn `q=Hung Yen`, trả HTTP 200 và kết quả `Tỉnh Hưng Yên`. Lượt chạy batch 30 doanh nghiệp cần thực hiện trên môi trường chứa `backend/.env`; không ghi nhận mẫu query tổng quát này là kết quả geocode cho từng công ty.
- Giới hạn tốc độ script: tối thiểu 0,5 giây/request (xấp xỉ 2 request/giây). API key chỉ đọc từ `backend/.env`, không ghi vào log, cache hoặc Git.

### Tọa độ fallback hiện tại
- cty_001–cty_010: dùng điểm địa danh, điểm mốc công khai hoặc trung điểm đường OSM phù hợp với thôn/đường trong địa chỉ nguồn. Tất cả là `approximate`, không phải tọa độ số nhà/trụ sở đã xác minh.
- cty_011–cty_030: dùng `representative_point` bên trong polygon xã/phường tương ứng trong `wards.geojson`. Đây là **điểm đại diện cấp xã/phường**, không phải vị trí thực của doanh nghiệp. Các doanh nghiệp cùng xã/phường có thể dùng cùng một tọa độ đại diện.
- Tất cả tọa độ fallback được ghi `provider = documented_fallback`, `geocode_status = approximate`, `coordinate_method` và `coordinate_note` để không nhầm với dữ liệu API.
- Điểm được kiểm tra nằm bên trong polygon tỉnh và polygon xã/phường đã gán. Kiểm tra không chứng minh điểm nằm tại trụ sở doanh nghiệp.
- Cache fallback có 30 bản ghi doanh nghiệp và 28 khóa truy vấn duy nhất; script tách cache API thật khỏi cache fallback để không nhầm hoặc bỏ qua request WeMap.

## 5. Kết quả T017 snapshot
- Doanh nghiệp: 30/30.
- `exact`: 0; `approximate`: 30; `manual`: 0; `failed` được đưa vào GeoJSON: 0.
- Điểm trong ranh giới tỉnh: 30/30.
- Điểm trong polygon xã/phường được gán: 30/30.
- `companies.geojson`: 30 Point features, pass schema `check_data.py --partial`.
- Ngành nghề hiện đã điền cho các dòng có nguồn xác nhận; một số bản ghi bổ sung còn để trống sector/industry, không tự suy đoán.

## 6. Các file liên quan
- `companies.csv`: dữ liệu thô, 30 bản ghi và URL nguồn theo từng dòng.
- `geocode_cache.json`: cache fallback có provenance; không phải cache response của WeMap.
- `companies.geojson`: lớp điểm draft.
- `companies_geocode_review.csv`: bảng rà soát từng điểm, địa chỉ, nguồn tọa độ và trạng thái.
- `scripts/geocode_companies.py`: script gọi WeMap v2; có `--cached-only` để dựng từ cache mà không gọi API.
- `scripts/build_companies_fallback.py`: dựng bản GeoJSON fallback có kiểm tra polygon; không gọi API.

## 7. Hạn chế và việc còn lại
1. Chạy batch geocoding 30 doanh nghiệp bằng cấu hình xác thực query parameter `key` đã được kiểm chứng; sau đó rà soát các kết quả `exact`/`approximate` và các bản ghi fallback còn lại.
2. Thay các điểm cấp xã/phường bằng kết quả geocode theo thôn/đường/số nhà khi có dữ liệu đáng tin cậy.
3. Xác minh tình trạng pháp lý, địa chỉ và ngành nghề của 20 doanh nghiệp bổ sung bằng nguồn chính thức.
4. T017 mới đạt mốc tối thiểu 30 bản ghi và kiểm tra cấu trúc/ranh giới; **đã có cấu hình gọi WeMap v2 đúng cơ chế xác thực; cần chạy batch 30 công ty và rà soát độ chính xác trước nghiệm thu.**
5. Không đưa API key vào Git; không commit `backend/.env`.
