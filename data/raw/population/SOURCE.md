# Nguồn dữ liệu: Dân số phân bố theo xã/phường tỉnh Hưng Yên (`population`)

- **Nguồn**:
  1. Cổng thông tin Bản đồ sáp nhập đơn vị hành chính Việt Nam – Cục Đo đạc, Bản đồ và Thông tin địa lý Việt Nam / NXB Tài nguyên - Môi trường và Bản đồ Việt Nam (`https://sapnhap.bando.com.vn`).
  2. Văn bản pháp lý gốc: **Nghị quyết số 1666/NQ-UBTVQH15** ngày 16/06/2025 của Ủy ban Thường vụ Quốc hội về việc sắp xếp các đơn vị hành chính cấp xã của tỉnh Hưng Yên năm 2025.
- **Link**:
  - API tra cứu chỉ tiêu ĐVHC: `https://sapnhap.bando.com.vn/p.co_dvhc_id`
  - Văn bản Chính phủ: https://vanban.chinhphu.vn/?pageid=27160&docid=213992
- **Ngày tải**: 2026-12-19
- **Năm dữ liệu**: `2025` (số liệu quy mô dân số và diện tích tự nhiên công bố chính thức kèm Nghị quyết 1666/NQ-UBTVQH15 và Nghị quyết 202/2025/QH15, hiệu lực từ 01/07/2025).
- **Giấy phép**: Dữ liệu công bố công khai từ văn bản quy phạm pháp luật của cơ quan nhà nước Việt Nam (Quốc hội / Chính phủ / Cục Đo đạc, Bản đồ và Thông tin địa lý Việt Nam).
- **Người thực hiện**: P1 – Minh Tuấn
- **Ghi chú & Đối chiếu tổng (Task T011)**:
  - Đã thu thập bằng script tự động `scripts/fetch_p1_population.py` thông qua khóa `gisServerId` (`malk`) của toàn bộ **104/104 đơn vị hành chính cấp xã** (11 phường, 93 xã).
  - Số xã/phường có đủ dữ liệu dân số: **104 / 104** (số xã thiếu/null: **0**, số xã trùng mã `ward_code`: **0**).
  - **Đối chiếu tổng dân số**:
    - Tổng dân số cộng dồn 104 xã/phường: **`3.567.943` người**.
    - Quy mô dân số toàn tỉnh Hưng Yên công bố tại Nghị quyết 202/2025/QH15: **`3.567.943` người**.
    - Sai số / chênh lệch: **`0` người (`0,00%`)**.
  - **Phương pháp ghép (join) sang Bước 4 (`scripts/join_population.py`)**:
    - File bảng chuẩn `data/raw/population/population_hung_yen.csv` (lưu cục bộ, bỏ qua trên Git theo `.gitignore`) được ghép 1-1 vào `data/processed/wards.geojson` qua khóa chính `ward_code` (chuỗi 5 chữ số chuẩn).
    - Công thức tính mật độ dân số: `density = round(population / area_km2, 1)` (đơn vị: người/km²).
