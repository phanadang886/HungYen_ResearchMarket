# T033 – Kiểm tra dữ liệu thật, cấu hình deploy & phương án vận hành

**Ngày kiểm tra:** 22/12/2026  
**Người thực hiện:** P3 – Phan Anh  
**Nhánh:** `feat/p3-t033-deploy-config-real-data`

## 1. Quyết định phương án triển khai

- **Phương án chính (P0): Chốt demo local** trên máy thuyết trình (`backend` tại `http://127.0.0.1:8000` + `frontend` tại `http://localhost:5173`), kèm video demo dự phòng. Không phụ thuộc tài khoản cloud hoặc hạn mức free tier khi chấm bài.
- **Phương án mở rộng (P1 – khi cần link công khai):** Đã chuẩn bị sẵn cấu hình hạ tầng mã nguồn:
  - Backend (Render): [`render.yaml`](../render.yaml)
  - Frontend (Vercel): [`frontend/vercel.json`](../frontend/vercel.json)
  - **Chưa deploy công khai** ở bước này (cần tài khoản Render/Vercel và điền domain thật vào `CORS_ORIGINS` / `VITE_API_BASE_URL`).

## 2. Kết quả kiểm tra API/CORS với `DATA_DIR=data/processed`

Kiểm tra thực tế ngày 22/12/2026 trên `http://127.0.0.1:8033` với `Origin: http://localhost:5173`:

| Endpoint | HTTP | `Access-Control-Allow-Origin` | Kết quả |
|---|---:|---|---|
| `GET /api/health` | 200 | — | `{"status":"ok"}` |
| `GET /api/layers` | 200 | `http://localhost:5173` | Fallback rỗng an toàn (`layers: []`) trên nhánh này vì `data/processed/layers.json` nằm ở nhánh PR T023 |
| `GET /data/province.geojson` | 200 | `http://localhost:5173` | `Content-Type: application/geo+json`, `75,165` bytes |

Build frontend (`npm run build` trong `frontend/`):
- **Thành công (`exit 0`)** trong `806 ms`.
- Đầu ra: `dist/index.html` (`0.43 kB`), `dist/assets/index-*.css` (`89.47 kB`), `dist/assets/index-*.js` (`2,076.99 kB`, cảnh báo kích thước bundle mặc định của Vite do `wemap-gl-js`).

## 3. Bảng biến môi trường (Local vs Production)

### Backend (`backend/.env` hoặc Render Environment Variables)

| Biến | Local (demo) | Production (Render) | Ghi chú |
|---|---|---|---|
| `DATA_DIR` | `data/processed` | `data/processed` | Hoặc `data/samples` khi test nhanh |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | `https://<frontend-domain>.vercel.app` | Không thêm dấu `/` cuối |
| `WEMAP_API_KEY` | `<khóa riêng trong .env>` | Điền trên Render (`sync: false`) | **Tuyệt đối không commit** |
| `GZIP_MIN_SIZE` | `1024` | `1024` | Áp dụng sau khi merge PR T028 |
| `CACHE_MAX_AGE` | `300` | `300` | Áp dụng sau khi merge PR T028 |

### Frontend (`frontend/.env` hoặc Vercel Environment Variables)

| Biến | Local (demo) | Production (Vercel) | Ghi chú |
|---|---|---|---|
| `VITE_WEMAP_TOKEN` | `<token riêng trong .env>` | Điền trên Vercel UI | **Tuyệt đối không commit** |
| `VITE_API_BASE_URL` | `http://localhost:8000` | `https://<backend-service>.onrender.com` | Không thêm dấu `/` cuối |
| `VITE_MAP_CENTER` | `106.0511,20.6464` | `106.0511,20.6464` | `[lng, lat]` TP Hưng Yên |
| `VITE_MAP_ZOOM` | `10` | `10` | Mức zoom ban đầu |

## 4. Hướng dẫn deploy nhanh (nếu nhóm làm P1)

1. **Backend trên Render:** kết nối repo GitHub → Blueprint nhận `render.yaml` (`rootDir: backend`, `buildCommand: pip install -r requirements.txt`, `startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `healthCheckPath: /api/health`).
2. Lưu ý với `render.yaml`: vì `DATA_DIR=data/processed` trỏ lên thư mục cha của `backend/`, đảm bảo dịch vụ build từ repo root (mặc định của Render khi dùng `rootDir: backend` vẫn giữ toàn bộ repo trên disk).
3. **Frontend trên Vercel:** chọn Root Directory là `frontend` (đã có `frontend/vercel.json` cấu hình `vite`, `npm run build`, `dist`, SPA rewrite); khai báo đủ 4 biến `VITE_*` trên trang quản trị Vercel.
4. Cập nhật `CORS_ORIGINS` trên Render bằng domain Vercel thật rồi redeploy.

## 5. Kiểm tra bảo mật

- `render.yaml` và `frontend/vercel.json` không chứa token hay API key thật (`WEMAP_API_KEY` đặt `sync: false`).
- Đã kiểm tra `git status` / `git diff`: không có `.env`, không có secret.
