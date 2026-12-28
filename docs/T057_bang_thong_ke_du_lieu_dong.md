# T057 – BÁO CÁO THỐNG KÊ DỮ LIỆU ĐỘNG

## 1. Mục tiêu

Kiểm tra, hoàn thiện dữ liệu doanh nghiệp và tổng hợp thống kê các lớp dữ liệu động phục vụ dự án Market Research tỉnh Hưng Yên.

## 2. Kết quả thống kê

| Hạng mục | Số lượng |
|---|---:|
| Roads | 85.655 |
| Roads có is_alley=true | 78.513 |
| Roads có is_alley=false | 7.142 |
| PoI | 3.345 |
| Companies CSV | 120 |
| Companies GeoJSON | 120 |
| Geocode coverage | 100% |
| Chưa có feature | 0 |

Tỷ lệ đường ngõ: 91,66%.

## 3. Kết quả Geocoding doanh nghiệp

| Trạng thái | Số lượng |
|---|---:|
| Approximate | 116 |
| Manual | 4 |
| Exact | 0 |
| Failed | 0 |
| Tổng cộng | 120 |

Tất cả 120 doanh nghiệp đã có feature trong companies.geojson và nằm trong polygon xã/phường tương ứng.

## 4. Xử lý dữ liệu

- Thực hiện geocoding bằng WeMap Geocoding API v2.
- Sử dụng fallback có tài liệu chứng minh khi không tìm được kết quả phù hợp.
- Bổ sung tọa độ thủ công cho các trường hợp có nguồn xác minh.
- Thay thế 7 hồ sơ doanh nghiệp không thể xác định tọa độ bằng các hồ sơ khác có thông tin địa điểm phù hợp.
- Giữ thứ tự bản ghi theo CSV nguồn.
- Lưu kết quả geocoding và danh sách rà soát trong thư mục data.

## 5. Kiểm tra chất lượng

Chạy lệnh:

```bash
python scripts/check_data.py --partial
```

Kết quả:
- 0 lỗi.
- 83.767 cảnh báo.
- province.geojson: 1 feature – OK.
- wards.geojson: 104 features – OK.
- roads.geojson: 85.655 features – OK.
- pois.geojson: 3.345 features – OK.
- companies.geojson: 120 features – OK.

Các cảnh báo chủ yếu liên quan đến thuộc tính name rỗng trong Roads và PoI. Đây là vấn đề dữ liệu cần theo dõi riêng, không phải lỗi schema của companies.geojson.

## 6. Kết luận

T057 đã hoàn thành việc cập nhật dữ liệu doanh nghiệp và tổng hợp thống kê dữ liệu động.

Kết quả cuối cùng có 120/120 doanh nghiệp trong GeoJSON, tỷ lệ geocode coverage đạt 100% và không còn doanh nghiệp failed.

Lưu ý: 116 bản ghi approximate và 4 bản ghi manual cần được phân biệt rõ khi sử dụng dữ liệu. Coverage 100% không đồng nghĩa tất cả tọa độ đều có độ chính xác tuyệt đối.

Báo cáo được lập để bàn giao kết quả thống kê cho P5.