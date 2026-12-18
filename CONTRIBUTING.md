# Quy ước đóng góp (dành cho cả thành viên chưa quen Git)

## 1. Một lần làm việc

```powershell
git checkout main
git pull
git checkout -b feat/p4-ban-do
# ... sửa file ...
git add .
git commit -m "feat(map): khoi tao ban do WeMap"
git push -u origin feat/p4-ban-do
```

Sau đó mở Pull Request (PR) trên GitHub:
- Tiêu đề ngắn gọn, ví dụ: `feat(data): them lop xa/phuong`.
- Ghi rõ đã kiểm tra gì.
- Nhờ ít nhất **1 người khác** bấm Approve (Review) trước khi Merge.

## 2. Đặt tên nhánh

| Loại việc | Mẫu tên | Ví dụ |
|---|---|---|
| Tính năng mới | `feat/<ma-nguoi>-<viec>` | `feat/p4-ban-do` |
| Sửa lỗi | `fix/<ma-nguoi>-<viec>` | `fix/p5-popup` |
| Tài liệu | `docs/<ma-nguoi>-<viec>` | `docs/p3-readme` |
| Dữ liệu | `data/<ma-nguoi>-<lop>` | `data/p1-wards` |

## 3. Commit message

Dùng tiếng Việt không dấu hoặc tiếng Anh đơn giản, theo mẫu:

```text
feat(data): them wards.geojson cho tinh Hung Yen
fix(frontend): sua popup khong hien ten xa
docs: cap nhat nguon dan so
```

## 4. Trước khi mở Pull Request

Chạy các lệnh kiểm tra liên quan:

```powershell
# Nếu sửa dữ liệu
python scripts/check_data.py
python scripts/build_manifest.py

# Nếu sửa frontend
cd frontend
npm run build
```

Đảm bảo:
- [ ] Không có `.env` hoặc token trong file thay đổi.
- [ ] Không xóa/sửa file của người khác khi chưa trao đổi.
- [ ] Build/lệnh kiểm tra chạy không lỗi.
- [ ] Cập nhật tài liệu nếu thay đổi schema, tên file, biến môi trường.

## 5. Ai sửa file nào?

| Thư mục / file | Người chính | Người khác |
|---|---|---|
| `data/processed/province.geojson`, `wards.geojson` | P1 – Minh Tuấn | Không sửa trực tiếp |
| `data/processed/roads.geojson`, `pois.geojson`, `companies.geojson` | P2 – Viết Cường | Không sửa trực tiếp |
| `backend/`, `scripts/schema.py`, `scripts/build_manifest.py` | P3 – Phan Anh | Báo P3 (Phan Anh) nếu cần đổi |
| `frontend/src/components/MapView.jsx`, style bản đồ | P4 – Minh Quân | P5 (Tuấn Anh) hỗ trợ khi được phân công |
| `frontend/src/components/SidePanel*`, trang biểu đồ | P5 – Tuấn Anh | P4 (Minh Quân) hỗ trợ |
| `docs/04`, `Ke_hoach_du_an_Market_Research.xlsx` | Cả nhóm | Cập nhật khi có thay đổi kế hoạch; `docs/05` chỉ trỏ tới file Excel |
| Slide, báo cáo | P5 – Tuấn Anh | Cả nhóm gửi nội dung |

## 6. Khi bị conflict (xung đột) trên GitHub

Đừng tự xóa code của người khác. Liên hệ người sở hữu file đó (bảng trên) để quyết định giữ phần nào, rồi mới Merge.