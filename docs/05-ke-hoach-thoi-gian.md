# 05. Kế hoạch thời gian

Kế hoạch chi tiết nằm trong **một file Excel duy nhất** ở thư mục gốc repo:

[`Ke_hoach_du_an_Market_Research.xlsx`](../Ke_hoach_du_an_Market_Research.xlsx)

File gồm 9 sheet, gắn trực tiếp với file và lệnh của repo:

| Sheet | Nội dung |
|---|---|
| Tổng quan | Mục tiêu, phạm vi, tiến độ tự động, ngày bắt đầu/kết thúc, trạng thái M0–M4 |
| Phân công | Hồ sơ P1–P5, file sở hữu, người dự phòng, RACI, quy tắc phối hợp |
| Công việc | **100 đầu việc** (20 ngày × 5 người): việc cụ thể, file/đầu ra, bằng chứng kiểm tra, phụ thuộc, ưu tiên, giờ, trạng thái, hạn dự kiến |
| Lịch theo ngày | Nhìn nhanh mỗi ngày mỗi người làm gì, mốc checkpoint |
| Mốc & nghiệm thu | Tiêu chí nghiệm thu M0–M4, bằng chứng, trạng thái, DoD theo loại công việc |
| Rủi ro | 16 rủi ro + phương án dự phòng + thứ tự cắt phạm vi khi trễ |
| Dữ liệu & API | Hợp đồng 5 file GeoJSON, enum, quy tắc dữ liệu, endpoint, biến môi trường |
| Lệnh nhanh | File đã có/cần tạo, lệnh PowerShell kiểm tra dữ liệu, chạy backend/frontend, kiểm token |
| Biên bản họp | Mẫu ghi biên bản checkpoint và sổ quyết định phát sinh |

Cách dùng: mở file Excel, cập nhật cột **Trạng thái**, **Ngày hoàn thành**, **Ghi chú** trong sheet `Công việc`; sửa ngày bắt đầu ở `Tổng quan!C15` để tự tính lại hạn dự kiến. Không sửa tay các ô công thức.