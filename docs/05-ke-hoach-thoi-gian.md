# 05. Kế hoạch thời gian chi tiết (4 tuần – 20 ngày làm việc)

## 1. Cách đọc kế hoạch

- Kế hoạch chuẩn: **4 tuần = 20 ngày làm việc**. Mỗi ngày mỗi người làm 1–2 việc nhỏ.
- Cột **P1–P5** tương ứng vai trò trong `docs/04-phan-cong-5-nguoi.md`.
- Mỗi ngày, mỗi người **tự làm theo cột của mình**; cuối ngày báo 2–3 dòng vào nhóm chat.
- Cuối mỗi tuần (Ngày 5, 10, 15) có **checkpoint** 30 phút: ghép code, chạy kiểm tra, demo nhanh, chốt việc tuần sau.
- Việc ghi **P1** trong ngoặc ở người khác nghĩa là tuỳ chọn, chỉ làm nếu xong việc chính.
- Ký hiệu ưu tiên: **P0** bắt buộc, **P1** nên có, **P2** mở rộng.

### Nguyên tắc giảm phụ thuộc

| Nguyên tắc | Cách làm |
|---|---|
| Không chờ token mới code | P3 xin token Ngày 1; P4/P5 vẫn dựng giao diện bằng dữ liệu mẫu |
| Không chờ dữ liệu thật mới code UI | Dùng `data/samples/`; khi có dữ liệu thật chỉ đổi đường dẫn |
| Không chờ frontend mới làm backend | P3 serve `data/samples/` ngay từ Ngày 2 |
| P1 và P2 không chờ nhau | Hai người làm 2 nhóm file riêng; ai xong lớp nào báo lớp đó |
| Không chờ nhau mới làm slide | P5 dựng khung slide + nội dung dữ liệu từ Ngày 1; điền kết quả sau |
| Không sửa chéo file | Mỗi người sở hữu thư mục riêng (xem `CONTRIBUTING.md`) |
| Chốt sớm để không phải sửa | "Hợp đồng dữ liệu" trong `docs/03` và `scripts/schema.py` chốt Ngày 1, hạn chế đổi |

### Mốc lớn

| Mốc | Khi nào | Kết quả phải có |
|---|---|---|
| **M0 – Khởi động** | Hết Ngày 1 | Có tỉnh đã chọn, token WeMap, repo chạy được, khung slide |
| **M1 – Nền dữ liệu** | Hết Ngày 5 | Bản đồ có tỉnh + xã/phường + dân số; đường/PoI nháp |
| **M2 – Đủ lớp (MVP)** | Hết Ngày 10 | Đủ 6 nhóm dữ liệu, bật/tắt, popup, lọc, biểu đồ, chạy theo README |
| **M3 – Hoàn thiện** | Hết Ngày 15 | Sửa lỗi P0, dry run lần 1, slide + báo cáo gần xong |
| **M4 – Nộp** | Hết Ngày 19–20 | Nộp đủ repo, slide, báo cáo, video demo, bảng phân công |

---

## 2. Tuần 1 – Nền móng: có dữ liệu nền, có bản đồ, có khung slide

| Ngày | P1 – Data nền | P2 – Data động | P3 – Backend + token | P4 – Design + FE bản đồ | P5 – Dashboard + QA + slide |
|---|---|---|---|---|---|
| **1** | Chốt tỉnh với nhóm; ghi vào `docs/01`. Tìm nguồn ranh giới tỉnh + danh sách xã/phường. | Tìm nguồn OSM (Overpass) + danh bạ doanh nghiệp. Thử tải đường/PoI của 1 phường. Lấy thử 10 công ty. | **Xin access token + API key WeMap.** Tạo `frontend/.env`, `backend/.env`, gửi token cho P4. Kiểm tra `/api/health`. | Chạy thử `npm install` + `npm run dev` với token. Vẽ wireframe Figma: bố cục 2 cột, màu, legend. | Dựng khung slide theo `docs/07` + khung báo cáo. Tạo checklist QA v0. Làm panel biểu đồ với dữ liệu mẫu. |
| **2** | Tạo `province.geojson`, `wards.geojson` bản nháp (chưa dân số). Chạy `check_data.py --partial`. | Viết/chạy script Overpass tải đường + PoI cắt theo tỉnh, lưu `data/raw/`. Xuất nháp `roads.geojson`, `pois.geojson`. Check partial. | Chạy backend với `DATA_DIR=data/samples`; chạy `build_manifest.py --data-dir data/samples`; đảm bảo frontend gọi được `/api/layers` + `/data`. | Dựng `MapView` + layout sidebar/bản đồ theo Figma. Hiển thị danh sách lớp từ `/api/layers` (dùng samples). | Dựng panel thống kê với samples (biểu đồ cột + thẻ số liệu). Hoàn thiện khung slide (tiêu đề, mục lục). |
| **3** | Tìm bảng dân số theo phường/xã; ghi nguồn + năm vào `data/raw/population/SOURCE.md`; đối chiếu tổng dân số với nguồn tỉnh. | Làm sạch roads (bỏ trùng, gắn `osm_id`, `is_alley`) và PoI (chuẩn hóa `category`). Xuất `data/processed/`, check partial. | Hỗ trợ kỹ thuật P1/P2 (QGIS/Python). Kiểm tra CORS frontend gọi backend. Bổ sung README nếu thiếu lệnh. | Vẽ lớp `province` + `wards` lên bản đồ từ API/samples; zoom về tỉnh; popup tên xã. | QA giao diện bản đồ + panel; ghi bug kèm ảnh. Bổ sung checklist QA. |
| **4** | Join dân số vào `wards.geojson` (`population`, `population_year`, `density`, `source_population`). Xử lý xã thiếu số liệu (để `null` + ghi chú). Check partial. | Viết/chạy geocode 30–50 công ty đầu tiên bằng WeMap Geocoder (P3 hỗ trợ key). Lưu cache; gắn `geocode_status`. | Hỗ trợ script geocode: retry, cache, giới hạn tốc độ. Kiểm tra quota key. Nhắc nhóm không commit `.env`. | Tô màu `wards` theo `density`/`population` (choropleth) + legend; popup dân số; nút bật/tắt lớp. | Viết bản nháp mục dữ liệu cho báo cáo/slide (dựa trên `docs/03`). Tiếp tục QA. |
| **5** | Chốt 2 file nền; báo cáo số xã/phường, nguồn dân số, số xã thiếu số liệu. | Chốt `roads.geojson` + `pois.geojson`; danh sách công ty sẵn sàng để geocode tiếp. | Chạy `check_data.py`, `build_manifest.py`; chốt manifest; xác nhận token + quota còn tốt. | Demo bản đồ với tỉnh/xã/phường/đường/PoI (nếu có). Ghi lỗi cần sửa. | Chụp màn hình đưa vào slide. Tổng hợp trạng thái tuần; cập nhật checklist. |

**Checkpoint cuối Ngày 5 – M1 (30 phút, cả nhóm):**
- [ ] Có tỉnh đã chọn, ghi rõ trong `docs/01`.
- [ ] Bản đồ WeMap chạy được bằng token; P4 chỉ đúng cách chạy cho cả nhóm.
- [ ] `province.geojson`, `wards.geojson` có dân số; `python scripts/check_data.py --partial` không lỗi ở 2 file này.
- [ ] `roads.geojson`, `pois.geojson` bản nháp tồn tại; `companies.geojson` có ít nhất 30 điểm hoặc đang geocode.
- [ ] Slide có khung + 1–2 ảnh chụp; checklist QA v1 đã có.
- [ ] Ghi lại 3 việc chậm nhất để ưu tiên tuần 2.

---

## 3. Tuần 2 – Đủ 6 nhóm dữ liệu & tính năng chính (MVP)

| Ngày | P1 – Data nền | P2 – Data động | P3 – Backend + token | P4 – Design + FE bản đồ | P5 – Dashboard + QA + slide |
|---|---|---|---|---|---|
| **6** | Sửa lỗi hình học (tự cắt, trùng nét), simplify nhẹ, tính `area_km2`, đảm bảo `ward_code` duy nhất. | Tối ưu `roads.geojson`: simplify, lọc bớt đường quá nhỏ nếu file >20 MB; giữ đúng trường schema. Check. | Đo kích thước file + thời gian tải; bật gzip/cache nếu cần; ghi chú giới hạn kỹ thuật. | Thêm lớp `roads` (line, khác màu/độ đậm cho `is_alley`) và `pois` (màu theo `category`); popup; legend. | Nối biểu đồ dân số thật từ `wards.geojson`; bảng top 10 xã/phường theo dân số/mật độ; responsive bước 1. |
| **7** | Rà soát cuối `province.geojson`, `wards.geojson`; viết `SOURCE.md` đầy đủ; chạy `check_data.py --partial` xanh. | Geocode tiếp công ty tới 100+; rà các điểm `failed`; đánh dấu `approximate`/`manual` đúng. | Kiểm tra `/api/layers` + CORS từ FE; thử deploy (hoặc chốt phương án chạy local); cập nhật README. | Thêm lớp `companies` + popup; bộ lọc PoI theo `category`; bộ lọc công ty theo `sector` (phối hợp P5). | Bảng thống kê công ty theo ngành; QA bộ lọc + popup; ghi bug ưu tiên. |
| **8** | Đối chiếu 5 xã ngẫu nhiên với nguồn; kiểm tra tổng dân số các xã so với tổng tỉnh (ghi sai số nếu có); sửa. | Chốt `pois.geojson`; hoàn thiện `roads.geojson` cuối; đủ 100–300 công ty; ghi số lượng + hạn chế độ phủ. | Tối ưu nếu file >30 MB; kiểm tra bảo mật (không có token trong Git); hoàn thiện README. | Nút "Về toàn tỉnh"; popup chi tiết từng lớp; định dạng số; ghi nguồn dữ liệu trên UI; tối ưu theo zoom. | Hoàn thiện dashboard responsive (1366×768 + điện thoại); QA; ghi bug. |
| **9** | Sửa lỗi dữ liệu nền từ QA; viết mô tả nguồn + phương pháp dân số cho báo cáo. | Kiểm tra thủ công 30 điểm công ty trên bản đồ; sửa tay điểm sai; loại điểm `failed` khỏi file processed. | Kiểm tra repo sạch: clone mới, làm theo README chạy được; dọn file rác; kiểm tra backup dữ liệu. | Thêm `WeGeocoder` tìm kiếm địa điểm (**P1** nếu kịp) hoặc `WeStyleSelector`; nếu chưa xong ghi rõ để tuần 3. | Cập nhật slide với ảnh màn hình mới; viết kịch bản demo bước 1; QA. |
| **10** | Rà soát cuối dữ liệu nền; chuẩn bị nội dung báo cáo mục dữ liệu nền. | Rà soát cuối dữ liệu động; chuẩn bị nội dung báo cáo mục dữ liệu động. | Chạy `check_data.py` (đủ 5 file) + `build_manifest.py`; xác nhận bản demo chạy từ repo sạch. | Sửa lỗi P0 về bản đồ; chuẩn bị demo MVP. | Chụp màn hình, cập nhật slide + báo cáo; tổng hợp danh sách lỗi ưu tiên tuần 3. |

**Checkpoint cuối Ngày 10 – M2 (45 phút, cả nhóm):**
- [ ] `python scripts/check_data.py` báo **0 lỗi** cho đủ 5 file.
- [ ] Bản đồ hiển thị đủ **6 nhóm dữ liệu** (tỉnh, xã/phường, dân số, đường, PoI, công ty).
- [ ] Bật/tắt được từng lớp; click có popup; tô màu dân số + legend; bộ lọc hoạt động.
- [ ] Có ít nhất 2 biểu đồ dùng dữ liệu thật.
- [ ] `npm run build` thành công; làm theo README từ repo sạch chạy được.
- [ ] Danh sách lỗi P0/P1 được ghi rõ ai sửa, hạn khi nào.
- [ ] Slide có ảnh sản phẩm; báo cáo đã có phần dữ liệu.

---

## 4. Tuần 3 – Hoàn thiện, kiểm thử chéo, viết báo cáo & slide

| Ngày | P1 – Data nền | P2 – Data động | P3 – Backend + token | P4 – Design + FE bản đồ | P5 – Dashboard + QA + slide |
|---|---|---|---|---|---|
| **11** | Rà soát cuối dữ liệu nền; viết xong mục nguồn & phương pháp dân số (3–5 đoạn). | Rà soát cuối dữ liệu động; viết xong mục nguồn & phương pháp geocode công ty. | Kiểm tra toàn bộ app từ repo sạch; sửa README chỗ thiếu; kiểm tra `layers.json` mới nhất. | Hoàn thiện giao diện theo Figma: màu, chữ, khoảng cách, trạng thái loading/trống/lỗi. | Kiểm thử chức năng theo checklist; ghi bug có ảnh + bước tái hiện. |
| **12** | Hỗ trợ sửa lỗi dữ liệu nền; xuất bảng thống kê số xã/phường, diện tích, dân số cho báo cáo. | Hỗ trợ sửa điểm công ty sai; bổ sung dữ liệu còn thiếu nếu có. | Deploy thử (FE + BE) hoặc chuẩn bị script deploy; test link công khai từ điện thoại. | Sửa bug P0 bản đồ (layer chồng nhau, popup, zoom, màu). | Sửa bug P0 giao diện; hoàn thiện slide phần giới thiệu + kiến trúc + dữ liệu. |
| **13** | Kiểm tra chéo dữ liệu của P2: 10 công ty + 50 PoI ngẫu nhiên; ghi nhận điểm sai. | Kiểm tra chéo dữ liệu của P1: ranh giới, tên xã/phường, dân số, mã xã. | Tối ưu tốc độ tải; xử lý lỗi CORS/deploy; xác nhận `/api/health` + `/api/layers`. | Hoàn thiện tìm kiếm/chỉ đường nếu làm (**P1**); nếu chưa xong thì ẩn nút chưa hoàn chỉnh. | Viết kịch bản demo 5–7 phút; phân vai nói; hoàn thiện slide. |
| **14** | Hoàn thiện mục dữ liệu nền trong báo cáo; chuẩn bị ảnh minh chứng. | Hoàn thiện mục dữ liệu động trong báo cáo; chuẩn bị số liệu tỷ lệ geocode. | Viết hướng dẫn deploy + phương án dự phòng khi demo lỗi mạng (chạy local/video). | Rà soát UI/UX trên 2 kích thước màn hình; sửa lỗi nhỏ. | Rà soát slide + báo cáo tổng thể; kiểm tra chính tả, số liệu, nguồn. |
| **15** | Sửa dữ liệu nếu dry run phát hiện sai sót; chốt dữ liệu nền. | Sửa dữ liệu nếu dry run phát hiện sai sót; chốt dữ liệu động. | Hỗ trợ demo; chuẩn bị video dự phòng bản nháp. | Sửa lỗi bản đồ nếu dry run phát hiện. | Điều phối dry run lần 1; ghi lỗi; chốt danh sách sửa tuần 4. |

**Checkpoint cuối Ngày 15 – M3 (45 phút, cả nhóm):**
- [ ] **Dry run lần 1** chạy hết kịch bản trong 5–7 phút; ghi mọi lỗi (kỹ thuật, lời nói, thời gian).
- [ ] Không còn lỗi P0 chưa có người sửa.
- [ ] Slide + báo cáo đã đủ mục, chỉ còn cập nhật ảnh/sửa câu chữ.
- [ ] **Đóng băng tính năng:** từ Ngày 16 không thêm tính năng mới, chỉ sửa lỗi.
- [ ] Có video demo dự phòng bản nháp.

---

## 5. Tuần 4 – Đóng băng, diễn tập, nộp bài

| Ngày | Cả nhóm / phân công cụ thể |
|---|---|
| **16** | Sửa lỗi P0/P1 từ dry run theo phân công (P5 theo dõi danh sách). P3 + P4 quay video demo dự phòng bản 1. |
| **17** | P1/P2 kiểm tra lại dữ liệu sau sửa, chốt bảng nguồn + hạn chế. P3 kiểm tra token/quota cho buổi demo, xin key dự phòng nếu cần, kiểm tra quyền repo. P4 sửa lỗi giao diện cuối, kiểm tra console không lỗi đỏ. P5 đóng gói slide (PDF + bản online) và báo cáo (PDF), cập nhật ảnh mới. |
| **18** | **Dry run lần 2** trước nhóm, bấm giờ 5–7 phút, chốt người nói. P3 quay video demo dự phòng bản cuối. P4 xuất ảnh chụp chất lượng cao. P1/P2 chuẩn bị trả lời câu hỏi (xem `docs/07`). |
| **19** | Hoàn thiện nộp bài. P5 kiểm tra danh sách nộp: link repo, slide, báo cáo, video, bảng phân công từng người. P3 kiểm tra repo: đúng quyền truy cập, **không có token**, có `.env.example`. P4/P5 kiểm tra link hoạt động. |
| **20** | Đệm (buffer) + nộp sớm. Nếu còn thời gian: diễn tập thêm, ôn câu hỏi, kiểm tra máy chiếu/âm thanh. |

**Checkpoint cuối Ngày 19 – M4:**
- [ ] Đủ sản phẩm: repo, web demo (hoặc video), slide, báo cáo, bảng phân công.
- [ ] Không có token/API key trong repo; repo chạy được theo README.
- [ ] Slide + báo cáo ghi đúng nguồn dữ liệu, năm số liệu, hạn chế.
- [ ] Video demo dự phòng sẵn sàng trên máy + link dự phòng.
- [ ] Mỗi người biết mình nói phần nào, trong bao lâu.

---

## 6. Thứ tự ưu tiên khi bị trễ

Nếu không kịp, cắt theo đúng thứ tự sau (giữ phần trên, bỏ phần dưới):

1. **P0:** Bản đồ WeMap + đủ 6 nhóm dữ liệu + bật/tắt + popup + tô màu dân số + 1 biểu đồ + chạy được theo README.
2. **Nộp bài:** slide tối giản + báo cáo + demo 5 phút (có video dự phòng).
3. **P1:** tìm kiếm, chỉ đường, đổi style, deploy công khai.
4. **P2:** phân tích nâng cao, so sánh tỉnh, báo cáo PDF đẹp.

## 7. Nếu thời gian khác 4 tuần

**Còn 2 tuần (10 ngày):**
- Ngày 1–2: chốt tỉnh, token, khung repo, dữ liệu mẫu; P1/P2 lấy dữ liệu nền + đường/PoI; P3 backend; P4 map khung; P5 dashboard mẫu + khung slide.
- Ngày 3–5: P1 xong wards + dân số; P2 xong roads/pois + geocode 100 công ty; P4 vẽ đủ lớp + choropleth + popup; P5 biểu đồ thật + bộ lọc.
- Ngày 6–7: ghép, sửa lỗi, P1/P2 viết mục dữ liệu, P5 làm slide/báo cáo; bỏ hết P1/P2 tính năng.
- Ngày 8–9: dry run + sửa lỗi + đóng gói.
- Ngày 10: nộp.

**Chỉ còn 1 tuần (5 ngày):**
- Ngày 1: chốt tỉnh + token + dữ liệu mẫu; P1 lấy ranh giới tỉnh + xã/phường; P2 lấy đường/PoI + 50 công ty; P3 backend chạy samples; P4 map khung; P5 khung slide + dashboard mẫu.
- Ngày 2: P1 join dân số (ưu tiên đúng số lượng xã/phường, chấp nhận một số xã `null`); P2 chốt 3 file; P4 vẽ đủ lớp cơ bản; P5 nối biểu đồ.
- Ngày 3: sửa lỗi + choropleth + popup + bộ lọc; P5 làm slide + báo cáo từ nội dung cả nhóm gửi.
- Ngày 4: ghép, `check_data.py`, `npm run build`, dry run, quay video dự phòng.
- Ngày 5: nộp. **Bỏ toàn bộ P1/P2; chỉ giữ P0.**