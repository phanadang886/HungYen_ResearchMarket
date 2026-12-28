# Kiểm toán repository cuối kỳ — P3 (`T093` · 28/12/2026)

- **Repository:** `phanadang886/HungYen_ResearchMarket`
- **Nhánh tích hợp:** `develop` (sau PR #32 dữ liệu 240 doanh nghiệp & PR #33 hoàn thiện frontend + đóng `BUG-03`–`BUG-10`)
- **Thời điểm kiểm toán:** 28/12/2026
- **Người thực hiện:** P3 – Phan Anh

## 1. Kết quả 10 cổng kiểm định ổn định hệ thống

| # | Hạng mục kiểm tra | Lệnh / Phương pháp | Kết quả |
|---|---|---|---|
| 1 | Schema & toàn vẹn dữ liệu | `python scripts/check_data.py` | **Đạt** (exit `0`, `0 lỗi`, `83.767 cảnh báo`: tên đường/PoI rỗng & `roads.geojson` 19,9 MB) |
| 2 | Tạo manifest lớp dữ liệu | `python scripts/build_manifest.py` | **Đạt** (exit `0`, `complete=true`, 5 lớp: `province: 1`, `wards: 104`, `roads: 85.655`, `pois: 3.345`, `companies: 240`) |
| 3 | Bảo mật & dung lượng file | `python scripts/check_security.py` | **Đạt** (exit `0`, `0 lỗi`, `1 cảnh báo` dung lượng `roads.geojson`) |
| 4 | Kiểm thử tự động Backend | `backend\.venv\Scripts\python.exe -m unittest discover -s backend/tests -v` | **Đạt** (`7/7 OK` trong `0.544s`) |
| 5 | Kiểm thử tự động Frontend | `node --test frontend/tests/frontend.test.mjs` | **Đạt** (`5/5 PASS` trong `603.6ms`) |
| 6 | Sẵn sàng triển khai (fail-closed) | `powershell -ExecutionPolicy Bypass -File scripts/verify_deploy_ready.ps1 -Port 8058` | **Đạt** (exit `0`, `render.yaml`, `vercel.json`, bảo mật, backend prod-style, `vite build` `621 modules`) |
| 7 | Smoke test Backend + GZip | `scripts/smoke_test_backend.ps1 -BaseUrl "http://127.0.0.1:8063" -Origin "http://localhost:5173"` | **Đạt** (exit `0`, `/api/health`, `OPTIONS /api/layers`, `/api/layers`, nén GZip 5 tệp GeoJSON) |
| 8 | E2E Backend (`8070`) + Vite preview (`4173`) | Script PowerShell khởi chạy đồng thời với `CORS_ORIGINS` gồm `4173` | **Đạt** (`/` HTTP 200, `/assets/index-BJ2e2Obv.js` HTTP 200, `/api/layers` `complete=True`, `companies=240`, `/data/companies.geojson` `gzip` + `ACAO=http://localhost:4173`) |
| 9 | Clone sạch (`%TEMP%\hungyen-final-audit`) | `git clone` nhánh `develop` → kiểm tracked `.env`/`.log` → chạy lại `check_data.py`, `build_manifest.py`, `check_security.py` | **Đạt** (`0` file `.env` tracked, `0` file `.log` tracked, cả 3 script exit `0`, đã xóa bản clone tạm) |
| 10 | Quyền & trạng thái repo GitHub | `gh repo view phanadang886/HungYen_ResearchMarket` | **Đạt** (`PUBLIC`, `defaultBranchRef: main`, `viewerPermission: ADMIN`) |

## 2. Benchmark nén GZip thực tế (`data/processed/*.geojson`, cổng 7)

| Tệp | Raw (bytes) | GZip (bytes) | Tiết kiệm | Cache-Control |
|---|---:|---:|---:|---|
| `province.geojson` | 75.165 | 7.517 | 90,0% | `public, max-age=300` |
| `wards.geojson` | 7.240.009 | 587.088 | 91,9% | `public, max-age=300` |
| `roads.geojson` | 20.876.865 | 1.896.396 | 90,9% | `public, max-age=300` |
| `pois.geojson` | 790.613 | 86.504 | 89,1% | `public, max-age=300` |
| `companies.geojson` | 580.194 | 36.990 | 93,6% | `public, max-age=300` |

## 3. Kiểm tra bảo mật & cảnh báo bắt buộc

- **`.env` & `.env.example`:** Không có file `.env` thật nào bị theo dõi trong Git; `.gitignore` chặn đủ `backend/.env`, `frontend/.env`, `scripts/.env`; hai file `.env.example` đủ biến và để trống giá trị nhạy cảm (đã xử lý trong PR #26).
- **Cảnh báo lịch sử Git (bắt buộc thao tác thủ công):** Commit `0806eeb` (`demo2 - fe`) từng ghi giá trị 30 ký tự vào `backend/.env.example` và `frontend/.env.example`. Dù nhánh hiện tại đã sạch (`check_security.py` = `0 lỗi`), chủ tài khoản WeMap **vẫn cần thu hồi / xoay vòng khóa cũ** trên cổng WeMap và kiểm tra quota khóa mới (`T083`).
- **Cấu hình `.env` cục bộ (`backend/.env`):** Khi chạy `npm run preview` (`http://localhost:4173`), đảm bảo `CORS_ORIGINS` trong file `backend/.env` cục bộ có thêm `http://localhost:4173,http://127.0.0.1:4173`.

## 4. Hạng mục còn lại cần người thực hiện

1. **Làm slide thuyết trình (`deliverables/slide.pdf`)** — loại trừ theo yêu cầu.
2. **Thu hồi / xoay vòng khóa WeMap cũ** từng xuất hiện trong lịch sử commit `0806eeb` và cập nhật `CORS_ORIGINS` cục bộ nếu dùng `npm run preview`.
3. **Diễn tập dry run 1 & 2 và quay video demo dự phòng** (`deliverables/demo-video.mp4`).
