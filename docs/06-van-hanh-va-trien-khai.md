# 06. Vận hành và triển khai

Hướng dẫn dành cho cả người chưa từng chạy dự án web. Làm đúng thứ tự từ trên xuống.

## 1. Cài công cụ (làm 1 lần)

| Công cụ | Phiên bản | Dùng để | Kiểm tra |
|---|---|---|---|
| Node.js | >= 20 | Chạy frontend | `node -v` |
| Python | >= 3.11 | Chạy backend + script dữ liệu | `python --version` |
| Git | mới | Lấy code, nộp bài | `git --version` |
| VS Code | mới | Sửa code | – |
| QGIS | 3.x (không bắt buộc) | Xem/sửa bản đồ trước khi xuất GeoJSON | – |

## 2. Lấy code và cấu hình token

```powershell
# Tải repo (thay <URL-REPO> bằng link GitHub của nhóm)
git clone <URL-REPO>
cd "BT cuối kì final"
```

> **P3 – Phan Anh là người giữ token WeMap.** P3 tạo file `.env` từ `.env.example` và gửi token riêng cho P4 – Minh Quân. Không đưa token lên GitHub, không gửi vào nhóm công khai.

## 3. Chạy backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

- Nếu PowerShell báo không cho chạy script `.ps1`, chạy lệnh này rồi thử lại:
  `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`
- Kiểm tra:
  - Mở `http://localhost:8000/api/health` → thấy `{"status":"ok"}`.
  - Mở `http://localhost:8000/api/layers` → thấy danh mục lớp (có thể rỗng nếu chưa có `data/processed/layers.json`).

### Chạy với dữ liệu mẫu (khi chưa có dữ liệu thật)

Mở PowerShell mới tại `backend/`:

```powershell
$env:DATA_DIR="data/samples"
uvicorn app.main:app --reload --port 8000
```

Trong `.env` cũng có thể đặt `DATA_DIR=data/samples` (nhớ đổi lại `data/processed` khi dùng dữ liệu thật).

## 4. Chạy frontend (React + Vite + WeMap)

Mở PowerShell mới tại `frontend/`:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
notepad .env
```

Điền token do P3 (Phan Anh) cấp vào dòng `VITE_WEMAP_TOKEN=...` rồi lưu. Sau đó:

```powershell
npm run dev
```

Mở `http://localhost:5173`:
- Nếu chưa có token: trang hiện hướng dẫn thay cho bản đồ.
- Nếu có token: bản đồ WeMap hiện ra; sidebar hiển thị danh sách lớp từ backend.
- Muốn build bản chạy thật: `npm run build` → thư mục `frontend/dist/`.

## 5. Quy trình làm dữ liệu

1. Bỏ file thô vào `data/raw/<lop>/` (không commit file nặng) + viết `SOURCE.md`.
2. Xử lý (QGIS/Python) → xuất file đúng tên vào `data/processed/`.
3. Kiểm tra:

```powershell
# Mới có vài file
python scripts/check_data.py --partial

# Khi đủ 5 file
python scripts/check_data.py

# Tạo lại danh mục lớp cho frontend
python scripts/build_manifest.py
```

4. Thông báo nhóm: "đã xong lớp X" kèm số đối tượng. P3/P4 không cần làm gì thêm: backend tự đọc file mới, frontend tải lại manifest.

> Script `check_data.py` và `build_manifest.py` chỉ cần Python chuẩn, không cần cài thêm thư viện.
> Script thu thập/xử lý dữ liệu (P1, P2) cần cài thêm trên Windows PowerShell:
>
> ```powershell
> python -m venv .venv-scripts
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
> .\.venv-scripts\Scripts\Activate.ps1
> pip install --upgrade pip
> pip install -r scripts/requirements.txt
> ```
>
> Gồm: `geopandas`, `shapely`, `pyproj` (dùng cho script simplify tọa độ theo mét), `pandas`, `requests`, `python-dotenv`.
>
> **Gợi ý cho P1/P2 khi gặp lỗi công cụ:**
> - Nếu cài `geopandas`/`pyproj` bằng `pip` lỗi biên dịch trên Windows: nâng cấp `pip` mới nhất để tải binary wheel dựng sẵn, hoặc cài qua Miniconda (`conda install -c conda-forge geopandas pyproj shapely`).
> - Nếu Overpass API timeout/429 khi tải đường hoặc PoI: thu nhỏ vùng truy vấn (theo từng xã/huyện hoặc lưới bounding box), tăng thời gian chờ hoặc chuyển sang endpoint mirror Overpass.
> - Khi mở kiểm tra GeoJSON bằng QGIS: giữ hệ tọa độ lớp xuất là `EPSG:4326` (WGS84, thứ tự `[lng, lat]`).

## 6. Biến môi trường

### Frontend (`frontend/.env`)

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `VITE_WEMAP_TOKEN` | Access token WeMap do P3 – Phan Anh cấp | (trống → hiện hướng dẫn) |
| `VITE_API_BASE_URL` | Địa chỉ backend | `http://localhost:8000` |
| `VITE_MAP_CENTER` | Tọa độ ban đầu `lng,lat` | `106.0511,20.6464` (TP Hưng Yên; P4 căn lại theo `province.geojson` khi có dữ liệu thật) |
| `VITE_MAP_ZOOM` | Mức zoom ban đầu | `10` |

Sau khi sửa `.env`, phải tắt và chạy lại `npm run dev`.

### Backend (`backend/.env`)

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `WEMAP_API_KEY` | API key cho script gọi WeMap Geocoder/Routing | (trống) |
| `CORS_ORIGINS` | Các domain được phép gọi API, cách nhau dấu phẩy | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173` |
| `DATA_DIR` | Thư mục dữ liệu backend đọc (tương đối từ gốc repo hoặc tuyệt đối) | `data/processed` |

## 7. Các endpoint hiện có

| Method | URL | Trả về |
|---|---|---|
| GET | `/api/health` | `{"status": "ok"}` |
| GET | `/api/layers` | Nội dung `layers.json`; nếu chưa có: `{"province": null, "updatedAt": null, "complete": false, "layers": []}` |
| GET | `/data/<ten-file>.geojson` | File GeoJSON tương ứng trong thư mục dữ liệu |

## 8. Triển khai (khi cần link công khai) – ưu tiên P1 (nên có)

**Frontend (Vercel/Netlify):**
- Kết nối repo GitHub; thư mục gốc `frontend`; lệnh build `npm run build`; thư mục xuất `dist`.
- Khai báo biến môi trường `VITE_WEMAP_TOKEN` và `VITE_API_BASE_URL` (link backend đã deploy) trên trang quản trị.

**Backend (Render/Railway/Fly.io):**
- Thư mục gốc `backend`; lệnh chạy `uvicorn app.main:app --host 0.0.0.0 --port $PORT` (hoặc theo hướng dẫn nền tảng).
- Khai báo biến `WEMAP_API_KEY`, `DATA_DIR=data/processed`, `CORS_ORIGINS=<link frontend>`.
- Dữ liệu `data/processed` phải có trong repo (file nhỏ) hoặc mount ổ đĩa/ storage.

> Nếu deploy rối hoặc hết thời gian: **demo local là đủ**. Luôn quay video màn hình dự phòng.

## 9. Checklist trước buổi demo

- [ ] P3 – Phan Anh kiểm tra token còn hạn/quota, key dự phòng sẵn sàng.
- [ ] Chạy local được trên máy demo: backend → frontend → mở `http://localhost:5173`.
- [ ] Dữ liệu thật trong `data/processed/` đã build manifest mới nhất (`layers.json`).
- [ ] Bản đồ hiện đủ lớp; bật/tắt, popup, bộ lọc, biểu đồ hoạt động.
- [ ] Video demo dự phòng đã lưu trên máy + Google Drive.
- [ ] Slide PDF + bản online; báo cáo PDF; có file dự phòng trên USB/Drive.
- [ ] Máy demo không phụ thuộc mạng ngoài (trừ bản đồ nền WeMap; nếu rớt mạng thì dùng video).

## 10. Xử lý lỗi thường gặp

| Lỗi | Nguyên nhân hay gặp | Cách xử lý |
|---|---|---|
| Trang hiện "Chưa có VITE_WEMAP_TOKEN" | Chưa tạo `frontend/.env` hoặc chưa điền token | Tạo file `.env` từ `.env.example`, điền token, chạy lại `npm run dev` |
| Bản đồ trắng/xám, không có gì | Container không có chiều cao; token sai; mất mạng | Kiểm tra CSS `.map-container { height: 100% }`, mở Console (F12) xem lỗi, thử token |
| Sidebar báo không kết nối backend | Backend chưa chạy / sai cổng / CORS | Chạy backend ở 8000; mở thử `/api/health`; kiểm tra `VITE_API_BASE_URL` |
| `/api/layers` trả `layers: []` | Chưa có `data/processed/layers.json` | Chạy `python scripts/build_manifest.py` sau khi có file GeoJSON |
| 404 khi tải `/data/wards.geojson` | File chưa có trong thư mục `DATA_DIR` | Đặt file vào `data/processed/`; hoặc chạy backend với `DATA_DIR=data/samples` để thử |
| `check_data.py` báo tọa độ ngoài Việt Nam | Nhập nhầm `[lat, lng]` thay vì `[lng, lat]` | Đảo lại thứ tự tọa độ ở nguồn xử lý rồi xuất lại |
| Layer không hiện trên bản đồ | Tải file chưa xong; source/layer thêm sai; style chưa load | Xem Console; thêm source/layer sau `style.load`; kiểm tra key layer/source trùng |
| Đổi map style xong mất lớp riêng | Style mới xóa các layer ứng dụng | Thêm lại source/layer trong hàm xử lý `style.load` |
| File GeoJSON quá nặng, bản đồ lag | Nhiều đường/PoI, chưa simplify | Simplify, bỏ trường thừa, lọc đối tượng; bật gzip; xem lại mục 6 `docs/03` |
| Cổng 8000/5173 đang bị chiếm | Có tiến trình cũ còn chạy | Tìm PID bằng `Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue \| Select-Object OwningProcess`, dừng cửa sổ cũ (`Stop-Process -Id <PID>`) hoặc đổi cổng (`--port 8001`, Vite tự đổi) |
| Lỗi CORS khi gọi `/api/layers` hoặc `/data/*` | Origin frontend (`http://localhost:5173` khác `http://127.0.0.1:5173`) chưa khớp `CORS_ORIGINS` hoặc có dấu `/` cuối | Sửa `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173` trong `backend/.env` (không có `/` cuối), khởi động lại `uvicorn` |
| Lỗi CORS khi chạy bản build `npm run preview` | Vite preview mặc định chạy ở cổng `4173` thay vì `5173` | Cập nhật code backend mới nhất (đã hỗ trợ sẵn cổng `4173`) hoặc thêm `http://localhost:4173,http://127.0.0.1:4173` vào `CORS_ORIGINS` |
| Frontend báo thiếu package `echarts` sau khi `git pull develop` | `node_modules` cục bộ chưa cập nhật sau PR #23/#24 | Chạy `cd frontend; npm install` (hoặc `npm ci`) rồi chạy lại `npm run dev` / `npm run build` |
| Muốn kiểm tra nhanh GZip, CORS và tốc độ tải `/data/*` | Nghi ngờ file nặng hoặc backend chưa nén gzip | Chạy `powershell -ExecutionPolicy Bypass -File scripts/smoke_test_backend.ps1 -BaseUrl "http://127.0.0.1:8000"` |
| `ModuleNotFoundError: No module named 'pyproj'` / `'geopandas'` | Chưa cài đủ gói trong `scripts/requirements.txt` hoặc đang dùng sai Python/venv | Kích hoạt đúng `.venv`, chạy `pip install --upgrade pip` và `pip install -r scripts/requirements.txt` |
| PowerShell không chạy `.venv\Scripts\Activate.ps1` | Chính sách thực thi | `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` rồi chạy lại |
| `npm install` lỗi | Node quá cũ / mất mạng | Kiểm tra `node -v >= 20`, kiểm tra mạng, xóa `node_modules` cài lại |