# T057 – Nhật ký thay thế 7 hồ sơ doanh nghiệp chưa geocode

**Người phụ trách:** P2 – Viết Cường  
**Ngày cập nhật:** 25/12/2026  
**Trạng thái:** Bản cập nhật đề xuất; cần P5 rà soát/đồng ý trước khi nhập vào nhánh chính.

## 1. Lý do cập nhật

Bảy hồ sơ cũ không có feature được chấp nhận trong `companies.geojson`. Log T017 cho thấy WeMap trả HTTP 200 nhưng các biến thể truy vấn không có kết quả hoặc trả kết quả bị bộ lọc loại vì không khớp địa danh/xã. Không tự gán tọa độ giả.

Để giữ quy mô danh sách 120 dòng, bảy hồ sơ đã được thay bằng các doanh nghiệp/chi nhánh/cơ sở sản xuất khác có địa điểm công khai tại Hưng Yên. Bảy dòng cũ được lưu nguyên trạng trong `data/raw/companies/companies_removed_T057.csv`. `company_id` được giữ lại theo vị trí dòng để không làm thay đổi thứ tự CSV và quy trình script; vì vậy đây là thay đổi nội dung bản ghi cần P5 duyệt trước khi chốt.

## 2. Bảng đối chiếu

| ID | Hồ sơ cũ | Hồ sơ thay thế | Địa chỉ hiện hành | Xã/phường |
|---|---|---|---|---|
| cty_153 | Công ty Cổ phần Chế tạo phụ tùng ô tô xe máy Armstrong Việt Nam | CÔNG TY TNHH TOTO VIỆT NAM - CHI NHÁNH HƯNG YÊN | Lô M7, M8, N3 và RE8, Khu công nghiệp Thăng Long II, Phường Đường Hào, Tỉnh Hưng Yên, Việt Nam | Phường Đường Hào (12133) |
| cty_154 | Công ty TNHH Daido DMS Việt Nam | CÔNG TY TNHH REGINA MIRACLE INTERNATIONAL HƯNG YÊN | Lô đất số L6, Khu công nghiệp Dệt may Phố Nối B, Phường Đường Hào, Tỉnh Hưng Yên, Việt Nam | Phường Đường Hào (12133) |
| cty_155 | Công ty TNHH Công nghiệp ViNa Pioneer | CÔNG TY TNHH THIẾT BỊ CÔNG NGHIỆP TOYOTA VIỆT NAM | Lô đất số A-1 và A-2, Khu công nghiệp Thăng Long II, Xã Nguyễn Văn Linh, Tỉnh Hưng Yên, Việt Nam | Xã Nguyễn Văn Linh (12064) |
| cty_161 | Công ty TNHH ARAI PARTS Việt Nam | CÔNG TY TNHH DENYO VIỆT NAM | Lô đất số A-3, Khu công nghiệp Thăng Long II, Xã Nguyễn Văn Linh, Tỉnh Hưng Yên, Việt Nam | Xã Nguyễn Văn Linh (12064) |
| cty_162 | Công ty TNHH Khoa học và Công nghệ TAILG (Việt Nam) | CÔNG TY TNHH SUPERLON VIỆT NAM - CHI NHÁNH HƯNG YÊN | Nhà xưởng của Công ty Cổ phần Thương mại và Sản xuất 3A, Lô số CN2-6, Khu công nghiệp Minh Quang, Phường Thượng Hồng, Tỉnh Hưng Yên, Việt Nam | Phường Thượng Hồng (12127) |
| cty_165 | Công ty TNHH Bao bì JHT Việt Nam | CÔNG TY TNHH TAEYANG VIỆT NAM | Đường 206, Khu công nghiệp Phố Nối A, Xã Như Quỳnh, Tỉnh Hưng Yên, Việt Nam | Xã Như Quỳnh (12004) |
| cty_166 | Công ty TNHH Công nghệ in ấn Tân Giang (Việt Nam) | CÔNG TY TNHH YURA CORPORATION VINA | Thôn Mộc Ty, Xã Như Quỳnh, Tỉnh Hưng Yên, Việt Nam | Xã Như Quỳnh (12004) |

## 3. Nguồn xác minh theo hồ sơ

### cty_153 – CÔNG TY TNHH TOTO VIỆT NAM - CHI NHÁNH HƯNG YÊN
- Mã số thuế: `0101225306-002`.
- Nguồn địa điểm: https://masothue.com/0101225306-002-cong-ty-tnhh-toto-viet-nam-chi-nhanh-hung-yen
- Nguồn đăng ký/tình trạng đối chiếu: https://masothue.com/0101225306-002-cong-ty-tnhh-toto-viet-nam-chi-nhanh-hung-yen
- Nguồn ngành nghề: https://masothue.com/0101225306-002-cong-ty-tnhh-toto-viet-nam-chi-nhanh-hung-yen
- Ghi chú: Chi nhánh Hưng Yên của Công ty TNHH TOTO Việt Nam; mã số thuế chi nhánh 0101225306-002. Nguồn tra cứu công khai ghi trạng thái đang hoạt động và địa chỉ lô M7, M8, N3, RE8 tại KCN Thăng Long II. Đây là địa điểm chi nhánh/nhà máy, không phải trụ sở công ty mẹ. Địa chỉ hành chính hiện hành chuẩn hóa theo phường Đường Hào.

### cty_154 – CÔNG TY TNHH REGINA MIRACLE INTERNATIONAL HƯNG YÊN
- Mã số thuế: `0901038658`.
- Nguồn địa điểm: https://thamvan.mae.gov.vn/XemChiTiet/XemChiTietDuAn?id=3187
- Nguồn đăng ký/tình trạng đối chiếu: https://masothue.com/0901038658-cong-ty-tnhh-regina-miracle-international-hung-yen
- Ghi chú: Doanh nghiệp có mã số thuế 0901038658 và dự án/nhà máy Regina Miracle International Hưng Yên tại lô L6, KCN Dệt may Phố Nối B. Hồ sơ môi trường công khai ghi địa chỉ hành chính cũ phường Dị Sử; dữ liệu đăng ký thuế cập nhật địa chỉ sang phường Đường Hào. Ghi nhận đây là địa điểm nhà máy/dự án; tọa độ cần được geocode/kiểm tra riêng.

### cty_155 – CÔNG TY TNHH THIẾT BỊ CÔNG NGHIỆP TOYOTA VIỆT NAM
- Mã số thuế: `0900678743`.
- Nguồn địa điểm: https://sonnmt.hungyen.gov.vn/ckfinder/userfiles/files/vanban/BC%20TOYOTA.pdf#page=10
- Nguồn đăng ký/tình trạng đối chiếu: https://sonnmt.hungyen.gov.vn/ckfinder/userfiles/files/vanban/BC%20TOYOTA.pdf#page=117
- Ghi chú: Hồ sơ Nhà máy Thiết bị công nghiệp Toyota Việt Nam ghi tên chủ cơ sở, mã số doanh nghiệp 0900678743 và địa điểm lô A-1, A-2, KCN Thăng Long II, xã Nguyễn Văn Linh. Báo cáo kèm thông tin GCNĐKDN thay đổi ngày 07/01/2026. Địa chỉ đã ở đơn vị hành chính hiện hành; đây là địa điểm nhà máy.

### cty_161 – CÔNG TY TNHH DENYO VIỆT NAM
- Mã số thuế: `0900576678`.
- Nguồn địa điểm: https://socongthuong.hungyen.gov.vn/uploads/files/vanban/2026/12/GPNK_Nh%C3%B3m_1_-_Cong_ty_DENYO_%28H31.16-261215-0200008%29_20261222023718_7af023.pdf#page=2
- Nguồn đăng ký/tình trạng đối chiếu: https://sonnmt.hungyen.gov.vn/uploads/files/2026/11/04/26.10.BC%20GPMT%20DENYO_NM1.pdf#page=8
- Nguồn ngành nghề: https://masothue.com/0900576678-cong-ty-tnhh-denyo-viet-nam
- Ghi chú: Nguồn Sở Công Thương tháng 12/2026 xác nhận Công ty TNHH Denyo Việt Nam, mã số doanh nghiệp 0900576678, trụ sở tại lô A-3, KCN Thăng Long II, xã Nguyễn Văn Linh; mục đích nhập khẩu phục vụ sản xuất máy phát điện. Hồ sơ GPMT năm 2026 xác nhận Nhà máy Denyo tại cùng địa điểm.

### cty_162 – CÔNG TY TNHH SUPERLON VIỆT NAM - CHI NHÁNH HƯNG YÊN
- Mã số thuế: `3702537834-001`.
- Nguồn địa điểm: https://sonnmt.hungyen.gov.vn/ckfinder/userfiles/files/vanban/b%C3%A1o%20c%C3%A1o%20%C4%91%E1%BB%81%20xu%E1%BA%A5t%20GPMT%20Superlon%20tham%20dinh%2030_4.pdf#page=6
- Nguồn đăng ký/tình trạng đối chiếu: https://masothue.com/3702537834-001-cong-ty-tnhh-superlon-viet-nam-chi-nhanh-hung-yen
- Nguồn ngành nghề: https://masothue.com/3702537834-001-cong-ty-tnhh-superlon-viet-nam-chi-nhanh-hung-yen
- Ghi chú: Chi nhánh Hưng Yên mã số 3702537834-001; hồ sơ môi trường cấp tỉnh xác nhận Nhà máy Superlon Hưng Yên tại nhà xưởng Công ty CP Thương mại và Sản xuất 3A, lô CN2-6, KCN Minh Quang. Nguồn dữ liệu đăng ký thuế cập nhật địa chỉ theo Phường Thượng Hồng; cần kiểm tra vị trí tọa độ thực tế vì tài liệu môi trường sử dụng tên phường khác ở phần thông tin văn phòng.

### cty_165 – CÔNG TY TNHH TAEYANG VIỆT NAM
- Mã số thuế: `0900182899`.
- Nguồn địa điểm: https://socongthuong.hungyen.gov.vn/uploads/files/vanban/2026/12/Ti%E1%BA%BFp_nh%E1%BA%ADn_th%C3%B4ng_b%C3%A1o_ph%C3%A1t_tri%E1%BB%83n_ngu%E1%BB%93n_%C4%91i%E1%BB%87n_m%E1%BA%B7t_tr%E1%BB%9Di_C%C3%B4ng_ty_TNHH_Taeyang_Vi%E1%BB%87t_Nam_%28Nh%C3%A0_m%C3%A1y_I%29_20261217034404_62eb95.pdf#page=1
- Nguồn đăng ký/tình trạng đối chiếu: https://masothue.com/0900182899-cong-ty-tnhh-taeyang-viet-nam
- Ghi chú: Thông báo tiếp nhận của Sở Công Thương tháng 12/2026 ghi Công ty TNHH Taeyang Việt Nam, địa chỉ đường 206, KCN Phố Nối A, xã Như Quỳnh; xác định nhiều hạng mục mái nhà xưởng tại Nhà máy I. Mã số thuế 0900182899 được đối chiếu từ danh bạ đăng ký thuế. Địa chỉ ghi theo khu vực nhà máy, không có số lô cụ thể trong thông báo.

### cty_166 – CÔNG TY TNHH YURA CORPORATION VINA
- Mã số thuế: `0900277244`.
- Nguồn địa điểm: https://thuvienphapluat.vn/ma-so-thue/cong-ty-tnhh-yura-corporation-vina-mst-0900277244.html
- Nguồn đăng ký/tình trạng đối chiếu: https://thuvienphapluat.vn/ma-so-thue/cong-ty-tnhh-yura-corporation-vina-mst-0900277244.html
- Nguồn ngành nghề: https://thuvienphapluat.vn/ma-so-thue/cong-ty-tnhh-yura-corporation-vina-mst-0900277244.html
- Ghi chú: Doanh nghiệp mã số thuế 0900277244; dữ liệu tra cứu cập nhật địa chỉ Thôn Mộc Ty, Xã Như Quỳnh và trạng thái đang hoạt động. Nhà máy Yura tại khu vực Mộc Ty được các nguồn bản đồ/cơ sở công khai ghi nhận. Nguồn đăng ký thuế là nguồn thứ cấp; tọa độ sau geocode chỉ được chấp nhận khi kiểm tra trong polygon xã Như Quỳnh.

## 4. Kiểm soát chất lượng và giới hạn

- Không tự tạo longitude/latitude trong CSV. Tọa độ phải được tạo bằng `scripts/geocode_companies.py` và chỉ ghi vào GeoJSON khi vượt qua kiểm tra phạm vi tỉnh/xã theo logic script.
- Địa chỉ lô/nhà máy/chi nhánh là vị trí cơ sở; không được mặc nhiên diễn giải là trụ sở chính của công ty mẹ.
- Riêng Superlon có khác biệt tên phường giữa hồ sơ môi trường (Phường Đường Hào) và dữ liệu đăng ký thuế/bản đồ (Phường Thượng Hồng). Ban Quản lý KCN cho biết KCN Minh Quang nằm trên địa bàn cả hai phường. Bản CSV tạm dùng Phường Thượng Hồng theo nguồn chi nhánh/địa chỉ thuế cập nhật; cần kiểm tra vị trí lô CN2-6 và polygon `ward_code=12127` trước khi bàn giao.
- TOTO và Superlon là chi nhánh; các nguồn thứ cấp và tình trạng pháp lý được ghi rõ từng dòng. Cần P5 rà soát mức chấp nhận nguồn.
- Việc thay thế không chứng minh bảy doanh nghiệp cũ không tồn tại; chỉ thay thế trong tập dữ liệu này do thiếu kết quả geocode được chấp nhận.

## 5. Thống kê hiện có trước khi geocode lại

| Lớp dữ liệu | Chỉ tiêu | Kết quả hiện có |
|---|---|---:|
| Roads | Tổng feature | 85.655 |
| Roads | `is_alley=true` | 78.513 (91,66%) |
| Roads | `is_alley=false` | 7.142 (8,34%) |
| PoI | Tổng feature | 3.345 |
| Companies | CSV nguồn sau thay thế | 120 hồ sơ |
| Companies | GeoJSON hiện tại, chưa dựng lại sau thay thế | 113 features |
| Companies | Tỷ lệ geocode baseline | 113/120 (94,17%) |

**Quan trọng:** 113 features và tỷ lệ 94,17% là kết quả GeoJSON trước khi geocode lại bảy hồ sơ thay thế; không dùng làm kết quả nghiệm thu cuối. Sau khi chạy geocoder, dùng `python scripts/report_t057_stats.py` để tính lại số lượng và tỷ lệ thực tế.

## 6. Lệnh dựng lại và kiểm tra

```powershell
python scripts/geocode_companies.py --limit 120 --retry-failed
python scripts/check_data.py --partial
python scripts/report_t057_stats.py
```

Kiểm tra sau geocode: CSV vẫn có 120 `company_id` duy nhất; GeoJSON có số feature khớp các hồ sơ geocode hợp lệ; mọi điểm nằm trong polygon tỉnh và polygon xã/phường đã gán; không báo cáo `approximate` là `exact`.

## 7. Tệp liên quan

- `data/raw/companies/companies.csv` – danh sách 120 hồ sơ sau thay thế.
- `data/raw/companies/companies_removed_T057.csv` – bảy hồ sơ cũ và lý do thay.
- `data/raw/companies/SOURCE.md` – mô tả nguồn và phương pháp cập nhật.
- `scripts/report_t057_stats.py` – tính lại thống kê Roads/PoI/Companies sau geocoding.
- `data/processed/companies.geojson` và `data/processed/companies_geocode_review.csv` – cần dựng lại trên máy có kết nối WeMap.