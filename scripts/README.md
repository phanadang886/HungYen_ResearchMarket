# Script dữ liệu

| File | Ai dùng | Công dụng |
|---|---|---|
| `schema.py` | Cả nhóm | "Hợp đồng dữ liệu": tên file, trường bắt buộc, loại geometry, danh mục PoI |
| `check_data.py` | P1, P2, P3 | Kiểm tra GeoJSON có đúng schema không, bắt lỗi thiếu trường/trùng mã/tọa độ sai |
| `build_manifest.py` | P3 (hoặc P1/P2 sau khi có dữ liệu) | Tạo `layers.json` để frontend biết danh sách lớp và file dữ liệu |

## Lệnh hay dùng

```powershell
# Kiểm tra toàn bộ dữ liệu thật (đủ 5 file)
python scripts/check_data.py

# Kiểm tra khi mới có vài file (bỏ qua file chưa có)
python scripts/check_data.py --partial

# Kiểm tra dữ liệu mẫu
python scripts/check_data.py --data-dir data/samples

# Tạo manifest cho dữ liệu thật
python scripts/build_manifest.py

# Tạo manifest cho dữ liệu mẫu
python scripts/build_manifest.py --data-dir data/samples
```

## Script dự kiến sẽ viết thêm (do P1/P2 phụ trách)

| File dự kiến | Người làm | Việc |
|---|---|---|
| `fetch_osm.py` | P2 | Tải đường + PoI từ OSM Overpass theo ranh giới tỉnh |
| `clean_roads_pois.py` | P2 | Chuẩn hóa tên, phân loại PoI, đánh dấu ngõ/ngách |
| `geocode_companies.py` | P2 (+ P3 hỗ trợ) | Gọi WeMap Geocoder lấy tọa độ công ty, lưu cache, ghi `geocode_status` |
| `join_population.py` | P1 | Ghép bảng dân số vào `wards.geojson` theo `ward_code`, tính `density` |

Các script xử lý dữ liệu nặng cần cài thêm thư viện:

```powershell
pip install -r scripts/requirements.txt
```