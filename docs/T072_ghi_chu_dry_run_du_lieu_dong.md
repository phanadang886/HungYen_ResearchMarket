# T072 – Ghi chú dry run lần 1 – Dữ liệu động

- Người phụ trách: P2 – Viết Cường
- Ngày dry run dự kiến: 08/01/2027
- Công việc: T072
- Phụ thuộc: T067
- Phạm vi: Roads, PoI, Companies
- Trạng thái tài liệu: Chuẩn bị trước buổi dry run

## 1. Mục tiêu

Kiểm tra ba lớp dữ liệu động trong buổi dry run lần 1; ghi nhận lỗi, sửa các lỗi nhỏ nếu có, chốt dữ liệu và gửi số liệu cuối cho P5.

## 2. Snapshot trước dry run

Nguồn đối chiếu: kết quả T067 ngày 25/12/2026 và dữ liệu hiện có trong `data/processed/`.

| Chỉ tiêu | Số lượng |
|---|---:|
| Roads | 85.655 features |
| PoI | 3.345 features |
| Companies | 120 features |
| Companies approximate | 116 |
| Companies manual | 4 |
| Companies exact | 0 |
| Companies failed | 0 |

Các số liệu trên là snapshot trước dry run, chưa phải số liệu bàn giao cuối cùng.

## 3. Ghi nhận trong buổi dry run

Buổi dry run dự kiến diễn ra ngày 08/01/2027. Các mục dưới đây sẽ được cập nhật trong hoặc sau buổi thực hiện.

| STT | Hạng mục | Nội dung kiểm tra | Kết quả | Ghi chú |
|---|---|---|---|---|
| 1 | Roads | Số lượng, hình học, thuộc tính | Chưa thực hiện | |
| 2 | PoI | Số lượng, category, vị trí | Chưa thực hiện | |
| 3 | Companies | Coverage, tọa độ, trạng thái geocode | Chưa thực hiện | |
| 4 | Schema | Chạy `python scripts/check_data.py --partial` sau dry run | Chưa thực hiện | |

## 4. Danh sách lỗi phát hiện trong dry run

Chưa ghi nhận lỗi phát sinh vì buổi dry run chưa diễn ra.

| ID | File | Mô tả lỗi | Mức độ | Cách xử lý | Trạng thái |
|---|---|---|---|---|---|
| | | | | | |

Sau buổi dry run, nếu không phát hiện lỗi mới, cập nhật thành: `Không phát hiện lỗi mới trong buổi dry run.`

## 5. Các thay đổi sau dry run

Hiện chưa có thay đổi nào được thực hiện đối với ba file dữ liệu động trong phạm vi T072.

| File | Nội dung thay đổi | Lý do | Kiểm tra lại |
|---|---|---|---|
| `roads.geojson` | Chưa thay đổi | Chờ kết quả dry run | Chưa thực hiện |
| `pois.geojson` | Chưa thay đổi | Chờ kết quả dry run | Chưa thực hiện |
| `companies.geojson` | Chưa thay đổi | Chờ kết quả dry run | Chưa thực hiện |

## 6. Kiểm tra dữ liệu trước dry run

Đã chạy lệnh kiểm tra baseline trước buổi dry run:

```powershell
python scripts/check_data.py --partial
```

### Kết quả thực tế

| File | Số lượng | Kết quả |
|---|---:|---|
| `province.geojson` | 1 feature | OK |
| `wards.geojson` | 104 features | OK |
| `roads.geojson` | 85.655 features | OK, có cảnh báo |
| `pois.geojson` | 3.345 features | OK, có cảnh báo |
| `companies.geojson` | 120 features | OK |

- Tổng số lỗi: **0**
- Tổng số cảnh báo: **83.767**
- Kết luận của chương trình: **Dữ liệu hợp lệ theo schema.**

### Nội dung cảnh báo

- `roads.geojson`: dung lượng 19,9 MB; có cảnh báo feature thiếu tên (`name` rỗng). Chương trình hiển thị 4 feature đầu và 82.281 cảnh báo khác.
- `pois.geojson`: có cảnh báo feature thiếu tên (`name` rỗng). Chương trình hiển thị 5 feature đầu và 1.476 cảnh báo khác.
- Các cảnh báo trên chưa được tự động sửa trong lần kiểm tra này.

### Log thực tế từ Terminal

```text
Kiểm tra dữ liệu tại: C:\Users\Dell\HungYen_ResearchMarket\data\processed
  - province.geojson (Ranh giới tỉnh): 1 feature -> OK
  - wards.geojson (Xã/Phường và dân số): 104 feature -> OK
  - roads.geojson (Đường phố, ngõ ngách): 85655 feature -> OK
      [cảnh báo] roads.geojson nặng 19.9 MB, cân nhắc simplify thêm
      [cảnh báo] roads.geojson feature #1: thiếu tên (name rỗng)
      [cảnh báo] roads.geojson feature #2: thiếu tên (name rỗng)
      [cảnh báo] roads.geojson feature #3: thiếu tên (name rỗng)
      [cảnh báo] roads.geojson feature #4: thiếu tên (name rỗng)
      [cảnh báo] ... và 82281 cảnh báo khác
  - pois.geojson (Điểm PoI): 3345 feature -> OK
      [cảnh báo] pois.geojson feature #14: thiếu tên (name rỗng)
      [cảnh báo] pois.geojson feature #22: thiếu tên (name rỗng)
      [cảnh báo] pois.geojson feature #23: thiếu tên (name rỗng)
      [cảnh báo] pois.geojson feature #25: thiếu tên (name rỗng)
      [cảnh báo] pois.geojson feature #34: thiếu tên (name rỗng)
      [cảnh báo] ... và 1476 cảnh báo khác
  - companies.geojson (Doanh nghiệp): 120 feature -> OK
Kết quả: 0 lỗi, 83767 cảnh báo.
Dữ liệu hợp lệ theo schema.
```

**Lưu ý:** Đây là kết quả kiểm tra trước dry run, không thay thế kết quả kiểm tra cuối cùng sau buổi dry run ngày 08/01/2027. Không tự ý simplify Roads hoặc điền tên còn thiếu nếu chưa xác minh được dữ liệu nguồn và chưa thống nhất cách xử lý.

## 7. Số liệu bàn giao P5

Chưa bàn giao số liệu cuối cùng. Cập nhật bảng này sau khi hoàn thành dry run và chạy kiểm tra lần cuối.

| Chỉ tiêu | Số liệu cuối |
|---|---:|
| Roads | Chưa chốt |
| PoI | Chưa chốt |
| Companies | Chưa chốt |
| Geocode coverage | Chưa chốt |
| Số lỗi schema sau dry run | Chưa chốt |
| Số cảnh báo sau dry run | Chưa chốt |

- Ngày gửi P5: Chưa thực hiện
- Nội dung bàn giao: Chưa thực hiện
- Người nhận xác nhận: Chưa có

## 8. Kết luận

Tại thời điểm chuẩn bị T072, dữ liệu baseline gồm Roads (85.655 features), PoI (3.345 features) và Companies (120 features). Lệnh `python scripts/check_data.py --partial` ghi nhận **0 lỗi và 83.767 cảnh báo**; chương trình kết luận dữ liệu hợp lệ theo schema.

Các cảnh báo hiện tập trung ở thuộc tính `name` rỗng của Roads/PoI và dung lượng file Roads 19,9 MB. Đây là các cảnh báo cần được rà soát, không được xem là lỗi đã xử lý.

Buổi dry run lần 1 dự kiến diễn ra ngày 08/01/2027. Sau buổi này cần cập nhật kết quả kiểm tra thực tế, danh sách lỗi, các thay đổi (nếu có), kết quả chạy lại `check_data.py --partial` và số liệu bàn giao P5. Vì vậy, **T072 chưa thể kết luận hoàn thành ở thời điểm hiện tại**.
