# T028 – Rà soát backend FastAPI, GZip/Cache & Benchmark `/data/*`

**Ngày đo:** 22/12/2026  
**Người thực hiện:** P3 – Phan Anh  
**Nhánh:** `feat/p3-t028-backend-gzip-smoketest`  
**Dữ liệu đo:** `DATA_DIR=data/processed` (trên nhánh này chưa gồm `data/processed/layers.json` do tách nhánh riêng với T023, vì vậy `/api/layers` trả fallback rỗng an toàn HTTP 200).

## 1. Benchmark thực tế `/data/*.geojson` (Raw vs GZip)

Đo trực tiếp trên localhost (`http://127.0.0.1:8028`, `Origin: http://localhost:5173`) bằng script `scripts/smoke_test_backend.ps1`:

| File | HTTP | Raw bytes | `Content-Length` (raw) | GZip wire bytes | Giảm dung lượng | Raw (ms) | GZip (ms) | `Cache-Control` | `Content-Type` |
|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| `province.geojson` | 200 | 75,165 | 75,165 | 7,517 | 90.0% | 27.6 | 4.6 | `public, max-age=300` | `application/geo+json` |
| `wards.geojson` | 200 | 7,240,009 | 7,240,009 | 587,088 | 91.9% | 60.7 | 142.0 | `public, max-age=300` | `application/geo+json` |
| `roads.geojson` | 200 | 20,876,865 | 20,876,865 | 1,896,396 | 90.9% | 120.0 | 354.5 | `public, max-age=300` | `application/geo+json` |
| `pois.geojson` | 200 | 790,613 | 790,613 | 86,504 | 89.1% | 11.0 | 24.0 | `public, max-age=300` | `application/geo+json` |
| `companies.geojson` | 200 | 54,104 | 54,104 | 5,630 | 89.6% | 3.9 | 4.5 | `public, max-age=300` | `application/geo+json` |
| **Tổng** | — | **29,036,756** | — | **2,583,135** | **91.1%** | — | — | — | — |

Nhận xét:
- `roads.geojson` giảm từ **19.91 MiB** xuống **1.81 MiB** khi truyền qua HTTP có nén GZip (tiết kiệm **90.9%** băng thông).
- Trên loopback nội bộ (`127.0.0.1`), thời gian nén GZip cho `roads.geojson` tăng ~234 ms do CPU nén trực tiếp; khi truy cập qua mạng Internet/Wi-Fi hoặc deploy cloud, lợi ích giảm băng thông 91% giúp tổng thời gian tải nhanh hơn rõ rệt. Kết hợp `Cache-Control: public, max-age=300` giúp trình duyệt không phải tải lại liên tục.
- Toàn bộ phản hồi đã nén đều giữ nguyên header `Access-Control-Allow-Origin: http://localhost:5173`.

## 2. Rà soát `backend/app/main.py`

| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| `DATA_DIR` | Đạt | Đọc từ env (mặc định `data/processed`); đặt `load_dotenv(..., override=False)` để biến môi trường shell (`$env:DATA_DIR`) luôn được ưu tiên hơn `.env` |
| `CORS_ORIGINS` | Đạt | Tách danh sách theo dấu phẩy; đăng ký `CORSMiddleware` **sau** `GZipMiddleware` (LIFO) để CORS luôn ở lớp ngoài cùng |
| Thiếu hoặc hỏng `layers.json` | Đạt | Trả HTTP 200 với `{"province": null, "updatedAt": null, "complete": false, "layers": []}` thay vì lỗi 500 |
| `GZipMiddleware` | Đạt | Cấu hình qua `GZIP_MIN_SIZE` (mặc định `1024` bytes) |
| `Cache-Control` trên `/data/*` | Đạt | `CachedStaticFiles` gắn `public, max-age=300` (cấu hình qua `CACHE_MAX_AGE`; đặt `0` để chuyển thành `no-cache`) |
| Unit test | Đạt | `backend/tests/test_api.py` – **6/6 test passed** (`unittest`) |

## 3. Lệnh smoke test (Windows PowerShell 5.1)

Chạy kiểm tra nhanh tự động (đã kèm đo raw vs gzip):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/smoke_test_backend.ps1 -BaseUrl "http://127.0.0.1:8000"
```

Hoặc kiểm tra thủ công từng endpoint bằng `Invoke-WebRequest -UseBasicParsing`:

```powershell
Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:8000/api/health"
Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:8000/api/layers" -Headers @{ Origin = "http://localhost:5173" }
Invoke-WebRequest -UseBasicParsing -Method Head -Uri "http://127.0.0.1:8000/data/wards.geojson"
```
