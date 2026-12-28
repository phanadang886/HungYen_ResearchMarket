# T072 – Ghi chú dry run lần 1 – Dữ liệu động

- Người phụ trách: P2 – Viết Cường
- Ngày dry run dự kiến: 08/01/2027
- Công việc: T072
- Phụ thuộc: T067
- Phạm vi: Roads, PoI, Companies
- Trạng thái tài liệu: Đã bổ sung kết quả kiểm tra baseline ngày 25/12/2026; buổi dry run ngày 08/01/2027 chưa thực hiện.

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

Buổi dry run dự kiến diễn ra ngày 08/01/2027. Tại ngày cập nhật tài liệu này (25/12/2026), chưa thực hiện rà soát thủ công theo kịch bản dry run. Kết quả `check_data.py --partial` ở Mục 6 chỉ là lần kiểm tra baseline bổ sung trước dry run.

| STT | Hạng mục | Nội dung kiểm tra | Kết quả | Ghi chú |
|---|---|---|---|---|
| 1 | Roads | Số lượng, hình học, thuộc tính | Chưa thực hiện | Đã xác nhận 85.655 features qua kiểm tra baseline; chưa rà soát thủ công hình học/thuộc tính trong dry run |
| 2 | PoI | Số lượng, category, vị trí | Chưa thực hiện | Đã xác nhận 3.345 features qua kiểm tra baseline; chưa rà soát thủ công category/vị trí trong dry run |
| 3 | Companies | Coverage, tọa độ, trạng thái geocode | Chưa thực hiện | Snapshot T067: 120/120 features; approximate 116, manual 4 |
| 4 | Schema | Chạy `python scripts/check_data.py --partial` | Đã chạy baseline ngày 25/12/2026 | 0 lỗi, 83.767 cảnh báo; cần chạy lại sau dry run/xử lý lỗi nếu có |

## 4. Danh sách lỗi phát hiện trong dry run

Chưa có kết quả rà soát dry run ngày 08/01/2027 nên chưa thể kết luận có hay không có lỗi nghiệp vụ mới.

Kết quả kiểm tra schema ngày 25/12/2026 ghi nhận **0 lỗi**. Các cảnh báo thiếu `name` và dung lượng Roads được ghi riêng tại Mục 6; không xem các cảnh báo này là lỗi schema.

| ID | File | Mô tả lỗi | Mức độ | Cách xử lý | Trạng thái |
|---|---|---|---|---|---|
| | | Chưa ghi nhận lỗi schema trong lần chạy baseline 25/12/2026 | | Chờ rà soát trong buổi dry run | Chưa kết luận lỗi mới |

Sau buổi dry run, cập nhật bảng này theo kết quả kiểm tra thực tế. Chỉ ghi “Không phát hiện lỗi mới” khi đã hoàn tất các bước kiểm tra của dry run.

## 5. Các thay đổi sau dry run

Tại ngày 25/12/2026, chưa thực hiện thay đổi nào đối với ba file dữ liệu động trong phạm vi T072.

| File | Nội dung thay đổi | Lý do | Kiểm tra lại |
|---|---|---|---|
| `roads.geojson` | Chưa thay đổi | Chưa có lỗi cụ thể được xác minh; giữ nguyên dữ liệu baseline | Chưa thực hiện sau dry run |
| `pois.geojson` | Chưa thay đổi | Chưa có lỗi cụ thể được xác minh; giữ nguyên dữ liệu baseline | Chưa thực hiện sau dry run |
| `companies.geojson` | Chưa thay đổi | Chưa có lỗi cụ thể được xác minh; giữ nguyên dữ liệu baseline | Chưa thực hiện sau dry run |

Không tự ý simplify thêm Roads hoặc tự điền tên cho Roads/PoI khi chưa xác minh được nguồn và tác động đến dữ liệu.

## 6. Kiểm tra dữ liệu trước dry run

Đã chạy lệnh kiểm tra baseline bổ sung ngày **25/12/2026** tại thư mục gốc dự án:

```powershell
python scripts/check_data.py --partial
```

### 6.1. Kết quả thực tế

| File | Số lượng | Kết quả |
|---|---:|---|
| `province.geojson` | 1 feature | OK |
| `wards.geojson` | 104 features | OK |
| `roads.geojson` | 85.655 features | OK, có cảnh báo |
| `pois.geojson` | 3.345 features | OK, có cảnh báo |
| `companies.geojson` | 120 features | OK |

- Tổng số lỗi: **0**.
- Tổng số cảnh báo: **83.767**.
- Kết luận của chương trình: **Dữ liệu hợp lệ theo schema.**

### 6.2. Phân tích cảnh báo

| Nhóm cảnh báo | Số lượng | Diễn giải |
|---|---:|---|
| Roads thiếu `name` | 82.285 | Terminal hiển thị 4 trường hợp đầu và 82.281 cảnh báo khác |
| Roads dung lượng file | 1 | File có dung lượng 19,9 MB; script khuyến nghị cân nhắc simplify thêm |
| PoI thiếu `name` | 1.481 | Terminal hiển thị 5 trường hợp đầu và 1.476 cảnh báo khác |
| **Tổng** | **83.767** | **0 lỗi, 83.767 cảnh báo** |

Các cảnh báo trên phản ánh thuộc tính tên chưa đầy đủ và dung lượng file Roads; không đồng nghĩa với việc GeoJSON sai schema. Không tự tạo tên, xóa feature hoặc simplify thêm chỉ để giảm số cảnh báo nếu chưa xác minh dữ liệu nguồn và ảnh hưởng đến hình học.

### 6.3. Log thực tế từ Terminal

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

**Lưu ý:** Đây là kết quả kiểm tra baseline trước buổi dry run, không thay thế kết quả kiểm tra cuối cùng sau buổi dry run ngày 08/01/2027. Cần chạy lại lệnh sau khi rà soát/sửa lỗi (nếu có).

## 7. Số liệu bàn giao P5

Chưa bàn giao số liệu cuối cùng. Cập nhật bảng này sau khi hoàn thành dry run và chạy kiểm tra lần cuối.

| Chỉ tiêu | Số liệu cuối |
|---|---:|
| Roads | Chưa chốt sau dry run |
| PoI | Chưa chốt sau dry run |
| Companies | Chưa chốt sau dry run |
| Geocode coverage | Chưa chốt sau dry run |
| Số lỗi schema sau dry run | Chưa chốt |
| Số cảnh báo sau dry run | Chưa chốt |

- Ngày gửi P5: Chưa thực hiện.
- Nội dung bàn giao: Chưa thực hiện.
- Người nhận xác nhận: Chưa có.

## 8. Việc cần hoàn tất trong buổi dry run ngày 08/01/2027

1. Kiểm tra Roads: số lượng, kiểu hình học, các thuộc tính chính và một số đối tượng đại diện.
2. Kiểm tra PoI: số lượng, category, vị trí và một số đối tượng đại diện.
3. Kiểm tra Companies: coverage, trạng thái geocode, tọa độ và tính nhất quán thông tin.
4. Ghi nhận lỗi cụ thể; chỉ sửa lỗi có căn cứ và lưu lại lý do/thay đổi.
5. Chạy lại `python scripts/check_data.py --partial`, cập nhật log, số lỗi/cảnh báo và số liệu gửi P5.

## 9. Kết luận

Lần kiểm tra baseline ngày 25/12/2026 ghi nhận 85.655 Roads, 3.345 PoI và 120 Companies; `check_data.py --partial` cho kết quả **0 lỗi và 83.767 cảnh báo**, chương trình kết luận dữ liệu hợp lệ theo schema. Cảnh báo tập trung ở `name` rỗng của Roads/PoI và dung lượng Roads 19,9 MB.

Chưa có thay đổi dữ liệu nào được thực hiện và chưa hoàn tất rà soát thủ công của buổi dry run. Vì vậy, kết quả ngày 25/12/2026 chỉ là baseline bổ sung; **T072 vẫn cần được cập nhật sau buổi dry run dự kiến ngày 08/01/2027 và chưa thể kết luận hoàn thành**.
