# Market Research – Bản đồ dữ liệu tỉnh Hưng Yên (WeMap SDK)

Dự án cuối kỳ: xây dựng hệ thống **Market Research** cho **tỉnh Hưng Yên**, hiển thị trực quan 6 nhóm dữ liệu trên bản đồ bằng **WeMap GL JS**.

**Tỉnh đã chốt: Hưng Yên (mã 33)** – được xem là vùng chiến lược trong thời gian gần đây nhờ vị trí kết nối Hà Nội – Hải Phòng, hạ tầng giao thông và thu hút đầu tư công nghiệp – đô thị; sau sáp nhập 2025 với Thái Bình, quy mô và không gian phát triển mở rộng. Dữ liệu dùng địa bàn Hưng Yên sau sáp nhập (từ 01/7/2025), không dùng Hưng Yên cũ.

Các nhóm dữ liệu:

1. Địa giới hành chính tỉnh
2. Các xã/phường trong tỉnh
3. Hệ thống đường phố, ngõ ngách
4. Các điểm PoI (địa điểm quan tâm)
5. Dân số phân bố theo xã/phường
6. Các công ty trong tỉnh (có tọa độ)

Tài liệu bàn giao kèm theo: slide thuyết trình, báo cáo, demo chạy được.

## Trạng thái hiện tại

Dự án đang ở **giai đoạn hoàn thiện MVP / M2–M3**:

- **[Demo M1](http://127.0.0.1:5173/?preview=m1):** ranh giới tỉnh và 104 xã/phường, tô màu theo mật độ hoặc dân số năm 2025 (dùng nền trơn + dữ liệu thật từ FastAPI, không cần token WeMap). **[Bản đầy đủ](http://127.0.0.1:5173/)** có thêm đường, PoI và doanh nghiệp.
- **Dữ liệu thật tỉnh Hưng Yên (sau sáp nhập 01/7/2025, mã 33):** đủ 5 file GeoJSON trong `data/processed/` (`province`: 1, `wards`: 104 xã/phường + dân số 3.567.943, `roads`: 85.655 đoạn, `pois`: 3.345 điểm, `companies`: 30 mẫu đang mở rộng) kèm `data/processed/layers.json` (`check_data.py` 0 lỗi).
- **Backend FastAPI (`backend/`):** `/api/health`, `/api/layers`, `/data/*` có nén `GZipMiddleware` (giảm ~91% băng thông), `Cache-Control`, CORS (cả `5173` và `4173`), unit tests (`backend/tests/test_api.py`) và smoke test (`scripts/smoke_test_backend.ps1`).
- **Frontend React + Vite + WeMap GL JS + ECharts (`frontend/`):** bản đồ 5 lớp, choropleth mật độ/dân số, bộ lọc, tìm kiếm, chuyển nền **"Nền trơn"** offline và 3 biểu đồ thống kê (top 10 dân số, cơ cấu công ty, PoI theo nhóm).
- **Bảo mật & vận hành:** `scripts/check_security.py`, `scripts/backup_local.ps1`, `scripts/verify_deploy_ready.ps1`.
- **Triển khai:** chốt phương án **demo local (P0)** mặc định; đã có sẵn cấu hình **Render (`render.yaml`) + Vercel (`frontend/vercel.json`)** nếu nhóm triển khai link công khai (P1).

[Cách chạy](#bắt-đầu-nhanh) · [Kịch bản và ảnh demo](docs/07-thuyet-trinh-va-bao-cao.md#demo-m1) · [Kết quả QA và lỗi cần sửa](docs/qa-checklist.md) · [Phạm vi đề bài](docs/01-de-bai-va-pham-vi.md)

## Thành viên và vai trò

| Mã | Thành viên | Vai trò | Nhiệm vụ chính |
|---|---|---|---|
| **P1** | **Minh Tuấn** | Data nền | Địa giới tỉnh Hưng Yên, xã/phường, dân số theo xã/phường |
| **P2** | **Viết Cường** | Data lớp động | Đường phố, PoI, danh sách công ty + geocode tọa độ |
| **P3** | **Phan Anh** | Backend + tích hợp + giữ token | Xin/quản lý token WeMap, API, manifest, deploy, hỗ trợ kỹ thuật |
| **P4** | **Minh Quân** | Design + FE bản đồ | Figma, giao diện, WeMap GL JS, layer, popup, filter |
| **P5** | **Tuấn Anh** | FE dashboard + QA + slide/báo cáo/demo | Biểu đồ, panel, kiểm thử, slide, báo cáo, kịch bản demo |

Chi tiết: [`docs/04-phan-cong-5-nguoi.md`](docs/04-phan-cong-5-nguoi.md).

## Bắt đầu nhanh

Mở **hai terminal PowerShell** tại thư mục gốc repo trên nhánh có M1. Cần Python ≥ 3.11, Node.js 20.19+ thuộc dòng 20 hoặc ≥ 22.12 và npm. Kiểm tra nhánh bằng `git branch --show-current`.

### 1. Backend

```powershell
Set-Location backend
# Lần đầu hoặc khi requirements.txt thay đổi:
if (-not (Test-Path .\.venv\Scripts\python.exe)) { python -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Mỗi lần chạy:
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Giữ terminal này mở. [Health](http://127.0.0.1:8000/api/health) phải trả `{"status":"ok"}`. [Danh mục lớp](http://127.0.0.1:8000/api/layers) phải có `province` và `wards`. Nếu đã cấu hình dữ liệu mẫu, đặt `DATA_DIR=data/processed` trong `backend/.env` rồi khởi động lại backend.

### 2. Frontend

```powershell
Set-Location frontend
npm.cmd ci                    # Lần đầu hoặc khi package-lock.json thay đổi
npm.cmd run build             # Kiểm tra bản build trước demo, đầu ra: dist/
npm.cmd run dev -- --strictPort
```

Mở **[M1 · Bản đồ dân số](http://127.0.0.1:5173/?preview=m1)**. Đợi **2/2 đang bật**, rê chuột lên một xã, chuyển **Mật độ dân số → Dân số**, sau đó thử từng công tắc. Mở **Chú giải** nếu đang thu gọn. Dừng hai terminal bằng `Ctrl+C`. Lần sau chỉ cần chạy lệnh Uvicorn và `npm.cmd run dev -- --strictPort` trong hai thư mục tương ứng.

> Nếu cần nền WeMap, đặt `VITE_WEMAP_TOKEN` do P3 cấp trong `frontend/.env` và khởi động lại Vite. Nếu đã có `.env`, kiểm tra `VITE_API_BASE_URL=http://localhost:8000`. Không đưa token vào tài liệu, ảnh hoặc Git.

### 3. Kiểm tra dữ liệu, bảo mật và smoke test

```powershell
# Dữ liệu thật (data/processed/)
python scripts/check_data.py
python scripts/build_manifest.py

# Dữ liệu mẫu (data/samples/)
python scripts/check_data.py --data-dir data/samples
python scripts/build_manifest.py --data-dir data/samples

# Kiểm tra bảo mật repo & kích thước GeoJSON
python scripts/check_security.py

# Smoke test & benchmark GZip backend (khi uvicorn đang chạy ở cổng 8000)
powershell -ExecutionPolicy Bypass -File scripts/smoke_test_backend.ps1 -BaseUrl "http://127.0.0.1:8000"
```

### 4. Xử lý nhanh lỗi CORS, cổng và Windows PowerShell

- **Lỗi CORS khi frontend (`localhost:5173` hoặc `127.0.0.1:5173`) gọi `/api/layers` hoặc `/data/*`:** kiểm tra `CORS_ORIGINS` trong `backend/.env` đã có đúng origin (mặc định `http://localhost:5173,http://127.0.0.1:5173`, không có dấu `/` cuối), sau đó khởi động lại `uvicorn`.
- **Cổng `8000` hoặc `5173` đang bị chiếm:** kiểm tra tiến trình bằng `Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue`, dừng cửa sổ terminal cũ hoặc đổi cổng backend (`uvicorn app.main:app --reload --port 8001` kèm cập nhật `VITE_API_BASE_URL`).
- **PowerShell chặn script:** dùng trực tiếp `.\.venv\Scripts\python.exe` và `npm.cmd` như trên, không cần kích hoạt môi trường hoặc đổi chính sách.
- **Thiếu thư viện khi chạy script dữ liệu (P1/P2):** chạy `pip install -r scripts/requirements.txt` (bao gồm `geopandas`, `shapely`, `pyproj`, `pandas`, `requests`, `python-dotenv`). Riêng `check_data.py` và `build_manifest.py` chỉ cần Python chuẩn.

Hướng dẫn đầy đủ: [`docs/06-van-hanh-va-trien-khai.md`](docs/06-van-hanh-va-trien-khai.md).

## Cấu trúc thư mục

```text
.
├── README.md
├── CONTRIBUTING.md
├── .gitignore
├── Ke_hoach_du_an_Market_Research.xlsx   # Kế hoạch 5 người / 20 ngày (nguồn sự thật duy nhất)
├── docs/                     # Tài liệu dự án
├── frontend/                 # React + Vite + WeMap GL JS
│   ├── src/App.jsx
│   ├── src/components/MapView.jsx
│   └── .env.example
├── backend/                  # FastAPI phục vụ dữ liệu
│   ├── app/main.py
│   ├── requirements.txt
│   └── .env.example
├── scripts/                  # Script dữ liệu + kiểm tra
│   ├── schema.py
│   ├── check_data.py
│   ├── build_manifest.py
│   └── requirements.txt
└── data/
    ├── raw/                  # Dữ liệu thô (không commit file lớn)
    ├── processed/            # Dữ liệu đã làm sạch (nguồn backend đọc)
    └── samples/              # Dữ liệu mẫu để dev giao diện
```

## Tài liệu

| File | Nội dung |
|---|---|
| [`docs/00-thuat-ngu.md`](docs/00-thuat-ngu.md) | Từ điển thuật ngữ dễ hiểu cho người mới |
| [`docs/01-de-bai-va-pham-vi.md`](docs/01-de-bai-va-pham-vi.md) | Đề bài, sản phẩm, phạm vi, tiêu chí nghiệm thu |
| [`docs/02-kien-truc-va-cong-nghe.md`](docs/02-kien-truc-va-cong-nghe.md) | Kiến trúc, công nghệ, lý do chọn, giới hạn WeMap |
| [`docs/03-du-lieu-va-schema.md`](docs/03-du-lieu-va-schema.md) | 6 lớp dữ liệu, nguồn, schema GeoJSON, manifest |
| [`docs/04-phan-cong-5-nguoi.md`](docs/04-phan-cong-5-nguoi.md) | Thành viên, vai trò, đầu ra, quy tắc phối hợp |
| [`Ke_hoach_du_an_Market_Research.xlsx`](Ke_hoach_du_an_Market_Research.xlsx) | **Kế hoạch 4 tuần (20 ngày) cho 5 thành viên (Minh Tuấn, Viết Cường, Phan Anh, Minh Quân, Tuấn Anh)** – file Excel 9 sheet: Tổng quan, Phân công, 100 đầu việc, Lịch theo ngày, Mốc & nghiệm thu, Rủi ro, Dữ liệu & API, Lệnh nhanh, Biên bản họp |
| [`docs/05-ke-hoach-thoi-gian.md`](docs/05-ke-hoach-thoi-gian.md) | Trang trỏ tới file Excel kế hoạch (giữ link cũ) |
| [`docs/06-van-hanh-va-trien-khai.md`](docs/06-van-hanh-va-trien-khai.md) | Chạy local, biến môi trường, deploy, xử lý lỗi |
| [`docs/07-thuyet-trinh-va-bao-cao.md`](docs/07-thuyet-trinh-va-bao-cao.md) | Dàn ý slide, báo cáo, kịch bản demo |

## Nguyên tắc bất di bất dịch

- **Không commit token/API key** hoặc file `.env`.
- Mỗi người làm trên nhánh riêng, mở Pull Request để người khác xem trước khi gộp vào `main`.
- Dữ liệu chốt theo schema trong `docs/03-du-lieu-va-schema.md`. Muốn đổi schema thì cả nhóm đồng ý và cập nhật tài liệu trước.
- Khi chưa có dữ liệu thật, cứ dùng `data/samples/` để làm tiếp, không ngồi chờ.
