# T068 – Sổ tay vận hành & dự phòng khi demo (lỗi mạng / token / deploy)

**Ngày lập:** 26/12/2026  
**Người phụ trách:** P3 – Phan Anh  
**Nhánh PR:** `docs/p3-t068-demo-contingency-runbook`

## 1. Kịch bản A (Chính – P0): Demo Local trên máy thuyết trình

Chạy trước giờ trình bày **10 phút**:

```powershell
# Cửa sổ 1 – Backend (tại thư mục gốc repo)
$env:DATA_DIR = "data/processed"
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000

# Cửa sổ 2 – Kiểm tra nhanh backend (GZip, CORS, 5 file GeoJSON)
powershell -ExecutionPolicy Bypass -File scripts/smoke_test_backend.ps1 -BaseUrl "http://127.0.0.1:8000"

# Cửa sổ 3 – Frontend (chế độ dev hoặc preview bản build)
cd frontend
npm run dev       # http://localhost:5173
# Hoặc chạy bản build production:
# npm run build; npm run preview   # http://localhost:4173 (cần CORS cổng 4173 trong backend/.env)
```

Mở trình duyệt, nhấn `F12` → xác nhận Console không có lỗi đỏ, bật thử 5 lớp, lọc, tìm kiếm và tab **Thống kê** (3 biểu đồ ECharts).

## 2. Kịch bản B (Mở rộng – P1): Deploy công khai Render + Vercel

1. Trước khi deploy, chạy cổng kiểm tra sẵn sàng (cần merge PR T053 trước để qua bước bảo mật):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/verify_deploy_ready.ps1 -Port 8058
   ```
2. **Backend (Render):** dùng Blueprint [`render.yaml`](../render.yaml); điền `CORS_ORIGINS=<link-vercel-khong-dau-gach-cheo>` và `WEMAP_API_KEY` (khóa mới).
3. **Frontend (Vercel):** chọn Root Directory `frontend` (dùng [`frontend/vercel.json`](../frontend/vercel.json)); khai báo 4 biến `VITE_WEMAP_TOKEN`, `VITE_API_BASE_URL`, `VITE_MAP_CENTER`, `VITE_MAP_ZOOM`.
4. **Chống cold-start Render:** mở `https://<backend-service>.onrender.com/api/health` trước giờ thuyết trình **5 phút** để đánh thức server.

## 3. Kịch bản C (Sự cố): Mất mạng / hết quota / token WeMap lỗi

### Cấp 1 – Chuyển ngay sang chế độ offline **"Nền trơn"**
Trong giao diện `MapView.jsx` (góc bản đồ), đổi dropdown **Bản đồ nền** từ `WeMap` sang **`Nền trơn`**:
- Không cần Internet, không cần token WeMap.
- Toàn bộ 5 lớp GeoJSON local (`province`, `wards`, `roads`, `pois`, `companies`), choropleth mật độ/dân số, bộ lọc, tìm kiếm và 3 biểu đồ ECharts vẫn hoạt động 100%.

### Cấp 2 – Thay / xoay vòng (rotate) token & API key WeMap
> **Khẩn cấp:** Commit `0806eeb` trên `develop` từng chứa giá trị 30 ký tự trong `backend/.env.example` và `frontend/.env.example` (đã xóa về rỗng ở PR **T053**). Phải **thu hồi/đổi khóa mới** trên trang quản trị WeMap trước buổi demo.

Quy trình thay khóa dự phòng:
1. Cập nhật `VITE_WEMAP_TOKEN=<token-moi>` trong `frontend/.env` và `WEMAP_API_KEY=<key-moi>` trong `backend/.env` (**không commit**).
2. Tắt và chạy lại `npm run dev` (hoặc rebuild `npm run build` nếu dùng `preview`) và khởi động lại `uvicorn`.
3. Chạy `python scripts/check_security.py` để xác nhận không có khóa thật lọt vào Git.

### Cấp 3 – Phát video demo quay sẵn & bộ ảnh dự phòng
- Phát video demo dự phòng lưu cục bộ (`deliverables/demo-video.mp4` hoặc link Drive trong `deliverables/demo-video.url` – sẽ quay ở `T073`/`T078`/`T088`).
- Dự phòng cuối: trình bày bằng ảnh chụp màn hình chất lượng cao trong `docs/screenshots/` kèm slide PDF.

## 4. Checklist sao lưu (backup) trước dry run

Đã kiểm tra khô trên `develop` (`e4871eb`):
```powershell
powershell -ExecutionPolicy Bypass -File scripts/backup_local.ps1 -DryRun
# Kết quả: DRYRUN_EXIT=0, 20 file (data/processed, SOURCE.md, companies.csv, backend/.env, frontend/.env)
```

Trước mỗi buổi dry run / demo:
- [ ] Chạy thật `powershell -ExecutionPolicy Bypass -File scripts/backup_local.ps1` (tự lưu ra `%USERPROFILE%\HungYen_ResearchMarket_Backups\<timestamp>`, ngoài repo).
- [ ] Sao chép `data/processed/`, slide PDF, báo cáo PDF và video demo lên USB + Google Drive dự phòng.
- [ ] **Không** tải file `.env` lên thư mục Google Drive công khai hoặc nhóm chat chung.
