# 00. Từ điển thuật ngữ (dành cho người không có chuyên môn)

Đọc bảng này trước khi đọc các tài liệu khác. Không cần thuộc, chỉ cần hiểu sơ bộ.

| Thuật ngữ | Hiểu đơn giản | Trong dự án này |
|---|---|---|
| **Repo (kho mã)** | Thư mục chứa toàn bộ dự án, được Git theo dõi thay đổi | Nằm trên GitHub; mỗi người tải về máy để làm |
| **Commit** | Một mốc lưu lại thay đổi, kèm lời nhắn | Làm xong việc nhỏ thì commit một lần |
| **Branch (nhánh)** | Bản sao riêng để thử nghiệm, không ảnh hưởng người khác | Mỗi người tạo nhánh riêng cho việc đang làm |
| **Merge / Pull Request (PR)** | Gộp nhánh vào nhánh chính sau khi có người duyệt | Nhờ 1 bạn xem trước khi bấm Merge |
| **Frontend** | Phần người dùng nhìn thấy: trang web, bản đồ, biểu đồ | Thư mục `frontend/` |
| **Backend** | Phần chạy ngầm: lưu dữ liệu và trả dữ liệu cho frontend | Thư mục `backend/` |
| **API** | Địa chỉ để frontend xin dữ liệu từ backend | `http://localhost:8000/api/layers` |
| **Token / API key** | "Chìa khóa" để dùng dịch vụ WeMap | P3 – Phan Anh xin và giữ; không đưa lên GitHub |
| **GeoJSON** | File văn bản mô tả các đối tượng trên bản đồ + thuộc tính | Đuôi `.geojson`, mỗi lớp một file |
| **FeatureCollection** | Danh sách các đối tượng địa lý trong một file GeoJSON | Cấu trúc chuẩn của mọi file dữ liệu |
| **Point / LineString / Polygon** | Điểm / đường / vùng | PoI & công ty = Point; đường = LineString; tỉnh & xã = Polygon |
| **Tọa độ `[lng, lat]`** | `[kinh độ, vĩ độ]` theo hệ WGS84 | Đúng thứ tự này; nhập ngược sẽ ra biển |
| **Source / Layer (WeMap)** | Source = nguồn dữ liệu; Layer = cách vẽ dữ liệu đó lên bản đồ | Thêm GeoJSON làm Source rồi thêm Layer để hiển thị |
| **Geocode** | Đổi địa chỉ chữ thành tọa độ | Dùng WeMap Geocoder để lấy tọa độ công ty |
| **PoI** | Point of Interest – điểm quan tâm (trường học, bệnh viện, quán ăn...) | Lớp `pois.geojson`, gom nhóm theo `category` |
| **Choropleth** | Tô màu vùng theo số liệu (đậm/nhạt theo giá trị) | Tô màu xã/phường theo dân số hoặc mật độ |
| **Simplify** | Làm đơn giản hình học để file nhẹ, bản đồ mượt hơn | Bớt điểm thừa trên đường/ranh giới |
| **Join** | Ghép 2 bảng dữ liệu theo một mã chung | Ghép bảng dân số vào xã/phường theo `ward_code` |
| **Manifest** | File "mục lục" cho biết có lớp nào, file nào, bao nhiêu đối tượng | `data/processed/layers.json` |
| **Mock data** | Dữ liệu giả để làm giao diện trước | Thư mục `data/samples/` |
| **Deploy** | Đưa web lên mạng để người khác mở bằng link | Bước cuối, có thể bỏ qua nếu demo local |
| **Responsive** | Giao diện đẹp trên cả máy tính và điện thoại | Kiểm tra ở 2 kích thước màn hình |
| **QA / Checklist** | Kiểm thử theo danh sách để không quên lỗi | P5 – Tuấn Anh phụ trách chính |
| **P0 / P1 / P2** | Ưu tiên: P0 = bắt buộc, P1 = nên có, P2 = thêm nếu còn thời gian | Dùng trong `Ke_hoach_du_an_Market_Research.xlsx` (sheet Công việc) |