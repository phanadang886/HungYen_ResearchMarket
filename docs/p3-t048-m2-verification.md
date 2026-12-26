# T048 – Kiểm chứng kỹ thuật mốc M2 (MVP đủ 5 lớp)

**Ngày kiểm tra:** 26/12/2026  
**Người thực hiện:** P3 – Phan Anh  
**Nhánh gốc `develop`:** `e4871eb` (sau khi merge PR #23 `T030` và PR #24 `T035`)  
**Nhánh PR:** `feat/p3-t048-m2-manifest-verify`

## 1. Kết quả kiểm tra toàn bộ dữ liệu & manifest

| Bước | Lệnh / Endpoint | Kết quả |
|---|---|---|
| Kiểm tra schema 5 file | `python scripts/check_data.py` | Exit `0` (**`0 lỗi`**, `83,767` cảnh báo tên rỗng/`roads.geojson` 19.9 MiB) |
| Sinh lại manifest | `python scripts/build_manifest.py` | Exit `0`, `complete=true`, 5 lớp (`province`: 1, `wards`: 104, `roads`: 85,655, `pois`: 3,345, `companies`: 30; mã tỉnh `33`) |
| Frontend (`echarts` PR #23/#24) | `cd frontend && npm ci && npm run build` | Exit `0` (`619 modules transformed`, `1.05s`, 0 vulnerabilities) |
| Backend unit tests | `backend\.venv\Scripts\python.exe -m unittest discover -s backend/tests -v` | Exit `0` (`6/6 OK`) |
| Live smoke test (port `8048`) | `scripts/smoke_test_backend.ps1 -BaseUrl http://127.0.0.1:8048` | `/api/health` 200, `OPTIONS`/`GET /api/layers` (`complete=True`, `layers=5`, CORS OK), cả 5 `/data/*.geojson` `200` + gzip + `Cache-Control: public, max-age=300` |
| Clone sạch `develop` (`e4871eb`) | `%TEMP%\hungyen-m2-clean` (đã xóa) | `check_data.py` exit `0`, `build_manifest.py` exit `0`, port `8049` `GET /api/layers` `200` (`province=33`, `complete=True`, `count=5`), `HEAD /data/wards.geojson` `200` (`application/geo+json`, `7,240,009` B) |

## 2. Chi tiết truyền tải `/data/*.geojson` (Raw vs GZip, port `8048`)

| File | Raw (bytes) | GZip (bytes) | Giảm | Raw (ms) | GZip (ms) | `Cache-Control` |
|---|---:|---:|---:|---:|---:|---|
| `province.geojson` | 75,165 | 7,517 | 90.0% | 42.3 | 8.1 | `public, max-age=300` |
| `wards.geojson` | 7,240,009 | 587,088 | 91.9% | 85.0 | 226.0 | `public, max-age=300` |
| `roads.geojson` | 20,876,865 | 1,896,396 | 90.9% | 208.6 | 593.0 | `public, max-age=300` |
| `pois.geojson` | 790,613 | 86,504 | 89.1% | 17.2 | 25.7 | `public, max-age=300` |
| `companies.geojson` | 54,104 | 5,630 | 89.6% | 4.8 | 6.2 | `public, max-age=300` |

## 3. Dự thảo nội dung ghi vào sheet `Biên bản họp` (Ngày 10 – M2)

- **Xong:** Đã có đủ 5 file dữ liệu thật (`province`, `wards` 104 xã/phường + dân số 3.567.943, `roads` 85.655 đoạn, `pois` 3.345 điểm, `companies` 30 mẫu); `check_data.py` `0 lỗi`; `layers.json` `complete=true`; backend GZip/Cache-Control/CORS OK (giảm ~91% băng thông); frontend đã merge PR #23 & #24 (3 biểu đồ ECharts thật + build xanh); clone sạch chạy được.
- **Vướng / còn mở:**
  - `BUG-03` (P0 – P4): popup khi click đối tượng trên bản đồ chưa triển khai.
  - `BUG-05`, `BUG-06`, `BUG-07` (P1 – P4): tối ưu `minzoom` cho đường/PoI, chú giải thiếu chấm đỏ, nhãn tiếng Anh trong bộ lọc.
  - `DT-03` (P2): `companies.geojson` trên `develop` mới có 30/100–300 điểm và 15 điểm thiếu `sector` (P2 đã đẩy các nhánh `task/T032..T082`, chờ mở PR merge vào `develop`).
- **Quyết định / việc tiếp theo:** P4 ưu tiên sửa `BUG-03` và `BUG-05..07`; P2 mở PR các nhánh `T032+` bổ sung công ty; sau khi P2/P4 merge xong chạy lại `build_manifest.py` và `check_data.py`.
