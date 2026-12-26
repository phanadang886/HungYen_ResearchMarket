# T063 – Log kiểm tra tự động mốc M3 & hỗ trợ CORS `vite preview` (cổng `4173`)

**Ngày kiểm tra:** 26/12/2026  
**Người thực hiện:** P3 – Phan Anh  
**Nhánh PR:** `feat/p3-t063-cors-preview-m3-logs` (trên nền `develop` `e4871eb`)

## 1. Thay đổi kỹ thuật

- `backend/app/main.py`: mở rộng giá trị mặc định `CORS_ORIGINS` bổ sung `http://localhost:4173,http://127.0.0.1:4173` (phục vụ `npm run preview`) và xử lý trường hợp `CORS_ORIGINS` rỗng vẫn fallback về mặc định an toàn.
- `backend/tests/test_api.py`: thêm `test_cors_allows_vite_preview_origin` kiểm tra cả `OPTIONS` và `GET /api/layers` từ `http://localhost:4173`.
- `docs/06-van-hanh-va-trien-khai.md`: cập nhật bảng `CORS_ORIGINS` mặc định và thêm dòng xử lý lỗi cổng `4173`, thiếu `echarts` sau khi `git pull develop`, và kiểm tra nhanh bằng `smoke_test_backend.ps1`.

> **Lưu ý cho máy dev đã có sẵn `backend/.env` cũ:** Vì `load_dotenv(..., override=False)` ưu tiên giá trị trong file `backend/.env` cục bộ, nếu muốn chạy `npm run preview` (cổng `4173`) trên máy cũ, hãy thêm `,http://localhost:4173,http://127.0.0.1:4173` vào dòng `CORS_ORIGINS` trong `backend/.env` rồi khởi động lại `uvicorn` (đồng bộ với `backend/.env.example` ở PR **T053**).

## 2. Kết quả chạy bộ kiểm tra tự động M3

| Kiểm tra | Lệnh | Kết quả thực tế |
|---|---|---|
| Kiểm tra schema 5 file | `python scripts/check_data.py` | Exit `0` (**`0 lỗi`**, `83,767` cảnh báo tên rỗng/`roads.geojson` 19.9 MiB) |
| Build lại manifest | `python scripts/build_manifest.py` | Exit `0`, 5 lớp (`1/104/85655/3345/30`), `complete=true` *(đã `git checkout -- data/processed/layers.json` để giữ PR tách độc lập với T048)* |
| Backend unit tests | `backend\.venv\Scripts\python.exe -m unittest discover -s backend/tests -v` | Exit `0` (**`7/7 OK`**, `0.103s`) |
| Live smoke test (`Origin: http://localhost:4173`) | `scripts/smoke_test_backend.ps1 -BaseUrl http://127.0.0.1:8063 -Origin http://localhost:4173` | Exit `0` (`TAT CA SMOKE TEST DAT`) |
| Frontend production build | `cd frontend && npm run build` | Exit `0` (`619 modules transformed`, `1.63s`) |
| Kiểm tra bảo mật | `python scripts/check_security.py` | **Sửa ở PR T053** (`fix/p3-t053-security-readme`) – xóa 2 giá trị lộ trong `.env.example` từ commit `0806eeb`, sau PR T053 exit `0` |

## 3. Số liệu truyền tải `/data/*.geojson` (port `8063`, `Origin: http://localhost:4173`)

| File | Raw (bytes) | GZip (bytes) | Giảm | Raw (ms) | GZip (ms) | `Cache-Control` |
|---|---:|---:|---:|---:|---:|---|
| `province.geojson` | 75,165 | 7,517 | 90.0% | 25.3 | 7.5 | `public, max-age=300` |
| `wards.geojson` | 7,240,009 | 587,088 | 91.9% | 82.8 | 125.7 | `public, max-age=300` |
| `roads.geojson` | 20,876,865 | 1,896,396 | 90.9% | 101.3 | 373.5 | `public, max-age=300` |
| `pois.geojson` | 790,613 | 86,504 | 89.1% | 11.9 | 16.5 | `public, max-age=300` |
| `companies.geojson` | 54,104 | 5,630 | 89.6% | 3.4 | 3.8 | `public, max-age=300` |
