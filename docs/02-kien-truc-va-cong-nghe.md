# 02. Kiến trúc và công nghệ

## 1. Sơ đồ tổng thể

```text
Nguồn thô (OSM, niên giám thống kê, danh sách doanh nghiệp, WeMap Geocoder)
                    │
                    ▼
      scripts Python (+ QGIS nếu cần)      (P1, P2)
                    │
                    ▼
   data/processed/*.geojson + layers.json
                    │
                    ▼
        backend FastAPI (P3)  ── /api/layers, /data/*.geojson
                    │
                    ▼
   frontend React + Vite (P4, P5)
      ├── WeMap GL JS: bản đồ nền + Source/Layer GeoJSON
      └── Biểu đồ / bộ lọc / panel thống kê
                    │
                    ▼
               Trình duyệt người dùng
```

**Ý chính:** Dữ liệu được làm sẵn thành file GeoJSON. Backend chỉ việc trả file. Frontend vẽ file lên bản đồ WeMap. Không cần database, không cần server GIS phức tạp.

## 2. Vì sao chọn kiến trúc này

- **Ít phụ thuộc:** P1/P2 chỉ cần tạo đúng file; P3 chỉ cần serve thư mục; P4/P5 phát triển giao diện bằng dữ liệu mẫu trước.
- **Dễ debug:** Mở file `.geojson` bằng Notepad cũng đọc được. Lỗi dữ liệu được `check_data.py` bắt tự động.
- **Dễ demo:** Có thể chạy offline dữ liệu trên máy; chỉ bản đồ nền WeMap cần mạng/token.
- **Vừa sức nhóm 5 người không chuyên:** không cần học PostGIS, Docker, vector tile server.

Nếu file đường/PoI quá nặng (>30 MB), thêm bước simplify hoặc cắt bớt thuộc tính. Chỉ khi vẫn quá nặng mới tính đến vector tile (P2, ngoài phạm vi mặc định).

## 3. Công nghệ sử dụng

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| Frontend | React + Vite + JavaScript | Không dùng TypeScript để giảm độ khó |
| Bản đồ | WeMap GL JS (`wemap-gl-js`) | npm package, cần `accessToken` |
| Biểu đồ | ECharts (hoặc thư viện khác) | P5 cài khi làm dashboard |
| Backend | Python FastAPI + Uvicorn | Chỉ 2 endpoint + static files |
| Xử lý dữ liệu | Python (`geopandas`, `shapely`, `requests`), QGIS nếu cần | Cài khi cần; `check_data.py` không cần thư viện ngoài |
| Thiết kế | Figma (hoặc Canva) | P4 làm wireframe trước |
| Slide / báo cáo | Google Slides / PowerPoint / Canva, Google Docs / Word | Xuất PDF khi nộp |
| Quản lý mã | Git + GitHub | Quy ước trong `CONTRIBUTING.md` |

## 4. WeMap cung cấp gì và không cung cấp gì

Đã kiểm tra `https://wemap.vn/` và `https://docs.wemap.asia/`:

**Có:**
- Bản đồ nền vector (đường, tên địa danh, ranh giới hiển thị sẵn theo style).
- WeMap GL JS: khởi tạo bản đồ, Marker/Popup, thêm dữ liệu riêng bằng Source + Layer GeoJSON, style theo thuộc tính, sự kiện click/hover.
- Plugin `WeGeocoder` (tìm địa chỉ, autocomplete, reverse), `WeRouting` (chỉ đường), `WeStyleSelector` (đổi style bản đồ).
- REST API: geocode (v1/v2), vector tile PBF (v2), raster tile (v1), vector styles, routing (v1/v2). Tài liệu v2 ghi có dữ liệu địa giới 34 tỉnh và 3.321 phường trong vector tile.

**Không có (theo tài liệu công khai):**
- Không có API tải ranh giới tỉnh/xã/phường dạng GeoJSON.
- Không có API xuất đường/PoI thành file riêng; chúng chỉ nằm trong bản đồ nền.
- Không có dữ liệu dân số.
- Không có danh sách doanh nghiệp kèm tọa độ (chỉ geocode được địa chỉ công ty).

**Kết luận:** WeMap là lớp hiển thị + tìm kiếm/chỉ đường. 6 lớp dữ liệu phải tự thu thập và chuẩn hóa theo schema dự án. Geocoder của WeMap giúp giảm việc cho khâu tọa độ công ty.

## 5. Token và bảo mật

- **Người sở hữu:** P3. Xin token/API key từ tài khoản WeMap của nhóm, quản lý hạn mức.
- **Lưu ở đâu:**
  - Frontend: `frontend/.env` → `VITE_WEMAP_TOKEN=...`
  - Backend/script: `backend/.env` hoặc `scripts/.env` → `WEMAP_API_KEY=...`
  - File mẫu `.env.example` được commit (không có giá trị thật); file `.env` bị `.gitignore` bỏ qua.
- **Chia sẻ:** qua tin nhắn riêng/kênh kín của nhóm, không gửi vào nhóm công khai, không chụp màn hình đăng slide.
- **Nếu lỡ commit token:** báo P3 ngay để đổi key, xóa khỏi lịch sử Git nếu cần.
- Token trên frontend luôn nhìn thấy được trong trình duyệt ở mức nhất định; đây là chấp nhận được với đồ án học tập, nhưng không nên dùng key có quyền cao/quota lớn.

## 6. Triển khai (deploy) – P1

- Cách đơn giản nhất: demo local bằng 2 lệnh ở `docs/06`.
- Nếu muốn link công khai:
  - Frontend: Vercel / Netlify / GitHub Pages (build `npm run build`, thư mục `dist/`).
  - Backend: Render / Railway / Fly.io (Python, lệnh `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
  - Biến môi trường khai báo trên trang deploy; không đưa file `.env` lên.
- Luôn có phương án dự phòng: chạy local + video quay sẵn buổi demo.

## 7. Rủi ro kỹ thuật và phương án

| Rủi ro | Dấu hiệu | Phương án |
|---|---|---|
| Chưa có token WeMap | Bản đồ trống, báo thiếu token | P3 xin Ngày 1; nếu quá 3 ngày chưa có thì nhờ giảng viên/liên hệ WeMap; P4 vẫn code bằng mock, chụp màn hình sau |
| Bản đồ trắng | Có token nhưng container không có chiều cao, sai tọa độ | Kiểm tra CSS `height`, center `[lng, lat]`, console |
| Dữ liệu OSM thiếu ngõ nhỏ | Đường ít, thiếu tên | Ghi rõ hạn chế; bổ sung bằng nguồn khác/WeMap nếu được; không bịa dữ liệu |
| Không có dân số cấp xã | Bảng dân số chỉ tới huyện | Dùng số liệu công bố của tỉnh; nếu phải ước tính thì ghi rõ phương pháp và đánh dấu nguồn |
| File quá nặng làm lag | Bản đồ đứng khi bật đường/PoI | Simplify, bỏ trường thừa, lọc bớt, bật gzip; đo lại kích thước |
| Đổi style bản đồ bị mất lớp riêng | Bật/tắt style xong layer biến mất | Thêm lại source/layer sau sự kiện `style.load` (theo tài liệu WeMap) |
| Geocode sai địa chỉ | Điểm công ty nằm ngoài tỉnh | Đánh dấu `geocode_status`; sửa tay điểm sai; báo cáo tỷ lệ thành công |
| Thành viên ốm/bận | Task trễ | Cột "Người dự phòng" trong `docs/04`; làm việc theo hợp đồng dữ liệu để thay thế nhanh |

## 8. Kích thước dữ liệu thực tế và phương án GZip / Cache cho FastAPI

Snapshot đo thực tế trên `origin/develop` (`a603df5`), thư mục `data/processed/`:

| File | Kích thước (bytes) | KiB | MiB | Ghi chú ngưỡng |
|---|---:|---:|---:|---|
| `province.geojson` | 75,165 | 73.40 | 0.07 | Dưới 10 MB |
| `wards.geojson` | 7,240,009 | 7,070.32 | 6.90 | Dưới 10 MB |
| `roads.geojson` | 20,876,865 | 20,387.56 | 19.91 | **>10 MB** – cần GZip / cache |
| `pois.geojson` | 790,613 | 772.08 | 0.75 | Dưới 10 MB |
| `companies.geojson` | 54,104 | 52.84 | 0.05 | Dưới 10 MB |
| **Tổng** | **29,036,756** | **28,356.21** | **27.69** | Dưới ngưỡng cứng 30 MB/file |

### Phương án tối ưu tầng phục vụ (FastAPI)

Vì `roads.geojson` vượt 10 MB (và có thể tiếp tục nặng khi dữ liệu cập nhật), backend áp dụng 2 biện pháp không làm thay đổi dữ liệu gốc của P1/P2:

1. **Nén phản hồi bằng `GZipMiddleware`:** cấu hình `minimum_size=1024` (đọc từ biến môi trường `GZIP_MIN_SIZE`, mặc định `1024` bytes). Văn bản GeoJSON có độ lặp cao nên thường giảm khoảng 70–85% dung lượng truyền qua mạng.
2. **Cache HTTP cho `/data/*`:** kế thừa `StaticFiles` để gắn header `Cache-Control: public, max-age=300` (đọc từ biến môi trường `CACHE_MAX_AGE`, mặc định `300` giây; đặt `0` nếu muốn tắt cache khi debug) trên phản hồi HTTP 200.
3. **Thứ tự middleware bắt buộc trong Starlette/FastAPI:** đăng ký `GZipMiddleware` **trước**, đăng ký `CORSMiddleware` **sau** (cơ chế LIFO khiến `CORSMiddleware` chạy ở lớp ngoài cùng, đảm bảo cả preflight `OPTIONS` lẫn phản hồi đã nén gzip đều giữ nguyên header CORS).

Việc triển khai mã nguồn và đo benchmark thực tế được thực hiện ở task **T028**.