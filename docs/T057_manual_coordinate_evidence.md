# T057 – Xử lý hai doanh nghiệp còn failed

## Phương án

Không dùng tọa độ trung tâm xã/phường. Hai bản ghi được chuyển sang `manual` với nguồn và độ chính xác ghi rõ. Script `scripts/add_t057_manual_coordinates.py` xác minh từng điểm nằm trong `province.geojson` và đúng polygon `ward_code` trước khi cập nhật cache.

## cty_153 – TOTO Việt Nam, Chi nhánh Hưng Yên

- Điểm WGS84 dùng cho cache: longitude `106.0860041`, latitude `20.9089510`.
- Nguồn vị trí và tọa độ: [Sổ Tay Vàng – TOTO Việt Nam Chi nhánh Hưng Yên](https://sotayvang.com/cong-ty-tnhh-toto-viet-nam-chi-nhanh-hung-yen-phung-chi-kien/). Trang ghi địa chỉ Lô M7, KCN Thăng Long II và chuỗi tọa độ `20.908.951, 1.060.860.041`, được chuẩn hóa thành lat/lon thập phân.
- Đối chiếu địa chỉ pháp lý hiện hành: [hồ sơ đăng ký chi nhánh](https://masothue.com/0101225306-002-cong-ty-tnhh-toto-viet-nam-chi-nhanh-hung-yen) ghi Lô M7, M8, N3 và RE8, KCN Thăng Long II, Phường Đường Hào.
- Đối chiếu vị trí KCN: [Ban Quản lý KCN Hưng Yên](https://banqlkcn.hungyen.gov.vn/thong-bao-so-05tb-bcdhmkcn-ngay-1332024-cua-ban-chi-dao-van-dong-hien-mau-tinh-nguyen-kcn-ve-viec-ke-hoach-to-chuc-ngay-hoi-hien-mau-tinh-nguyen-tai-cong-ty-tnhh-toto-viet-nam-chi-nhanh-hung-yen-nam-2024-c2705.html) xác nhận nhà máy tại lô M-7 và M-8.
- Precision: map listing; không phải điểm đo GNSS/địa chính.
- Ward code kiểm tra: `12133` – Phường Đường Hào.

## cty_162 – Superlon Việt Nam, Chi nhánh Hưng Yên

- Điểm WGS84 dùng cho cache: longitude `106.11542`, latitude `20.92314`.
- Nguồn chính: [Báo cáo đề xuất cấp Giấy phép môi trường Nhà máy Superlon Hưng Yên](https://sonnmt.hungyen.gov.vn/ckfinder/userfiles/files/vanban/b%C3%A1o%20c%C3%A1o%20%C4%91%E1%BB%81%20xu%E1%BA%A5t%20GPMT%20Superlon%20tham%20dinh%2030_4.pdf#page=8), trang PDF 8, Hình 1.1 đánh dấu vị trí dự án bên trong khu đất Công ty CP Thương mại và Sản xuất 3A. Bảng 1.1 trên cùng trang có bốn mốc ranh giới VN-2000 / TM-3 105°30'.
- Chuyển đổi hệ tọa độ: dùng EPSG:9209 (VN-2000 / TM-3 105-30) sang WGS84; ảnh vị trí dự án được georeference theo bốn mốc ranh giới trên. Điểm là ước tính tâm footprint nhà xưởng được đánh dấu, sai số ảnh-georeference ước tính 10–20 m; không phải tọa độ đo đạc.
- Địa chỉ có hai nhãn phường trong báo cáo: địa chỉ văn phòng tại Đường Hào, nhưng mục 2.1 ghi địa điểm thực hiện tại lô CN2-6, KCN Minh Quang, Phường Thượng Hồng. Dữ liệu điểm đại diện nhà xưởng được gán theo địa điểm thực hiện, ward code `12127` – Phường Thượng Hồng.

## Cách áp dụng

Chạy ở thư mục gốc dự án:

```powershell
python scripts/add_t057_manual_coordinates.py --dry-run
python scripts/add_t057_manual_coordinates.py
python scripts/geocode_companies.py --limit 120 --cached-only
python scripts/check_data.py --partial
```

Script tạo bản sao `data/raw/companies/geocode_cache.before_T057_manual.bak.json` trước khi ghi. `companies.geojson` và `companies_geocode_review.csv` được dựng lại bởi script geocoding gốc, giữ thứ tự CSV. Hai điểm có status `manual`; tuyệt đối không đổi thành `exact`.
