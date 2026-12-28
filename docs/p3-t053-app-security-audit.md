# T053 – Rà soát ứng dụng, bảo mật & xử lý sự cố lộ khóa trong `.env.example`

**Ngày kiểm tra:** 26/12/2026  
**Người thực hiện:** P3 – Phan Anh  
**Nhánh PR:** `fix/p3-t053-security-readme` (trên nền `develop` `e4871eb`)

## 1. Cảnh báo bảo mật nghiêm trọng đã phát hiện & khắc phục

Khi chạy `python scripts/check_security.py` trên `develop` (`e4871eb`), script đã phát hiện **2 giá trị không rỗng (độ dài 30 ký tự)** bị commit nhầm vào 2 file mẫu tại commit **`0806eeb` (`demo2 - fe`)**:

- `backend/.env.example`: `WEMAP_API_KEY` chứa giá trị 30 ký tự (đã được xóa về rỗng `WEMAP_API_KEY=` trong PR này).
- `frontend/.env.example`: `VITE_WEMAP_TOKEN` chứa giá trị 30 ký tự (đã được xóa về rỗng `VITE_WEMAP_TOKEN=` trong PR này).

*Không giá trị thật nào được in ra log hoặc ghi vào báo cáo này.*

> **Hành động bắt buộc cho chủ tài khoản WeMap (P3 – Phan Anh):** Vì commit `0806eeb` vẫn tồn tại trong lịch sử Git (và repo đã push lên GitHub), cần **đổi/thu hồi ngay API key & access token WeMap đã lộ** trên trang quản trị WeMap, sau đó cập nhật khóa mới vào `backend/.env` và `frontend/.env` cục bộ (không commit).

## 2. Kết quả kiểm tra bảo mật sau khi khắc phục

| Hạng mục | Lệnh / Cách kiểm | Kết quả |
|---|---|---|
| Không có `.env` thật bị track | `git ls-files` | `0` file `.env` bị track |
| `.gitignore` chặn đủ 3 file `.env` | `git check-ignore -v backend/.env frontend/.env scripts/.env` | Đạt (`.gitignore:19:*.env`) |
| Kiểm tra `.env.example`, mẫu secret & dung lượng | `python scripts/check_security.py` | Exit `0` (**`0 lỗi`**, `1 cảnh báo` `roads.geojson` `19.91 MiB`) |
| Quét JWT / GitHub PAT / Google key | `git grep -n -E ...` (ngoài `.geojson`/binary) | `0` kết quả khớp |
| Manifest & build frontend | `data/processed/layers.json` + `npm run build` | `complete=true` (5 lớp); build exit `0` (`619` modules) |

## 3. Đồng bộ `backend/.env.example` và `README.md`

- `backend/.env.example`: xóa rỗng `WEMAP_API_KEY=`, đồng bộ `CORS_ORIGINS` bổ sung cổng `vite preview` (`4173`).
- `frontend/.env.example`: xóa rỗng `VITE_WEMAP_TOKEN=`, giữ nguyên cấu trúc 4 biến `VITE_*`.
- `README.md`: cập nhật mục **Trạng thái hiện tại** từ *scaffold* sang trạng thái thực tế M2/M3 (5 lớp dữ liệu thật, backend GZip/Cache/CORS, frontend WeMap + ECharts 3 biểu đồ, phương án deploy P0 local / P1 Render + Vercel) và bổ sung lệnh `check_security.py` + `smoke_test_backend.ps1`.
