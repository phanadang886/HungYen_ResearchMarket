# Dữ liệu đã xử lý (`data/processed/`)

Đây là nơi backend đọc dữ liệu thật để trả cho frontend. Tên file và trường dữ liệu phải đúng theo [`docs/03-du-lieu-va-schema.md`](../../docs/03-du-lieu-va-schema.md).

Các file cần có khi hoàn thành:

| File | Nội dung | Người tạo |
|---|---|---|
| `province.geojson` | Ranh giới tỉnh | P1 |
| `wards.geojson` | Xã/phường + dân số (đã join) | P1 |
| `roads.geojson` | Đường phố, ngõ ngách | P2 |
| `pois.geojson` | Điểm PoI | P2 |
| `companies.geojson` | Công ty có tọa độ | P2 |
| `layers.json` | Danh mục lớp cho frontend (tự sinh) | P3 / chạy script |

Quy trình sau mỗi lần cập nhật dữ liệu:

```powershell
python scripts/check_data.py
python scripts/build_manifest.py
```

Muốn xem thử giao diện với dữ liệu mẫu: chạy backend với biến `DATA_DIR=data/samples`.