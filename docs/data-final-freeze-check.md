# Kiểm định chốt cuối dữ liệu nền (P1) & dữ liệu động (P2)

**Ngày chốt:** 28/12/2026  
**Phạm vi:** Rà soát cuối cùng cả 5 file trong `data/processed/` sau khi merge PR #32 (`0232cfd`) và PR #33 (`288b8b7`).

## 1. Bảng tổng hợp 5 lớp dữ liệu chốt cuối

| File | Feature | Kích thước (bytes) | Kiểm định schema | Ghi chú chốt |
|---|---:|---:|---|---|
| `province.geojson` | `1` | `75,165` | `0 lỗi` | Mã tỉnh `33`, Hưng Yên sau sáp nhập 01/7/2025, `2.514,81 km²` |
| `wards.geojson` | `104` | `7,240,009` | `0 lỗi` | `11` phường + `93` xã; tổng dân số `3.567.943` (`0` null); mật độ TB `1.418,8` người/km² |
| `roads.geojson` | `85,655` | `20,876,865` | `0 lỗi` | `7.142` đường chính, `78.513` ngõ/ngách (`91,7%`); nén GZip còn `1,896,396` B (`-90,9%`) |
| `pois.geojson` | `3,345` | `790,613` | `0 lỗi` | `8` nhóm chuẩn; `1.864` có tên, `1.481` chưa tên |
| `companies.geojson` | **`240`** | `580,194` | `0 lỗi` | `240` MST duy nhất; `240/240` nằm trong polygon xã; phủ `82/104` xã/phường |

*Tổng `check_data.py`: **`0 lỗi`**, `83,767` cảnh báo (chủ yếu `name` rỗng trên OSM và dung lượng `roads.geojson` 19,91 MiB đã xử lý bằng GZip).*

## 2. Chi tiết phân bố doanh nghiệp (240 bản ghi – snapshot 27/12/2026)

- **Trạng thái geocode:** `approximate`: **`236`** (`98,3%`), `manual`: **`4`** (`1,7%`), `exact`: `0`, `failed`: `0`.
- **Cơ cấu ngành nghề (`sector`):**
  - Sản xuất: `136` (`56,7%`)
  - Thương mại: `39` (`16,3%`)
  - Xây dựng: `18` (`7,5%`)
  - Bất động sản: `17` (`7,1%`)
  - Dịch vụ: `13` (`5,4%`)
  - Vận tải: `5` (`2,1%`)
  - Logistics: `4` (`1,7%`)
  - Năng lượng: `4` (`1,7%`)
  - Môi trường: `2` (`0,8%`)
  - Chưa xác định: `2` (`0,8%`)

## 3. Chi tiết phân bố PoI (3.345 điểm)

| Nhóm (`category`) | Nhãn tiếng Việt | Số lượng | Tỷ lệ |
|---|---|---:|---:|
| `other` | Khác | 1,145 | 34.2% |
| `retail` | Bán lẻ | 822 | 24.6% |
| `transport` | Giao thông | 411 | 12.3% |
| `education` | Giáo dục | 241 | 7.2% |
| `food` | Ăn uống | 239 | 7.1% |
| `government` | Cơ quan hành chính | 176 | 5.3% |
| `health` | Y tế | 165 | 4.9% |
| `tourism` | Du lịch | 146 | 4.4% |

## 4. Hạn chế chính cần nêu khi Q&A

1. **Dân số (P1):** theo số liệu năm 2025 sau sắp xếp ĐVHC NQ 1666/NQ-UBTVQH15; chưa phản ánh thay đổi hành chính phát sinh sau thời điểm chốt.
2. **Đường & PoI (P2):** dữ liệu OSM có `82.285/85.655` đoạn đường chưa có tên, ngõ/ngách chiếm `91,7%`, và nhóm PoI "Khác" chiếm `34,2%` (sân thể thao, nơi thờ tự, công viên, nhà văn hóa...).
3. **Doanh nghiệp (P2):** `236/240` điểm ở mức `approximate` (chỉ xác nhận đúng xã/phường, không đảm bảo đúng từng số nhà); `2` hồ sơ chưa rõ ngành được gắn `"Chưa xác định"`; `registry_status` cần đối chiếu Cổng ĐKDN quốc gia trước khi công bố thương mại.

## 5. Bộ 5 câu Q&A chuẩn bị cho P1 & P2

### P1 – Dữ liệu nền
1. *Vì sao không dùng ranh giới Hưng Yên cũ?* → Sau sáp nhập 01/7/2025 (NQ 202/2025/QH15 & NQ 1666/NQ-UBTVQH15), Hưng Yên mới gồm cả địa bàn Thái Bình cũ (`104` xã/phường, `2.514,81 km²`, `3.567.943` người).
2. *Làm sao đảm bảo không lệch tổng dân số?* → Đã cộng toàn bộ 104/104 xã/phường khớp `3.567.943` người (`0` xã null, sai số `0`).
3. *Mật độ tính thế nào?* → `density = round(population / area_km2, 1)`; cao nhất là Phường Trần Hưng Đạo (`4.898,8` người/km²).
4. *Nếu file `wards.geojson` quá nặng thì xử lý ra sao?* → Đã chuẩn hóa hình học `make_valid`, file gốc `6,90 MiB`, khi qua FastAPI GZip chỉ còn `587 KB` (`-91,9%`).
5. *Đã kiểm tra chéo với P2 chưa?* → Đã chạy chồng xếp không gian `geopandas.sjoin` (`docs/p1-t061-kiem-tra-cheo-p2.md`): 100% doanh nghiệp nằm trong ranh giới tỉnh & đúng `ward_code`.

### P2 – Dữ liệu động
1. *Nguồn đường và PoI lấy ở đâu?* → OpenStreetMap (Overpass API), giấy phép `ODbL 1.0`, cắt theo ranh giới Hưng Yên mới.
2. *Phân loại `is_alley` dựa vào đâu?* → Theo `highway` (`service`, `living_street`, `track`, `alley`, `footway`) hoặc `residential` không có tên (`78.513/85.655` = `91,7%`).
3. *Tại sao không đưa `failed` vào `companies.geojson`?* → Tuân thủ schema `docs/03`: chỉ giữ `exact`/`approximate`/`manual` (`236` approximate, `4` manual, `0` failed).
4. *Tại sao `roads.geojson` nặng gần 20 MB vẫn không lag?* → Đã simplify (T027 giảm 39,26% vertices), backend nén GZip còn `1,81 MiB` (`-90,9%`), frontend ẩn ngõ/ngách dưới zoom `11.5`.
5. *Độ tin cậy của 240 doanh nghiệp đến đâu?* → Đủ 240 MST duy nhất, `240/240` khớp polygon xã/phường, nhưng 236/240 là tọa độ `approximate` phục vụ khảo sát phân bố vùng chứ không dùng định vị giao hàng tận cổng.
