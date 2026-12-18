# Dữ liệu thô (`data/raw/`)

Nơi lưu file tải về từ nguồn (OSM, niên giám thống kê, danh sách doanh nghiệp...).

- Mỗi lớp dữ liệu có thư mục riêng: `province/`, `wards/`, `roads/`, `pois/`, `population/`, `companies/`.
- **Không commit file nặng** vào Git (đã cấu hình trong `.gitignore`). File lớn lưu trên Google Drive nhóm và ghi link vào `SOURCE.md`.
- Mỗi thư mục nên có `SOURCE.md` ghi rõ:
  - Nguồn (tên trang web + link).
  - Ngày tải.
  - Giấy phép / điều khoản sử dụng.
  - Ghi chú xử lý (ví dụ: đã lọc theo tỉnh, đã bỏ cột nào).

Mẫu `SOURCE.md`:

```markdown
# Nguồn dữ liệu: <tên lớp>

- Nguồn:
- Link:
- Ngày tải:
- Năm dữ liệu:
- Giấy phép:
- Người thực hiện:
- Ghi chú:
```