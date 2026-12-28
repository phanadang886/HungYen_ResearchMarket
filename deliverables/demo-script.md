# Kịch bản demo 5–7 phút & Ngân hàng câu hỏi Q&A

**Thời lượng mục tiêu:** 6 phút 30 giây  
**Môi trường demo chính (P0):** Local (`http://127.0.0.1:8000` backend + `http://localhost:5173` frontend)  
**Phương án dự phòng:** Chuyển dropdown bản đồ nền sang **`Nền trơn`** (offline 100%) → hoặc mở video demo quay sẵn (`deliverables/demo-video.mp4`).

---

## 1. Kịch bản chi tiết theo mốc thời gian

| Thời gian | Người trình bày | Thao tác trên màn hình | Lời nói gợi ý |
|---|---|---|---|
| **0:00–0:35** | **P4 – Minh Quân** | Mở `http://localhost:5173`. Đợi **5/5 đang bật**, bản đồ tự `fitBounds` toàn tỉnh Hưng Yên (mã 33). | "Chào thầy/cô và các bạn. Đây là dashboard Market Research tỉnh Hưng Yên sau sáp nhập 2025, tích hợp 6 nhóm dữ liệu trên bản đồ WeMap GL JS thông qua backend FastAPI." |
| **0:35–1:35** | **P1 – Minh Tuấn** | Tắt `Đường`, `PoI`, `Doanh nghiệp`. Giữ `Ranh giới tỉnh` + `Xã/Phường`. Đổi `Mật độ dân số` ↔ `Dân số`. Rê chuột lên **Phường Trần Lãm** (`92.136` người) và **click** mở popup chi tiết. | "Địa bàn gồm **104 ĐVHC** (11 phường, 93 xã), diện tích **2.514,81 km²**, tổng dân số **3.567.943 người** năm 2025 theo NQ 1666/NQ-UBTVQH15 (không có xã thiếu số liệu). Màu đậm thể hiện mật độ cao, dẫn đầu là P. Trần Hưng Đạo (4.898,8 người/km²) và P. Trần Lãm đông dân nhất (92.136 người)." |
| **1:35–2:35** | **P2 – Viết Cường** | Bật `Đường phố, ngõ ngách`, phóng to vào **Phường Phố Hiến** để ngõ/ngách (`zoom >= 11.5`) hiện rõ. Click 1 đoạn đường. Bật `Điểm PoI`, lọc **Du lịch** hoặc **Y tế**, mở **Chú giải** chỉ 8 màu tiếng Việt. | "Lớp giao thông gồm **85.655 đoạn** từ OpenStreetMap (`91,7%` là ngõ/ngách, tự động ẩn ở zoom xa để tránh rối). Lớp PoI có **3.345 điểm** chia 8 nhóm tiếng Việt và có bộ lọc trực tiếp theo từng loại tiện ích." |
| **2:35–3:35** | **P2 – Viết Cường** | Bật `Doanh nghiệp` (**240** điểm). Lọc ngành **`Sản xuất`** (`136` DN). Click 1 doanh nghiệp xem MST, ngành, xã/phường, trạng thái geocode (`Gần đúng` / `Chỉnh tay`) và nguồn. | "Lớp doanh nghiệp chốt **240 doanh nghiệp** duy nhất (phủ 82/104 xã/phường, 100% nằm đúng đa giác xã/phường). Phân loại geocode gồm 236 `approximate`, 4 `manual`, 0 `failed`." |
| **3:35–4:35** | **P5 – Tuấn Anh** | Chuyển tab **Thống kê**, bấm nút **`⤢` Mở rộng bảng**. Cuộn lần lượt qua 3 biểu đồ ECharts (Top 10 dân số, Cơ cấu 240 doanh nghiệp theo ngành, 3.345 PoI theo nhóm). | "Tab Thống kê đọc trực tiếp dữ liệu thật từ GeoJSON: Top 10 xã/phường đông dân nhất, cơ cấu ngành với **Sản xuất chiếm 56,7% (136/240)**, Thương mại 16,3%, và bảng nguồn ghi rõ `ODbL 1.0`." |
| **4:35–5:35** | **P3 – Phan Anh** | Gõ **`Phố Hiến`** hoặc **`Trần Lãm`** vào ô tìm kiếm, chọn kết quả để bản đồ zoom tới. Bấm `⌖` về toàn tỉnh. Chuyển dropdown nền sang **`Nền trơn`** minh họa chạy offline. | "Về kiến trúc: dữ liệu GeoJSON tĩnh được phục vụ qua FastAPI có nén GZip (giảm 91% băng thông, riêng file đường từ 19,91 MiB xuống 1,81 MiB), có `Cache-Control`, CORS và kiểm tra bảo mật tự động. Khi mất mạng hoặc lỗi token WeMap, hệ thống chuyển sang **Nền trơn** vẫn demo đầy đủ 100% lớp dữ liệu." |
| **5:35–6:30** | **P5 – Tuấn Anh** | Mở tóm tắt hạn chế/bài học, gửi lời cảm ơn & mời thầy/cô đặt câu hỏi. | "Nhóm cũng ghi rõ các giới hạn: WeMap không cung cấp API tải GeoJSON/dân số/công ty, dữ liệu OSM còn nhiều đoạn đường chưa đặt tên, và tọa độ doanh nghiệp chủ yếu ở mức `approximate`. Em xin cảm ơn và sẵn sàng nhận câu hỏi ạ." |

---

## 2. Ngân hàng câu hỏi Q&A nhanh (theo `docs/07`)

| Câu hỏi | Người trả lời | Gợi ý trả lời ngắn |
|---|---|---|
| Vì sao chọn Hưng Yên? | P1 | Vị trí chiến lược kết nối Hà Nội – Hải Phòng, công nghiệp – đô thị phát triển; sau sáp nhập 2025 với Thái Bình có quy mô 104 xã/phường, 3.567.943 dân. |
| WeMap có sẵn dữ liệu không, sao không lấy luôn? | P3 | WeMap cung cấp bản đồ nền, SDK vẽ lớp (`wemap-gl-js`) và API Geocoder; không có API tải ranh giới GeoJSON, dân số hay danh sách doanh nghiệp nên nhóm tự thu thập và chuẩn hóa. |
| File đường gần 20 MB có bị lag không? | P3 / P4 | Đã xử lý 3 lớp: simplify hình học (giảm 39% vertices), backend nén GZip còn `1,81 MiB` (`-90,9%`) + `Cache-Control`, và frontend ẩn ngõ/ngách dưới zoom `11.5`. |
| Độ chính xác tọa độ 240 doanh nghiệp ra sao? | P2 | `240/240` khớp đa giác xã/phường, `0` lỗi `failed`, gồm `236 approximate` + `4 manual` phục vụ phân tích phân bố vùng (không dùng thay thế định vị giao hàng tận cổng). |
| Quản lý token/API key thế nào cho an toàn? | P3 | Dùng `.env` bị `.gitignore` chặn, `.env.example` để rỗng, có script `scripts/check_security.py` quét tự động trước khi merge/deploy (đã xử lý và cảnh báo thu hồi khóa cũ lỡ commit ở `0806eeb`). |
| Mở rộng sang tỉnh khác có khó không? | P3 | Kiến trúc tách dữ liệu: chỉ cần thay 5 file GeoJSON đúng schema trong `data/processed/` và chạy `python scripts/build_manifest.py` là toàn bộ web và biểu đồ tự cập nhật. |
