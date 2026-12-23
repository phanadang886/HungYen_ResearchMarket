# T061 – Phiếu kiểm tra chéo dữ liệu lớp động của P2 (10 Công ty & 50 PoI ngẫu nhiên)

**Ngày kiểm tra:** 23/12/2026  
**Người kiểm tra:** P1 – Minh Tuấn (Data nền)  
**Đối tượng kiểm tra:** `data/processed/companies.geojson` (30 bản ghi) và `data/processed/pois.geojson` (3.345 bản ghi) do **P2 – Viết Cường** thực hiện trên nhánh `develop`.  
**Nguyên tắc:** Chỉ kiểm tra độc lập bằng phép chồng xếp không gian (`geopandas.sjoin`) với `province.geojson` & `wards.geojson` của P1 và ghi nhận góp ý gửi P2; **không sửa chéo file của P2** theo `CONTRIBUTING.md`.

---

## 1. Tổng hợp kết quả kiểm tra không gian toàn cục

| Hạng mục kiểm định | `companies.geojson` (30 điểm) | `pois.geojson` (3.345 điểm) | Đánh giá |
|---|---:|---:|---|
| Hợp lệ schema (`check_data.py`) | `0` lỗi | `0` lỗi | **Đạt** |
| Điểm nằm trong ranh giới `province.geojson` (Hưng Yên mới) | **30 / 30 (`100%`)** | **3.345 / 3.345 (`100%`)** | **Đạt tuyệt đối** (`0` điểm rơi ngoài tỉnh) |
| Điểm rơi bên trong đa giác `wards.geojson` (`within`) | **30 / 30 (`100%`)** | **3.337 / 3.345 (`99,76%`)** | Rất tốt (`8` điểm PoI nằm sát mép biên/sông) |
| Mã `ward_code` khớp đúng đa giác xã/phường chứa tọa độ | **30 / 30 (`100%`)** | *(PoI không yêu cầu `ward_code`)* | **Khớp 100%** với danh mục 104 xã/phường của P1 |

---

## 2. Kiểm tra chi tiết 10 doanh nghiệp ngẫu nhiên (`seed = 33`)

| STT | `company_id` | Tên doanh nghiệp | MST (`tax_code`) | `sector` hiện tại | `ward_code` P2 gán | Xã/Phường thực tế chứa tọa độ (P1 kiểm) | `geocode_status` | Kết luận & Ghi chú gửi P2 |
|:-:|:---:|---|:---:|---|:---:|---|:---:|---|
| 1 | `cty_001` | CÔNG TY TNHH NGUYỄN THÀNH HƯNG | `0900885651` | `Thương mại` | `12004` | Xã Như Quỳnh (`12004`) | `approximate` | **Đạt** (đúng xã, đủ MST & ngành) |
| 2 | `cty_005` | CÔNG TY TNHH TOÀN CẦU CHIẾN VIỆT | `0900879658` | `Thương mại` | `11953` | Phường Phố Hiến (`11953`) | `approximate` | **Đạt** (đúng đường Tô Hiệu, P. Phố Hiến) |
| 3 | `cty_006` | CÔNG TY TNHH DỊCH VỤ BẢO VỆ NHẤT LONG VIỆT NAM | `0900881992` | `Dịch vụ bảo vệ` | `12133` | Phường Đường Hào (`12133`) | `approximate` | **Đạt** (cân nhắc gom `sector` về nhóm chuẩn `Dịch vụ`/`Khác` cho biểu đồ gọn) |
| 4 | `cty_009` | CÔNG TY TNHH HOÀNG BÍCH HƯNG YÊN | `0900872589` | `Xây dựng` | `11953` | Phường Phố Hiến (`11953`) | `approximate` | **Đạt** (đúng P. Phố Hiến, đủ ngành) |
| 5 | `cty_016` | CÔNG TY TNHH ĐẦU TƯ VÀ TƯ VẤN ĐĂNG KHOA | `0901013540` | *(trống `""`)* | `12073` | Xã Yên Mỹ (`12073`) | `approximate` | Đúng xã Yên Mỹ; **thiếu `sector`** |
| 6 | `cty_017` | CÔNG TY TNHH KOKWANG INDUSTRY VIỆT NAM | `0901048529` | *(trống `""`)* | `12073` | Xã Yên Mỹ (`12073`) | `approximate` | Đúng KCN Yên Mỹ II; **thiếu `sector`** (gợi ý kiểm chứng: `Sản xuất`) |
| 7 | `cty_018` | CÔNG TY TNHH DỊCH VỤ CƯỜNG PHÁT | `0901131103` | *(trống `""`)* | `12025` | Xã Phụng Công (`12025`) | `approximate` | Dùng điểm đại diện xã Phụng Công (đã ghi rõ ở T017); **thiếu `sector`** |
| 8 | `cty_027` | CÔNG TY TNHH THƯƠNG MẠI HY TÍN NGHĨA | `0901013420` | *(trống `""`)* | `12091` | Xã Việt Yên (`12091`) | `approximate` | Đúng xã Việt Yên; **thiếu `sector`** |
| 9 | `cty_028` | CÔNG TY TNHH SẢN XUẤT VÀ XUẤT NHẬP KHẨU HẢI PHÚ LINH | `0901013413` | *(trống `""`)* | `11992` | Xã Lạc Đạo (`11992`) | `approximate` | Đúng xã Lạc Đạo; **thiếu `sector`** |
| 10 | `cty_030` | CÔNG TY TNHH ĐẦU TƯ SẢN XUẤT BÙI GIA | `0901013406` | `Sản xuất` | `11992` | Xã Lạc Đạo (`11992`) | `approximate` | **Đạt** (đúng xã Lạc Đạo, đủ ngành) |

---

## 3. Kiểm tra chi tiết 50 điểm PoI ngẫu nhiên (`seed = 33`)

| # | `osm_id` | `name` | `category` | `raw_type` | Xã/Phường thực tế (P1 kiểm) | Nhận xét |
|:-:|---|---|:---:|---|---|---|
| 1 | `node/12269209864` | Bến xe Hưng Yên | `transport` | `amenity=bus_station` | Phường Phố Hiến (`11953`) | Đúng vị trí & phân loại |
| 2 | `node/12814597011` | *(trống)* | `transport` | `amenity=parking` | Xã Nghĩa Trụ (`12031`) | Đúng phân loại (thiếu tên OSM) |
| 3 | `node/13031434811` | Bách hóa Chuột | `retail` | `shop=variety_store` | Xã Nghĩa Trụ (`12031`) | Đạt |
| 4 | `node/13138818403` | Đồ Đồng Mỹ Nghệ Dũng Thư | `retail` | `shop=wholesale` | Xã Đại Đồng (`11995`) | Đạt (đúng làng nghề Đại Đồng) |
| 5 | `node/13140611232` | Đường Đi Vào Chùa Nôm | `tourism` | `tourism=information` | Xã Đại Đồng (`11995`) | Đạt (đúng khu di tích Chùa Nôm) |
| 6 | `node/13207946076` | Quầy Thuốc Hoàng Linh | `health` | `amenity=pharmacy` | Xã Đại Đồng (`11995`) | Đạt |
| 7 | `node/13241156073` | Trịnh Thuyên Motor | `retail` | `shop=motorcycle_repair` | Xã Đại Đồng (`11995`) | Đạt |
| 8 | `node/13274203178` | Kính Mắt Vy | `retail` | `shop=optician` | Xã Lạc Đạo (`11992`) | Đạt |
| 9 | `node/13318767668` | Thành Đạt | `retail` | `shop=appliance` | Xã Nghĩa Trụ (`12031`) | Đạt |
| 10 | `node/13327589769` | *(trống)* | `transport` | `amenity=parking` | Xã Nghĩa Trụ (`12031`) | Đúng phân loại (thiếu tên OSM) |
| 11 | `node/13341991296` | MẾN THUẬT | `retail` | `shop=variety_store` | Xã Nghĩa Trụ (`12031`) | Đạt |
| 12 | `node/13455426990` | Công viên Ngọc Trai 1 | `other` | `leisure=park` | Xã Nghĩa Trụ (`12031`) | Đạt (KĐT Vinhomes Ocean Park 2) |
| 13 | `node/4937846646` | Đức Điển | `retail` | `shop=electronics` | Xã Quang Hưng (`12391`) | Đạt |
| 14 | `node/5497918628` | Năm Hệ | `food` | `amenity=bar` | Xã Tây Thái Ninh (`12919`) | Tag gốc OSM là `bar` (thực tế thường là quán nước/tạp hóa nông thôn) |
| 15 | `node/5498039422` | TH Hà Liên | `food` | `amenity=bar` | Xã Thái Ninh (`12922`) | Tên `"TH"` (Tạp hóa) nhưng OSM gắn nhầm `amenity=bar` |
| 16 | `node/5515698821` | CH Hường Chung | `food` | `amenity=bar` | Xã Hưng Hà (`12586`) | Tên `"CH"` (Cửa hàng) nhưng OSM gắn nhầm `amenity=bar` |
| 17 | `node/6358085359` | Sông Vân Petro | `transport` | `amenity=fuel` | Phường Trà Lý (`12817`) | Đạt |
| 18 | `node/9416913319` | Điểm BĐVHX Phú Cường | `government` | `amenity=post_office` | Phường Sơn Nam (`11983`) | Đạt |
| 19 | `way/1055902451` | Trường THPT Nguyễn Du | `education` | `amenity=school` | Xã Kiến Xương (`13075`) | Đạt |
| 20 | `way/1286518048` | Đền Kim Đằng | `other` | `amenity=place_of_worship` | Phường Sơn Nam (`11983`) | Đạt |
| 21 | `way/1296221871` | Trường Tiểu học TT Đông Hưng | `education` | `amenity=school` | Xã Đông Hưng (`12688`) | Đạt |
| 22 | `way/1418833806` | *(trống)* | `retail` | `shop=cosmetics` | Xã Nghĩa Trụ (`12031`) | Đúng phân loại (thiếu tên OSM) |
| 23 | `way/1425206373` | *(trống)* | `other` | `amenity=bench` | Xã Nghĩa Trụ (`12031`) | **Góp ý:** Ghế đá công viên (`bench`) không tên, cân nhắc lọc bỏ |
| 24 | `way/1430790217` | *(trống)* | `transport` | `amenity=parking` | Xã Như Quỳnh (`12004`) | Đúng phân loại |
| 25 | `way/1433517533` | *(trống)* | `other` | `amenity=place_of_worship` | Xã Nghĩa Trụ (`12031`) | Thiếu tên OSM |
| 26 | `way/1433521150` | *(trống)* | `other` | `amenity=place_of_worship` | Xã Nghĩa Trụ (`12031`) | Thiếu tên OSM |
| 27 | `way/1436850339` | *(trống)* | `other` | `amenity=place_of_worship` | Xã Nghĩa Trụ (`12031`) | Thiếu tên OSM |
| 28 | `way/1437064257` | *(trống)* | `education` | `amenity=university` | Xã Nghĩa Trụ (`12031`) | Thiếu tên OSM |
| 29 | `way/1447883204` | Agribank | `other` | `amenity=bank` | Xã Nghĩa Trụ (`12031`) | Đúng quy tắc schema hiện tại (`bank` -> `other`) |
| 30 | `way/1448583969` | *(trống)* | `other` | `leisure=garden` | Xã Nghĩa Trụ (`12031`) | Vườn hoa nội khu không tên |
| 31 | `way/1452766650` | *(trống)* | `retail` | `shop=appliance` | Xã Nghĩa Trụ (`12031`) | Thiếu tên OSM |
| 32 | `way/1452792232` | *(trống)* | `retail` | `shop=variety_store` | Xã Nghĩa Trụ (`12031`) | Thiếu tên OSM |
| 33 | `way/1460502840` | *(trống)* | `other` | `leisure=pitch` | Xã Nghĩa Trụ (`12031`) | Sân thể thao nội khu không tên |
| 34 | `way/1460664080` | *(trống)* | `other` | `leisure=outdoor_seating` | Xã Nghĩa Trụ (`12031`) | **Góp ý:** Chỗ ngồi ngoài trời không tên, cân nhắc lọc bỏ |
| 35 | `way/1461747598` | *(trống)* | `transport` | `amenity=parking_space` | Xã Nghĩa Trụ (`12031`) | **Góp ý:** Ô đỗ xe đơn lẻ (`parking_space`), nên giữ `parking` và bỏ `parking_space` |
| 36 | `way/1466965210` | *(trống)* | `other` | `leisure=playground` | Xã Nghĩa Trụ (`12031`) | Sân chơi nội khu không tên |
| 37 | `way/1494312819` | *(trống)* | `transport` | `amenity=parking_space` | Xã Nghĩa Trụ (`12031`) | **Góp ý:** Ô đỗ xe đơn lẻ (`parking_space`) không tên |
| 38 | `way/1504821226` | *(trống)* | `other` | `amenity=toilets` | Xã Nghĩa Trụ (`12031`) | **Góp ý:** Nhà vệ sinh công cộng không tên (`32` điểm), ít giá trị Market Research |
| 39 | `way/1582707640` | *(trống)* | `transport` | `amenity=parking` | Xã Nghĩa Dân (`12286`) | Đúng phân loại |
| 40 | `way/292140044` | Quảng trường Nguyễn Đức Cảnh | `other` | `leisure=park` | Phường Thái Bình (`13225`) | Đạt (đúng địa danh nổi tiếng tại P. Thái Bình) |
| 41 | `way/627949996` | PV Oil | `transport` | `amenity=fuel` | Xã Hoàn Long (`12070`) | Đạt |
| 42 | `way/770242607` | Công viên An Vũ | `other` | `leisure=park` | Phường Phố Hiến (`11953`) | Đạt |
| 43 | `way/974902943` | TT GDNN-GDTX TP Hưng Yên | `education` | `amenity=school` | Phường Phố Hiến (`11953`) | Đạt |
| 44 | `way/974940928` | *(trống)* | `other` | `leisure=pitch` | Phường Phố Hiến (`11953`) | Sân thể thao không tên |
| 45 | `way/975147016` | BV Bệnh Nhiệt đới tỉnh Hưng Yên | `health` | `amenity=hospital` | Phường Sơn Nam (`11983`) | Đạt |
| 46 | `way/975147062` | *(trống)* | `other` | `leisure=pitch` | Phường Phố Hiến (`11953`) | Sân thể thao không tên |
| 47 | `way/975207032` | Trường Tiểu học Hoàng Lê | `education` | `amenity=school` | Phường Phố Hiến (`11953`) | Đạt |
| 48 | `way/977788065` | *(trống)* | `other` | `leisure=pitch` | Phường Sơn Nam (`11983`) | Sân thể thao không tên |
| 49 | `way/978332476` | Trung tâm Y tế Kim Động | `health` | `amenity=hospital` | Xã Lương Bằng (`12280`) | Đạt |
| 50 | `way/985795884` | Trường THPT Đức Hợp | `education` | `amenity=school` | Xã Đức Hợp (`12313`) | Đạt |

---

## 4. Tóm tắt kiến nghị gửi P2 (Viết Cường) và P5 (Tuấn Anh)

1. **Điểm rất tốt của dữ liệu P2:**
   - Ranh giới cắt OSM và gán mã `ward_code` của P2 đồng bộ **100%** với bản đồ Hưng Yên sau sáp nhập của P1 (cả khu vực Hưng Yên cũ lẫn khu vực Thái Bình cũ như Phường Thái Bình, Trà Lý, Xã Kiến Xương, Đông Hưng, Hưng Hà đều hiển thị đầy đủ, chính xác).
2. **3 góp ý nhỏ để dữ liệu đẹp hơn ở Mốc M2/M3 (tuỳ chọn cho P2):**
   - **Bổ sung `sector` cho doanh nghiệp:** Hiện 15/30 công ty trong `companies.geojson` (5/10 điểm trong mẫu kiểm tra) có `sector = ""`. Khi mở rộng lên 100–300 công ty, P2 nên điền nhóm ngành chuẩn hóa (`Thương mại`, `Sản xuất`, `Xây dựng`, `Dịch vụ`, `Vận tải`, `CNTT`, `Khác`) để bộ lọc của P4 và biểu đồ tròn cơ cấu ngành của P5 không bị rơi nhiều vào nhóm trống.
   - **Lọc bớt vi tiện ích không tên trong `pois.geojson`:** Hiện có `1.481 / 3.345` PoI không có `name`, đặc biệt ở khu đô thị mới thuộc Xã Nghĩa Trụ có nhiều đối tượng vi mô như `amenity=bench` (`52` ghế đá), `amenity=toilets` (`32`), `leisure=outdoor_seating` (`25`) và `amenity=parking_space` (ô đỗ xe lẻ). Nếu lọc bỏ các tag vi mô không tên này trong `clean_roads_pois.py`, bản đồ PoI sẽ bớt nhiễu điểm dày đặc ở Nghĩa Trụ và giảm hàng nghìn cảnh báo `name rỗng`.
   - **Ghi chú vào Báo cáo (gửi P5):** Ghi nhận hiện tượng dữ liệu cộng đồng OSM ở khu vực nông thôn Thái Bình cũ có một số cửa hàng tạp hóa (`"TH ..."`, `"CH ..."`) bị người dùng OSM gắn nhầm tag `amenity=bar` nên tự động rơi vào nhóm `food` — đây là ví dụ thực tế rất hay về hạn chế chất lượng tag của dữ liệu crowdsourced OSM khi đưa vào mục **6. Hạn chế** của báo cáo cuối kỳ!
