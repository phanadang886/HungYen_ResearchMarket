# 04. Phân công 5 người

Mỗi người có **1 vai trò chính**, **đầu ra rõ ràng** và **1 người dự phòng** để tránh nghẽn việc.

## 1. Bảng tổng quan

| Mã | Thành viên | Vai trò ngắn gọn | Chịu trách nhiệm chính | Đầu ra bàn giao | Người dự phòng |
|---|---|---|---|---|---|
| **P1** | **Minh Tuấn** | Data nền | Địa giới tỉnh Hưng Yên, xã/phường, dân số theo xã/phường | `province.geojson`, `wards.geojson`, `SOURCE.md` | P2 |
| **P2** | **Viết Cường** | Data lớp động | Đường phố, PoI, công ty + geocode tọa độ | `roads.geojson`, `pois.geojson`, `companies.geojson`, `SOURCE.md` | P1 |
| **P3** | **Phan Anh** | Backend + tích hợp + giữ token | Token WeMap, API, manifest, deploy, kiểm tra kỹ thuật | Backend chạy được, token, `layers.json`, hướng dẫn chạy | P4 (API), P1 (script đơn giản) |
| **P4** | **Minh Quân** | Design + FE bản đồ | Figma, giao diện, WeMap GL JS, layer/popup/filter | Web bản đồ chạy được, file Figma | P5 |
| **P5** | **Tuấn Anh** | FE dashboard + QA + slide/báo cáo/demo | Biểu đồ, panel, kiểm thử, slide, báo cáo, kịch bản demo | Dashboard hoàn chỉnh, checklist QA, slide, báo cáo, kịch bản demo | P4 (UI), cả nhóm (nội dung slide) |

> **Ai giữ access token? P3 – Phan Anh.** P3 xin token ngay Ngày 1, lưu trong `.env`, chia cho P4 – Minh Quân / P5 – Tuấn Anh khi cần, không đưa lên Git.

## 2. Hồ sơ từng người

### P1 – Minh Tuấn – Data nền (Địa giới + Dân số)

**Mục tiêu:** Có bản đồ hành chính tỉnh đúng, đẹp, kèm dân số từng xã/phường.

**Việc chính:**
- Chốt tỉnh Hưng Yên (Ngày 1) cùng cả nhóm; ghi vào `docs/01-de-bai-va-pham-vi.md` mục 3.
- Tìm và tải ranh giới tỉnh, ranh giới xã/phường Hưng Yên sau sáp nhập 2025 (gồm địa bàn Thái Bình cũ); không dùng ranh giới Hưng Yên cũ.
- Đối chiếu danh sách xã/phường với nguồn chính thức (số lượng, tên gọi; kiểm tra cả đợt chuyển xã thành phường năm 2026 nếu đã có hiệu lực).
- Đối chiếu tổng diện tích, tổng dân số Hưng Yên sau sáp nhập với nguồn chính thức trước khi chốt.
- Tìm bảng dân số theo xã/phường; ghi rõ nguồn, năm.
- Ghép dân số vào `wards.geojson` theo `ward_code`; tính `density = population / area_km2`.
- Làm sạch hình học: bỏ trùng, sửa lỗi, simplify nhẹ nếu file nặng; tính `area_km2`.
- Chạy `python scripts/check_data.py --partial` sau mỗi lần cập nhật; báo P3 – Phan Anh khi file sẵn sàng.
- Viết phần "Nguồn & phương pháp dữ liệu hành chính, dân số" cho báo cáo.

**Không làm:** không sửa `roads/pois/companies.geojson`; không tự đổi schema.

**Cần biết:** đọc hiểu GeoJSON; dùng QGIS cơ bản (mở file, xem bản đồ, lọc, xuất GeoJSON) hoặc Python `geopandas`; Excel/Google Sheets cho bảng dân số.

**Đầu ra kiểm tra được:**
- `python scripts/check_data.py --partial` báo 2 file `province.geojson`, `wards.geojson` OK.
- Bản đồ QA: mở thử bằng QGIS hoặc geojson.io thấy đúng tỉnh, đủ xã/phường.

### P2 – Viết Cường – Data lớp động (Đường + PoI + Công ty)

**Mục tiêu:** Có đủ đường phố/ngõ ngách, PoI và 100–300 công ty có tọa độ dùng được.

**Việc chính:**
- Tải đường và PoI từ OSM (Overpass API hoặc file Geofabrik) cắt theo ranh giới tỉnh Hưng Yên sau sáp nhập 2025.
- Làm sạch: bỏ trùng, gắn `osm_id`, chuẩn hóa `category` cho PoI, đánh dấu `is_alley` cho đường.
- Tìm danh sách doanh nghiệp công khai (Cổng đăng ký doanh nghiệp, Sở KH&ĐT, danh bạ...) tại Hưng Yên. Chọn mẫu 100–300 công ty đa ngành.
- Viết/ chạy script geocode dùng WeMap Geocoding API v2 (P3 – Phan Anh hỗ trợ kỹ thuật + key). Lưu cache để không gọi lặp lại.
- Kiểm tra thủ công 20–30 điểm công ty trên bản đồ; sửa tay điểm sai (`geocode_status = "manual"`).
- Chạy `python scripts/check_data.py --partial`; báo P3 – Phan Anh khi file sẵn sàng.
- Viết phần "Nguồn & phương pháp dữ liệu đường, PoI, công ty" cho báo cáo.

**Không làm:** không sửa `province/wards.geojson`; không đưa điểm `failed` vào `companies.geojson`.

**Cần biết:** gọi API bằng Python `requests` hoặc Postman; đọc JSON; dùng QGIS cơ bản để kiểm tra điểm.

**Đầu ra kiểm tra được:**
- `python scripts/check_data.py --partial` báo 3 file `roads`, `pois`, `companies` OK.
- Số lượng: ghi rõ tổng PoI, tổng đường, số công ty, tỷ lệ geocode thành công.

### P3 – Phan Anh – Backend + tích hợp + giữ token

**Mục tiêu:** Cả nhóm có token dùng được; dữ liệu luôn được phục vụ đúng cho frontend; sản phẩm chạy ổn định khi demo.

**Việc chính:**
- **Ngày 1:** tạo tài khoản/xin `accessToken` + API key WeMap; điền vào `frontend/.env` (đưa P4 – Minh Quân) và `backend/.env`; thông báo khi có token.
- Quản lý hạn mức, theo dõi key còn hoạt động; xin key dự phòng trước buổi demo.
- Duy trì backend FastAPI: `/api/health`, `/api/layers`, `/data/*`; hỗ trợ CORS.
- Hướng dẫn chạy `python scripts/build_manifest.py`; kiểm tra `layers.json` mỗi tuần.
- Hỗ trợ kỹ thuật cho P2 – Viết Cường khi gọi WeMap Geocoding API (cache, retry, giới hạn tốc độ).
- Kiểm tra bảo mật: không có token trong Git; `.env.example` đầy đủ.
- Deploy thử (nếu kịp) hoặc chuẩn bị phương án chạy local + video dự phòng.
- Viết README/hướng dẫn chạy; kiểm tra một người khác làm theo README từ repo sạch chạy được.
- Hỗ trợ P4 – Minh Quân / P5 – Tuấn Anh khi frontend không gọi được API (CORS, 404, dữ liệu nặng).

**Không làm:** không tự sửa dữ liệu của P1/P2; nhận file đúng schema rồi serve.

**Cần biết:** Python cơ bản, FastAPI, Git; đọc tài liệu WeMap (`https://docs.wemap.asia/`).

**Đầu ra kiểm tra được:**
- `GET http://localhost:8000/api/health` → `{"status":"ok"}`.
- `GET http://localhost:8000/api/layers` trả đúng manifest; tải được `/data/wards.geojson`.
- P4 – Minh Quân mở được bản đồ WeMap bằng token P3 – Phan Anh đưa.

### P4 – Minh Quân – Design + FE bản đồ (trưởng nhóm FE)

**Mục tiêu:** Giao diện đẹp, dễ dùng; bản đồ WeMap hiển thị đủ 6 nhóm dữ liệu với tương tác mượt.

**Việc chính:**
- Vẽ wireframe Figma/Canva: bố cục 2 cột (bản đồ lớn + panel bên cạnh), màu sắc, legend.
- Khởi tạo WeMap GL JS trong React (`MapView.jsx`), xử lý khi chưa có token.
- Tải manifest từ backend, tải GeoJSON bằng `fetch`, thêm Source + Layer cho từng lớp:
  - `province`: fill viền ranh giới.
  - `wards`: fill + tô màu theo `density` hoặc `population` (choropleth), legend.
  - `roads`: line, phân biệt đường chính/ngõ (`is_alley`).
  - `pois`: circle màu theo `category`, có legend.
  - `companies`: circle/icon riêng.
- Popup khi click đối tượng; bật/tắt từng lớp; nút "Về toàn tỉnh".
- Bộ lọc PoI theo `category`, công ty theo `sector` (phối hợp P5 – Tuấn Anh).
- Xử lý lỗi: dữ liệu chưa có, tải chậm, bản đồ lỗi; thêm `style.load` nếu đổi style.
- Tối ưu hiển thị: giới hạn bán kính/kích thước theo zoom; không lag.
- Ưu tiên P1 (nên có) nếu kịp: thêm `WeGeocoder` (tìm kiếm), `WeStyleSelector` (đổi bản đồ nền).
- Duy trì `npm run build` không lỗi.

**Không làm:** không sửa dữ liệu trong `data/processed/`; không sửa backend khi chưa báo P3 – Phan Anh.

**Cần biết:** React cơ bản (component, useState, useEffect, useRef), đọc tài liệu WeMap Web SDK; không cần biết WebGL.

**Đầu ra kiểm tra được:**
- Chạy `npm run dev` thấy bản đồ WeMap; bật/tắt 5 file dữ liệu; click có popup; đổi màu theo dữ liệu hoạt động.
- `npm run build` thành công.

### P5 – Tuấn Anh – FE dashboard + QA + slide/báo cáo/demo

**Mục tiêu:** Dashboard có biểu đồ/bộ lọc hữu ích; sản phẩm ít lỗi; bộ slide + báo cáo + demo thuyết phục.

**Việc chính (theo giai đoạn):**
- **Giai đoạn 1 (Tuần 1–2):**
  - Làm panel thống kê: biểu đồ dân số theo xã/phường (top 10), cơ cấu công ty theo ngành, số lượng PoI theo nhóm.
  - Làm bộ lọc/ danh sách đối tượng, hiển thị tổng số liệu; responsive.
  - Dùng dữ liệu mẫu trước, nối dữ liệu thật khi P3 – Phan Anh sẵn sàng.
  - Lập checklist QA; kiểm thử từng tuần; ghi lỗi kèm ảnh và bước tái hiện.
- **Giai đoạn 2 (Tuần 3–4):**
  - Dựng slide theo dàn ý `docs/07`; xin nội dung từ P1–P4 (Minh Tuấn, Viết Cường, Phan Anh, Minh Quân) nhưng tự biên tập.
  - Dựng báo cáo từ các phần P1–P4 viết; kiểm tra nguồn, số liệu, chính tả.
  - Viết kịch bản demo 5–7 phút; phân vai nói; bấm giờ khi diễn tập.
  - Kiểm tra danh sách nộp bài và bảng phân công cá nhân.

**Không làm:** không giữ vai trò "chỉ làm slide"; 50% thời gian đầu làm dashboard/QA.

**Cần biết:** React cơ bản; ECharts hoặc biểu đồ CSS; Google Slides/Canva; trình bày.

**Đầu ra kiểm tra được:**
- Dashboard có ít nhất 2 biểu đồ dùng dữ liệu thật + bộ lọc hoạt động.
- Checklist QA có trạng thái từng mục; không còn lỗi P0.
- Slide, báo cáo, kịch bản demo sẵn sàng trước Ngày 18.

## 3. Bảng trách nhiệm theo sản phẩm

Ký hiệu: **C** = chính (làm), **H** = hỗ trợ, **K** = kiểm tra/duyệt.

| Sản phẩm | P1 – Minh Tuấn | P2 – Viết Cường | P3 – Phan Anh | P4 – Minh Quân | P5 – Tuấn Anh |
|---|---|---|---|---|---|
| Token WeMap | | | **C** | H | H |
| `province.geojson`, `wards.geojson` | **C** | K | K | K | |
| `roads.geojson`, `pois.geojson` | K | **C** | K | K | |
| `companies.geojson` | | **C** | H | K | |
| `layers.json`, backend | H | H | **C** | K | |
| Bản đồ WeMap + layer + popup | | | H | **C** | H |
| Biểu đồ + bộ lọc + responsive | | | | H | **C** |
| Deploy / hướng dẫn chạy | | | **C** | H | H |
| Checklist QA | | | | H | **C** |
| Slide + báo cáo | H | H | H | H | **C** |
| Demo + thuyết trình | H | H | H | H | **C** |

## 4. Quy tắc phối hợp để ít phụ thuộc

1. **Hợp đồng dữ liệu chốt Ngày 1.** Tên file, tên trường, cách tính trong `docs/03` và `scripts/schema.py` không đổi tùy ý. Muốn đổi phải báo cả nhóm.
2. **Làm song song bằng dữ liệu mẫu.** P4 (Minh Quân) và P5 (Tuấn Anh) dùng `data/samples/` hoặc dữ liệu giả để code ngay, không chờ P1/P2 (Minh Tuấn, Viết Cường). Khi dữ liệu thật có, chỉ cần trỏ sang.
3. **Không ai sửa file của người khác.** Mỗi người sở hữu thư mục như bảng trong `CONTRIBUTING.md`.
4. **Giao hàng thành từng phần nhỏ.** P1 (Minh Tuấn) xong `province.geojson` trước, `wards.geojson` sau; P2 (Viết Cường) xong lớp nào báo P3/P4 (Phan Anh, Minh Quân) lớp đó. Không đợi làm xong hết mới báo.
5. **P3 – Phan Anh cấp token ngay Ngày 1.** Nếu quá 3 ngày chưa có, P3 báo cả nhóm để tìm cách khác (nhờ giảng viên, dùng tài khoản khác).
6. **Họp nhanh mỗi tuần 30 phút** (cuối Ngày 5, 10, 15, 18): mỗi người trả lời 3 câu:
   - Tuần này tôi xong gì?
   - Tuần sau tôi làm gì?
   - Tôi đang bị chặn bởi ai/việc gì?
7. **Báo cáo hằng ngày trên nhóm chat** (2–3 dòng): xong gì – làm gì tiếp – có vướng gì.
8. **Một việc chỉ có một người chịu trách nhiệm chính.** Người khác chỉ hỗ trợ/kiểm tra.