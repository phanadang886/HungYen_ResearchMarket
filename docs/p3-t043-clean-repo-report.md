# T043 – Báo cáo kiểm tra repo sạch & xử lý lỗi tích hợp (P3)

**Ngày kiểm tra:** 22/12/2026  
**Người thực hiện:** P3 – Phan Anh  
**Nhánh gốc được clone kiểm thử:** `develop` (`a603df5`)  
**Thư mục tạm:** `%TEMP%\hungyen-clean-check-t043` (đã xóa sau khi hoàn tất: `TEMP_CLONE_REMOVED=True`).

## 1. Kết quả kiểm thử clone repo sạch

| Bước kiểm tra | Lệnh / Endpoint | Kết quả thực tế | Trạng thái |
|---|---|---|---|
| Clone nhánh `develop` | `git clone --branch develop --single-branch ...` | `CLONE_EXIT=0` | Đạt |
| Kiểm tra file rác/`.env` | `git ls-files` (lọc `.env`, `.log`, `node_modules/`) | `74` file được track; `0` file `.env`/`.log`/`node_modules` | Đạt |
| Kiểm tra schema dữ liệu | `python scripts/check_data.py` | Exit `0` (`0 lỗi`, `83,767 cảnh báo` tên rỗng/dung lượng `roads.geojson`) | Đạt |
| Tạo manifest mẫu | `python scripts/build_manifest.py --data-dir data/samples` | Exit `0` (5 lớp, `complete=true`) | Đạt |
| Tạo manifest dữ liệu thật | `python scripts/build_manifest.py` | Exit `0` (`province`: 1, `wards`: 104, `roads`: 85,655, `pois`: 3,345, `companies`: 30; `complete=true`) | Đạt |
| Backend health | `GET /api/health` (port `8043`) | HTTP `200`, `{"status":"ok"}` | Đạt |
| Backend manifest + CORS | `GET /api/layers` (`Origin: http://localhost:5173`) | HTTP `200`, `province=33`, `complete=True`, `count=5`, `ACAO=http://localhost:5173` | Đạt |
| Backend GeoJSON | `HEAD /data/wards.geojson` | HTTP `200`, `Content-Type: application/geo+json`, `Content-Length: 7240009` | Đạt |
| Build frontend | `npm run build` trong `frontend/` | Exit `0`, build trong `733 ms` (dùng `node_modules` có sẵn trong môi trường offline) | Đạt |

## 2. Rà soát vệ sinh repository (chỉ-đọc, không xóa file của P2)

Không có file `.env`, `.log` hoặc `node_modules/` nào được track. Ghi nhận **8 file báo cáo/probe/thử nghiệm** đang được track trên `develop` do P2 thêm để đối chiếu chất lượng:

- `data/processed/T017_GEOCODING_REPORT.md`
- `data/processed/T022_COMPANY_SPOTCHECK.md`
- `data/processed/t012_review/T012_QC_REPORT.md`
- `data/processed/t027_review/T027_SIMPLIFY_REPORT.md`
- `scripts/probe_wemap_auth.py`
- `scripts/probe_wemap_known_request.py`
- `scripts/test_simplify_roads.py`
- `scripts/test_simplify_roads_t027.py`

Khuyến nghị: giữ nguyên cho tới khi P2 chốt bàn giao `T037`/`T042`, sau đó nhóm thống nhất có lưu trữ sang `docs/` hay dọn bớt trước khi nộp bài (`M4`).

## 3. Checklist backup an toàn (ngoài repo)

- Dùng `scripts/backup_local.ps1` (thêm ở nhánh PR T023) để sao lưu `data/processed/`, `data/raw/**/SOURCE.md`, `companies.csv`, `geocode_cache.json` (nếu có) và các file `.env` cục bộ ra ngoài repo (`%USERPROFILE%\HungYen_ResearchMarket_Backups\<timestamp>`).
- Tuyệt đối không đặt thư mục backup trong repo Git (script tự từ chối nếu phát hiện đường dẫn nằm trong repo).

## 4. Hướng dẫn xử lý lỗi tích hợp nhanh cho P4 / P5

| Triệu chứng | Nguyên nhân | Cách khắc phục |
|---|---|---|
| Lỗi CORS trên Console trình duyệt | `http://localhost:5173` khác `http://127.0.0.1:5173` hoặc dư dấu `/` cuối trong `CORS_ORIGINS` | Đặt `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173` trong `backend/.env` rồi khởi động lại `uvicorn` |
| `GET /api/layers` trả `layers: []` | Chưa tạo `layers.json` trong thư mục `DATA_DIR` đang chạy | Chạy `python scripts/build_manifest.py` (hoặc `--data-dir data/samples` khi dùng dữ liệu mẫu) |
| `GET /data/*.geojson` trả `404` | `DATA_DIR` đang trỏ sai thư mục hoặc thiếu file `.geojson` | Kiểm tra biến `DATA_DIR` (`data/samples` vs `data/processed`) và kiểm tra file tồn tại trong thư mục đó |
| Bản đồ lag khi tải `roads.geojson` | File gốc nặng `19.91 MiB` (85,655 features) | Bật GZip + `Cache-Control` (nhánh PR T028 giảm xuống `1.81 MiB` qua HTTP); ở frontend giới hạn `minzoom`/độ dày theo zoom |
| Đổi giữa dữ liệu mẫu và dữ liệu thật | PowerShell giữ `$env:DATA_DIR` trong phiên cũ | Đặt lại `$env:DATA_DIR="data/samples"` hoặc `$env:DATA_DIR="data/processed"` rồi khởi động lại `uvicorn` |
