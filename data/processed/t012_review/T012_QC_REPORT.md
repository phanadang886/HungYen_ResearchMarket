# T012 – BÁO CÁO CHUẨN HÓA DỮ LIỆU ROADS VÀ PoI

## 1. Tổng quan

- Dự án: Hung Yen Research Market
- Người phụ trách: P2 – Cường
- Phạm vi: Tỉnh Hưng Yên sau sáp nhập năm 2025.
- Nguồn dữ liệu: OpenStreetMap (OSM).
- Công cụ thu thập: Overpass API.
- Công cụ xử lý: Python, Shapely.
- Dữ liệu ranh giới: `data/processed/province.geojson`.
- Ngày thực hiện: 19/12/2026.

Mục tiêu của T012 là làm sạch, chuẩn hóa và kiểm tra chất lượng hai lớp dữ liệu roads và PoI sau khi thu thập từ OpenStreetMap, bảo đảm dữ liệu đáp ứng schema chung của dự án.

## 2. Thu thập dữ liệu đầu vào

Dữ liệu được thu thập bằng script `scripts/fetch_osm.py`.

### 2.1. Phạm vi thu thập

- Sử dụng polygon tỉnh Hưng Yên làm phạm vi nghiên cứu.
- Chia bounding box thành 7 ô truy vấn.
- Các ô được truy vấn tuần tự để hạn chế tải lên máy chủ Overpass.
- Dữ liệu sau thu thập được khử trùng lặp và cắt theo ranh giới tỉnh.

### 2.2. Kết quả thu thập

| Chỉ tiêu | Roads | PoI |
|---|---:|---:|
| Tổng OSM elements sau khử trùng | 186.655 | 6.483 |
| Features sau xử lý ban đầu | 85.655 | 3.345 |
| Số ô truy vấn | 7 | 7 |
| Trạng thái | Thành công | Thành công |

Trong quá trình thu thập, một truy vấn PoI gặp lỗi HTTP 502 do máy chủ Overpass quá tải. Script đã tự chia nhỏ ô truy vấn thành 4 ô con và hoàn thành việc tải dữ liệu.

### 2.3. File đầu ra

- `data/processed/roads.geojson`
- `data/processed/pois.geojson`

Dữ liệu thô được lưu riêng trong:

- `data/raw/roads/osm_roads_raw.json`
- `data/raw/pois/osm_pois_raw.json`

## 3. Chuẩn hóa dữ liệu Roads

### 3.1. Số lượng và hình học

Tổng số đối tượng roads được giữ lại: **85.655 features**.

| Loại hình học | Số lượng |
|---|---:|
| LineString | 85.543 |
| MultiLineString | 112 |
| **Tổng** | **85.655** |

Các trường dữ liệu được chuẩn hóa theo schema:

- `osm_id`: ID đối tượng OSM.
- `name`: Tên đường.
- `highway`: Phân loại đường theo OSM.
- `surface`: Loại mặt đường nếu có.
- `is_alley`: Đánh dấu đường thuộc nhóm ngõ/ngách theo quy tắc dự án.
- `source`: Nguồn dữ liệu.

### 3.2. Quy tắc phân loại ngõ/ngách

Trường `is_alley` được xác định theo quy tắc:

- `service`: true.
- `living_street`: true.
- `track`: true.
- `footway`: true.
- `alley`: true nếu có.
- `residential` không có tên: true.
- Các loại đường còn lại: false.

Kết quả:

| Phân loại | Số lượng |
|---|---:|
| `is_alley = true` | 78.513 |
| `is_alley = false` | 7.142 |
| **Tổng** | **85.655** |

Trong nhóm `residential` được đánh dấu `is_alley = true`:

- Tổng số: 69.805.
- Có tên: 0.
- Không có tên: 69.805.

Kết quả kiểm tra xác nhận quy tắc residential không tên được áp dụng nhất quán.

Lưu ý: Đây là phân loại dựa trên tag OSM và quy tắc của dự án, không phải kết quả xác minh thực địa. Đặc biệt, `footway` và `track` không nhất thiết là ngõ giao thông dành cho xe cơ giới.

### 3.3. Xử lý tên đường bị thiếu

- Số đối tượng thiếu tên: 82.285.
- Giá trị được lưu: `name = ""`.
- Không tự tạo tên cho các tuyến đường.
- Không xóa các tuyến không có tên.

Việc giữ lại các đối tượng này nhằm bảo toàn độ bao phủ của mạng lưới đường, đặc biệt là các tuyến đường dân cư và đường nhỏ.

## 4. Chuẩn hóa dữ liệu PoI

### 4.1. Số lượng

Tổng số PoI được giữ lại: **3.345 features**.

Các đối tượng được chuẩn hóa thành hình học Point và lưu các thuộc tính theo schema:

- `osm_id`
- `name`
- `category`
- `raw_type`
- `address`
- `source`

### 4.2. Chuẩn hóa 8 nhóm PoI

Dữ liệu PoI được phân loại thành 8 nhóm:

| Category | Số lượng |
|---|---:|
| education | 241 |
| health | 165 |
| food | 239 |
| retail | 822 |
| government | 176 |
| transport | 411 |
| tourism | 146 |
| other | 1.145 |
| **Tổng** | **3.345** |

### 4.3. Điều chỉnh quy tắc phân loại

Sau khi kiểm tra các giá trị `raw_type` trong nhóm `other`, một số loại được chuyển sang nhóm phù hợp hơn:

| Raw type | Số lượng | Category |
|---|---:|---|
| `amenity=parking_space` | 92 | transport |
| `amenity=charging_station` | 67 | transport |
| `amenity=motorcycle_parking` | 8 | transport |
| `amenity=prep_school` | 5 | education |
| `amenity=biergarten` | 8 | food |
| `amenity=fire_station` | 7 | government |
| **Tổng** | **187** | |

Kết quả thay đổi:

| Category | Trước điều chỉnh | Sau điều chỉnh |
|---|---:|---:|
| education | 236 | 241 |
| health | 165 | 165 |
| food | 231 | 239 |
| retail | 822 | 822 |
| government | 169 | 176 |
| transport | 244 | 411 |
| tourism | 146 | 146 |
| other | 1.332 | 1.145 |
| **Tổng** | **3.345** | **3.345** |

Tổng số PoI không thay đổi. Có 187 đối tượng được phân loại lại, không làm mất bản ghi.

Các địa điểm như sân thể thao, nơi thờ tự, công viên, khu vui chơi và một số tiện ích khác tiếp tục nằm trong nhóm `other` do schema hiện tại chưa có nhóm chuyên biệt tương ứng.

### 4.4. Xử lý tên PoI bị thiếu

- Số đối tượng thiếu tên: 1.481.
- Giá trị được lưu: `name = ""`.
- Không tự đặt tên hoặc suy đoán tên địa điểm.
- Không loại bỏ các địa điểm chỉ vì thiếu tên.

## 5. Tối ưu hình học Roads

### 5.1. Mục tiêu

File roads ban đầu có dung lượng 28,2 MB. Để giảm dung lượng lưu trữ và thuận tiện cho việc tích hợp backend, nhóm thực hiện thử nghiệm Douglas-Peucker simplification trên bản sao dữ liệu.

### 5.2. Tham số

- Tolerance: `0.00001` độ.
- Phương pháp: Douglas-Peucker.
- `preserve_topology = true`.
- File gốc được giữ nguyên trong quá trình thử nghiệm.

### 5.3. Kết quả

| Chỉ tiêu | Trước Simplify | Sau Simplify |
|---|---:|---:|
| Features | 85.655 | 85.655 |
| Vertices | 540.494 | 340.644 |
| Dung lượng | 28,2 MB | 23,47 MB |

Các thông tin bổ sung:

- Features có hình học thay đổi: 52.396.
- Số vertices giảm: khoảng 36,97%.
- Dung lượng giảm: khoảng 16,77%.
- Không thay đổi tổng số đối tượng đường.

Bản Simplify được kiểm tra riêng trong thư mục:

`data/processed/t012_simplify_validation/`

Sau khi kiểm tra, bản này được sử dụng thay thế file roads trong `data/processed`.

Lưu ý: `preserve_topology=true` bảo vệ topology của từng hình học riêng lẻ, không bảo đảm tuyệt đối tính liên thông của toàn bộ mạng lưới đường. Do đó, cần tiếp tục kiểm tra trực quan khi tích hợp bản đồ.

## 6. Kiểm tra chất lượng dữ liệu

### 6.1. Công cụ kiểm tra

Sử dụng script:

` scripts/check_data.py `

Lệnh kiểm tra:

```powershell
python scripts/check_data.py --data-dir data/processed/t012_simplify_validation --partial
```

Sau khi thay thế dữ liệu, tiếp tục kiểm tra thư mục chính thức:

```powershell
python scripts/check_data.py --partial
```

### 6.2. Kết quả kiểm tra cuối cùng

| File | Số features | Kết quả |
|---|---:|---|
| province.geojson | 1 | OK |
| wards.geojson | 104 | OK |
| roads.geojson | 85.655 | OK |
| pois.geojson | 3.345 | OK |
| companies.geojson | Chưa có | Bỏ qua |

Kết quả:

- Số lỗi: 0.
- Tổng số cảnh báo: 83.767.

Chi tiết cảnh báo:

| Loại cảnh báo | Số lượng |
|---|---:|
| Roads thiếu tên | 82.285 |
| PoI thiếu tên | 1.481 |
| Roads dung lượng lớn | 1 |
| **Tổng** | **83.767** |

Các cảnh báo thiếu tên không được xem là lỗi schema vì dữ liệu cho phép `name` rỗng.

Dung lượng roads sau Simplify vẫn là khoảng 23,47 MB. Validator tiếp tục khuyến nghị cân nhắc Simplify thêm, nhưng không ghi nhận lỗi cấu trúc.

## 7. Cấu trúc dữ liệu sau khi hoàn thành T012

Dữ liệu chính thức:

```text
data/
├── raw/
│   ├── roads/
│   │   ├── SOURCE.md
│   │   ├── query_trial_overpass.txt
│   │   └── osm_roads_raw.json
│   ├── pois/
│   │   ├── SOURCE.md
│   │   ├── query_trial_overpass.txt
│   │   └── osm_pois_raw.json
│   └── companies/
│       ├── SOURCE.md
│       └── companies.csv
│
└── processed/
    ├── province.geojson
    ├── wards.geojson
    ├── roads.geojson
    ├── pois.geojson
    └── t012_review/
        ├── roads.geojson
        ├── pois.geojson
        └── T012_QC_REPORT.md
```

## 8. Hạn chế dữ liệu

1. Dữ liệu OSM có thể thiếu tên đường và tên địa điểm.
2. Một số tuyến đường chưa có thông tin `surface`.
3. Việc xác định ngõ/ngách dựa trên tag OSM, chưa được xác minh thực địa.
4. Nhóm `other` vẫn có số lượng tương đối lớn do giới hạn của hệ thống phân loại 8 nhóm.
5. Dữ liệu PoI phụ thuộc vào mức độ đóng góp và cập nhật của cộng đồng OSM.
6. Simplify làm giảm số vertices nhưng có thể làm thay đổi một số chi tiết hình học nhỏ.
7. Dữ liệu chưa bao gồm lớp doanh nghiệp dưới dạng GeoJSON vì công việc geocoding chưa hoàn thành.

## 9. Kết luận

Hai lớp dữ liệu roads và PoI đã trải qua các bước:

- Thu thập dữ liệu OSM trên toàn tỉnh.
- Khử trùng lặp và cắt theo ranh giới nghiên cứu.
- Chuẩn hóa thuộc tính và hình học.
- Phân loại roads thành nhóm ngõ/ngách và đường còn lại.
- Phân loại PoI thành 8 nhóm.
- Kiểm tra các bản ghi thiếu tên.
- Simplify hình học roads.
- Kiểm tra schema và chất lượng dữ liệu.

Kết quả cuối cùng:

- Roads: 85.655 features.
- PoI: 3.345 features.
- Không có lỗi schema trong lần kiểm tra cuối.
- Còn các cảnh báo về tên rỗng và dung lượng roads, đã được ghi nhận trong báo cáo.

**Trạng thái T012: Hoàn thành xử lý và kiểm tra schema.**

Dữ liệu roads và PoI đã sẵn sàng để chuyển sang giai đoạn tích hợp và sử dụng trong dự án. Các hạn chế về độ đầy đủ thông tin và độ chính xác thực địa vẫn cần được lưu ý trong quá trình phân tích tiếp theo.