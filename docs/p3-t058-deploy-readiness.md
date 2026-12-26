# T058 – Kiểm tra sẵn sàng deploy (Render + Vercel) & hướng dẫn test domain/điện thoại

**Ngày kiểm tra:** 26/12/2026  
**Người thực hiện:** P3 – Phan Anh  
**Nhánh PR:** `feat/p3-t058-deploy-readiness-script` (trên nền `develop` `e4871eb`)

## 1. Trạng thái triển khai

- **Phương án chính (P0):** Demo local trên máy thuyết trình (không phụ thuộc tài khoản cloud hay cold-start).
- **Phương án mở rộng (P1 – Deploy công khai):** **Chưa deploy live** lên Render/Vercel ở bước tự động này vì cần tài khoản hosting công khai; đã có sẵn `render.yaml`, `frontend/vercel.json` và script tự động kiểm tra sẵn sàng [`scripts/verify_deploy_ready.ps1`](../scripts/verify_deploy_ready.ps1).

## 2. Kết quả chạy `scripts/verify_deploy_ready.ps1`

### Lần 1 – Chế độ mặc định (fail-closed)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify_deploy_ready.ps1 -Port 8058 -SkipFrontendBuild
```
- **Exit code:** `1` (chặn đúng theo thiết kế vì trên base `e4871eb` chưa merge PR T053 xóa 2 giá trị lộ trong `backend/.env.example` & `frontend/.env.example` từ commit `0806eeb`).
- `render.yaml`, `frontend/vercel.json` và backend production-style (`Origin: https://hungyen-market-research.vercel.app`) đều `[OK]`.

### Lần 2 – Bỏ qua bước bảo mật (`-SkipSecurityCheck`) để kiểm toàn bộ build & CORS cloud
```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify_deploy_ready.ps1 -Port 8058 -SkipSecurityCheck
```
- **Exit code:** `0` (`SAN SANG DEPLOY`).
- `[OK] 1/5 render.yaml`: đủ `rootDir: backend`, `healthCheckPath: /api/health`, `sync: false`, `DATA_DIR`, `CORS_ORIGINS`.
- `[OK] 2/5 frontend/vercel.json`: hợp lệ (`buildCommand='npm run build'`, `outputDirectory='dist'`, `rewrites=1`).
- `[OK] 4/5 Backend production-style`: `Origin=https://hungyen-market-research.vercel.app`, `layers=5`, `gzip=gzip`, `Cache-Control='public, max-age=300'`.
- `[OK] 5/5 Frontend build`: `619 modules transformed`, `1.50s`, tồn tại `frontend/dist/index.html`.

> Sau khi merge PR **T053** (`fix/p3-t053-security-readme`), chạy `verify_deploy_ready.ps1` ở chế độ mặc định (không cần `-SkipSecurityCheck`) sẽ exit `0`.

## 3. Checklist test sau khi deploy live (trên điện thoại & máy khác)

1. Mở link frontend Vercel bằng **4G/Wi-Fi ngoài** trên điện thoại (khung ~`390×844`).
2. Xác nhận **không có lỗi mixed-content** (cả frontend và `VITE_API_BASE_URL` đều dùng `https://`).
3. Xác nhận **không có lỗi CORS** trong Console khi gọi `/api/layers` và `/data/*.geojson` từ domain Vercel.
4. Xác nhận **bản đồ WeMap hiển thị bằng token đã cấp trên Vercel UI** (không commit token lên Git); thử chuyển sang **"Nền trơn"** nếu mạng chậm.
5. Kiểm tra đủ 5 lớp dữ liệu, bộ lọc, 3 biểu đồ ECharts và nút thu gọn panel / chú giải.
6. Lưu ý cold-start Render free tier: mở `/api/health` trước khi demo 2–5 phút để server thức dậy.
