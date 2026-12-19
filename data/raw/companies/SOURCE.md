
# Nguồn dữ liệu doanh nghiệp (Companies)

## 1. Nguồn dữ liệu

Nguồn thu thập dự kiến:
- Cổng thông tin quốc gia về đăng ký doanh nghiệp:
  https://dangkykinhdoanh.gov.vn/
- Cổng thông tin doanh nghiệp và danh bạ doanh nghiệp công khai.
- Website chính thức của các doanh nghiệp.
- Nguồn bổ sung: OpenStreetMap (OSM), nếu có thông tin phù hợp.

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
- Ngày ghi nhận nguồn: 19/12/2026.
- Trạng thái: Đang chuẩn bị thu thập dữ liệu.
- Ngày thu thập: Chưa thực hiện.
- Số doanh nghiệp mục tiêu: 100–300.
- Số doanh nghiệp đã xác minh: Chưa thống kê.

## 10. Hạn chế
- Danh sách doanh nghiệp công khai có thể thiếu hoặc chưa cập nhật.
- Địa chỉ đăng ký có thể khác địa chỉ hoạt động thực tế.
- Một số địa chỉ không thể geocode chính xác.
- Danh sách thu thập là mẫu đại diện, không đại diện toàn bộ doanh nghiệp của tỉnh.
