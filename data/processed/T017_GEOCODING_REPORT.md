# T017 – Báo cáo geocoding doanh nghiệp (bản fallback có kiểm soát)

- Ngày lập: 21/12/2026
- Phạm vi: 10 doanh nghiệp đang có trong `data/raw/companies/companies.csv`.
- Theo dòng T017 trong `Ke_hoach_du_an_Market_Research.xlsx`, mục tiêu nghiệm thu là 30–50 công ty đầu tiên.
- Dữ liệu đầu vào hiện tại chỉ có 10 công ty; đã tạo `companies.geojson`, `companies_geocode_review.csv` và cache fallback cho 10 bản ghi.
- Trạng thái: **đầu ra thử nghiệm cho 10/30–50 bản ghi đã tạo và pass schema; T017 chưa đạt đủ số lượng nghiệm thu, xác thực WeMap v2 vẫn chưa giải quyết**.

## 1. Kết quả chính

| Chỉ tiêu | Kết quả |
|---|---:|
| Bản ghi đầu vào hiện có | 10 |
| Mục tiêu T017 | 30–50 |
| Còn thiếu để đạt mức tối thiểu 30 | 20 |
| Feature trong GeoJSON | 10 |
| exact | 0 |
| approximate | 10 |
| manual | 0 |
| failed | 0 |
| Điểm nằm trong đúng polygon xã/phường hiện hành | 10/10 |
| Lỗi schema của `companies.geojson` | 0 |

**Lưu ý:** `approximate` ở đây là tọa độ đại diện địa danh/thôn hoặc trung điểm tuyến đường, không phải tọa độ lô đất/cửa vào trụ sở. Không được diễn giải thành vị trí trụ sở chính xác.

## 2. Vì sao dùng phương án fallback

Endpoint được project quy định là `https://apis.wemap.asia/v2/geocode-2/search`. Request từ script đã nhận HTTP 401 với nội dung `Lỗi xác thực - Thiếu API key` ở các cách truyền đã thử (Bearer, header `X-API-Key`, query `api_key`). Probe tắt redirect vẫn trả 401 tại host `apis.wemap.asia`.

Điều này xác nhận máy chủ không nhận diện API key trong các dạng request đã thử; **không đủ cơ sở kết luận bản thân API key sai hoặc tự suy ra một header khác**. Vì vậy không chạy hàng loạt với WeMap và không ghi kết quả giả là geocode thành công.

Để có lớp doanh nghiệp tạm thời phục vụ các bước tiếp theo, tọa độ được lấy từ:

1. Danh mục địa danh trong Thông tư 10/2019/TT-BTNMT cho phố/thôn/tổ dân phố (điểm địa danh, không phải cơ sở doanh nghiệp).
2. `roads.geojson` hiện có trong project (OSM) cho hai địa chỉ nằm trên đường Tô Hiệu và Chùa Đông; lấy trung điểm tuyến/đoạn đường.
3. Một điểm mốc công khai trong thôn Ông Hảo cho doanh nghiệp cty_003; điểm này không phải vị trí công ty.

## 3. Cập nhật địa giới hành chính

Các địa chỉ trong CSV được giữ nguyên ở thuộc tính `address_original`. Thuộc tính `address` trong GeoJSON đã thay phần xã/phường cũ bằng đơn vị hiện hành theo Nghị quyết 1666/NQ-UBTVQH15, áp dụng hoạt động đơn vị mới từ 01/07/2025.

Mã xã/phường được lấy từ `wards.geojson` của project. Script kiểm tra từng điểm bằng polygon tương ứng; 10/10 điểm đều được polygon xã/phường hiện hành bao phủ.

## 4. Phân loại ngành kinh tế

Cột `sector` trong GeoJSON được bổ sung từ ngành nghề chính tìm thấy trong nguồn doanh nghiệp công khai. Mã ngành và tên ngành gốc được lưu bổ sung trong `industry_code`, `industry_name`; đường dẫn nguồn được lưu trong `sector_source_url`. File CSV thô trong `data/raw/companies/companies.csv` **không bị sửa**.

Một số trạng thái/địa chỉ có sai khác cần lưu ý:

- `cty_006`: CSV nguồn ghi thôn Xuân Đào, xã Xuân Dục; nguồn thông tin doanh nghiệp cập nhật khác ghi địa chỉ tại phường Mỹ Hào. Tọa độ trong GeoJSON chỉ đại diện địa danh Xuân Đào theo địa chỉ gốc.
- `cty_009`: nguồn công khai ghi nhận sự kiện giải thể ngày 13/11/2026. Giữ trong file để không làm mất bản ghi của danh sách gốc; không mặc định doanh nghiệp còn hoạt động.

## 5. Kiểm tra dữ liệu

Đã chạy:

```powershell
python scripts/check_data.py --partial
```

Kết quả liên quan tới lớp doanh nghiệp:

```text
companies.geojson (Doanh nghiệp): 10 feature -> OK
Kết quả: 0 lỗi
Dữ liệu hợp lệ theo schema.
```

Đã chạy kiểm tra riêng `companies.geojson` với `--partial`: **10 feature -> OK, 0 lỗi, 0 cảnh báo**. Lệnh kiểm tra toàn bộ thư mục cũng báo 83.767 cảnh báo, chủ yếu là feature thiếu `name` trong các lớp Roads và PoI đã có từ trước; đây không phải lỗi phát sinh trong `companies.geojson`.

## 6. Các file đầu ra

- `data/processed/companies.geojson`: lớp điểm 10 doanh nghiệp, GeoJSON Point, WGS84 `[longitude, latitude]`.
- `data/processed/companies_geocode_review.csv`: bảng rà soát có tọa độ, mã xã/phường, mức chính xác, phương pháp, link nguồn và ghi chú.
- `data/raw/companies/geocode_cache.json`: cache tương thích cấu trúc script hiện tại nhưng gắn nhãn `provider=documented_fallback`; **không phải phản hồi thành công từ WeMap**.
- `scripts/build_companies_fallback.py`: script tái tạo GeoJSON, bảng rà soát và cache fallback từ CSV, `wards.geojson` và `roads.geojson`.

## 7. Việc còn lại

- Không tuyên bố WeMap API v2 đã hoạt động; xác thực vẫn là blocker kỹ thuật riêng.
- Khi có mẫu request v2 đúng, có thể thay nguồn fallback bằng kết quả WeMap và cập nhật `geocode_status` theo kết quả thực.
- Kiểm tra thủ công trên bản đồ vị trí thực tế của các công ty; đặc biệt cty_003, cty_005, cty_006, cty_009.
- Khi mở rộng danh sách doanh nghiệp ở các task tiếp theo, cần geocode và bổ sung nguồn cho từng bản ghi mới.

**Kết luận bàn giao:** Đã bàn giao đầu ra GeoJSON hợp lệ cho 10 bản ghi hiện có, với 10/10 điểm approximate và ghi chú truy nguyên. Có thể dùng 10 điểm này để thực hiện bước kiểm tra đầu tiên của T022. Tuy nhiên, không đánh dấu T017 hoàn thành 100%: còn thiếu ít nhất 20 doanh nghiệp so với ngưỡng tối thiểu 30, xác thực WeMap v2 chưa giải quyết và vị trí trụ sở chính xác chưa được xác minh.
