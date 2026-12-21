
# Nguồn dữ liệu doanh nghiệp (Companies)

## 1. Nguồn dữ liệu

Nguồn của 10 bản ghi thử nghiệm hiện tại:
- CSDL doanh nghiệp tỉnh Hưng Yên, nguồn cung cấp từ Phòng Đăng ký kinh doanh.
- Trang danh sách đã sử dụng: https://hungyenbusiness.gov.vn/wggUgjkjgkgjg-0-255.aspx

Nguồn bổ sung dự kiến khi mở rộng danh sách:
- Cổng thông tin quốc gia về đăng ký doanh nghiệp: https://dangkykinhdoanh.gov.vn/
- Website chính thức của từng doanh nghiệp.
- Danh bạ doanh nghiệp công khai có thể kiểm chứng.

Nguồn định vị:
- WeMap Geocoding API v2.
- API endpoint:
  https://apis.wemap.asia/v2/geocode-2/search

Lưu ý: Ghi lại link nguồn cụ thể của từng danh sách khi thực hiện thu thập.

## 2. Phạm vi dữ liệu
- Tỉnh: Hưng Yên sau sáp nhập năm 2025.
- Đối tượng: Doanh nghiệp có địa chỉ hoạt động tại Hưng Yên.
- Quy mô mục tiêu: 100–300 doanh nghiệp.
- Phương pháp chọn: Lấy mẫu doanh nghiệp thuộc nhiều ngành khác nhau.
- Ưu tiên: Doanh nghiệp lớn, doanh nghiệp đại diện cho các ngành kinh tế.

## 3. Phương pháp thu thập
- Tra cứu thông tin doanh nghiệp từ các nguồn công khai.
- Thu thập tên doanh nghiệp, mã số thuế, ngành nghề và địa chỉ.
- Chuẩn hóa tên và địa chỉ doanh nghiệp.
- Loại bỏ các bản ghi trùng lặp.
- Lưu dữ liệu thô vào companies.csv.
- Sử dụng WeMap Geocoding API v2 để chuyển địa chỉ thành tọa độ.
- Lưu kết quả geocoding vào cache để tránh gọi API nhiều lần.
- Kiểm tra thủ công 20–30 điểm trên bản đồ.
- Chỉ đưa doanh nghiệp có tọa độ sử dụng được vào companies.geojson.

## 4. Các trường dữ liệu

- company_id: Mã định danh duy nhất của doanh nghiệp.
- name: Tên doanh nghiệp.
- tax_code: Mã số thuế, để rỗng nếu không có.
- sector: Ngành kinh tế đã đơn giản hóa.
- address: Địa chỉ dùng để geocode.
- ward_code: Mã xã/phường nếu xác định được.
- geocode_status: Trạng thái geocoding.
- source: Nguồn thông tin doanh nghiệp.

## 5. Phân loại ngành nghề

Các nhóm ngành dự kiến:
- Thương mại
- Sản xuất
- Xây dựng
- CNTT
- Vận tải
- Khác

## 6. Quy tắc geocoding

- exact: Kết quả khớp chính xác địa chỉ.
- approximate: Kết quả chỉ khớp gần đúng đến đường hoặc xã/phường.
- manual: Tọa độ được điều chỉnh thủ công sau khi kiểm tra.
- failed: Không tìm được tọa độ phù hợp.

Không đưa các doanh nghiệp có trạng thái failed vào companies.geojson.

## 7. Kiểm tra chất lượng
- Không trùng company_id.
- Tên doanh nghiệp không được để trống.
- Địa chỉ phải có thông tin đủ để geocode.
- Tọa độ phải theo thứ tự [longitude, latitude].
- Kiểm tra 20–30 vị trí doanh nghiệp trên bản đồ.
- Thống kê số lượng exact, approximate, manual và failed.
- Không tự tạo tên, mã số thuế hoặc tọa độ doanh nghiệp.

## 8. Giấy phép và sử dụng dữ liệu
- Chỉ sử dụng dữ liệu doanh nghiệp được công khai hợp pháp.
- Tuân thủ điều khoản của từng nguồn cung cấp.
- Không thu thập thông tin cá nhân không cần thiết.
- Không công khai API key hoặc access token trên GitHub.

## 9. Nhật ký thu thập
- Ngày ghi nhận: 19/12/2026.
- File dữ liệu thử nghiệm: `companies.csv`.
- Số bản ghi: 10 doanh nghiệp.
- Số bản ghi có tên: 10/10.
- Số bản ghi có mã số doanh nghiệp/mã số thuế trong cột `tax_code`: 10/10 (chưa xác minh độc lập từng mã).
- Số bản ghi có địa chỉ nguồn: 10/10.
- Số bản ghi đã có `sector`: 0/10; hiện chưa có ngành nghề được điền trong file.
- Trạng thái: Đã có danh sách thử nghiệm 10 doanh nghiệp; cần xác minh địa chỉ theo địa giới hiện hành và bổ sung ngành nghề trước khi geocoding.
- Mục tiêu cuối: 100–300 doanh nghiệp.

## 10. Hạn chế
- Danh sách doanh nghiệp công khai có thể thiếu hoặc chưa cập nhật.
- Địa chỉ đăng ký có thể khác địa chỉ hoạt động thực tế.
- Một số địa chỉ không thể geocode chính xác.
- Danh sách thu thập là mẫu đại diện, không đại diện toàn bộ doanh nghiệp của tỉnh.


## 11. Nhật ký T017 – 21/12/2026

- CSV đầu vào hiện có 10 doanh nghiệp; mục tiêu T017 trong kế hoạch là geocode 30–50 doanh nghiệp. Vì vậy dữ liệu hiện tại mới là bộ thử nghiệm 10/30–50 bản ghi, còn thiếu tối thiểu 20 doanh nghiệp.
- WeMap v2 endpoint trong tài liệu project trả HTTP 401 với thông báo “Lỗi xác thực - Thiếu API key” ở các request thử nghiệm Bearer, X-API-Key và query `api_key`; chưa xác minh được cách xác thực đúng. Không ghi nhận các request này là geocode thành công.
- Đã tạo `data/processed/companies.geojson` cho 10 bản ghi bằng tọa độ approximate: điểm địa danh theo Thông tư 10/2019/TT-BTNMT, điểm mốc công khai trong cùng thôn hoặc trung điểm đường từ `roads.geojson` (OSM). Tất cả điểm được kiểm tra nằm trong polygon xã/phường hiện hành từ `wards.geojson`.
- Đã tạo `data/raw/companies/geocode_cache.json`; từng bản ghi fallback có `provider=documented_fallback`, không phải dữ liệu trả về từ WeMap.
- Đã tạo bảng rà soát `data/processed/companies_geocode_review.csv` và báo cáo `data/processed/T017_GEOCODING_REPORT.md`.
- Hạn chế: cả 10 tọa độ đều `approximate`; cần xác minh vị trí trụ sở thực tế và mở rộng thêm tối thiểu 20 doanh nghiệp trước nghiệm thu T017 đầy đủ.
