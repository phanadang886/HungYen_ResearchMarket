# T077 – Sửa lỗi dữ liệu động và chuẩn bị Q&A

- Người phụ trách: P2 – Viết Cường
- Nhóm/phạm vi: P2 – Data động (Roads, PoI, Companies)
- Ngày theo kế hoạch: Ngày 16 – 11/01/2027
- Ước lượng: 3,5 giờ
- Ưu tiên: P0
- Công việc: T077
- Phụ thuộc: T072
- Đầu vào: `data/processed/roads.geojson`, `data/processed/pois.geojson`, `data/processed/companies.geojson`, kết quả dry run T072 và `docs/07-thuyet-trinh-va-bao-cao.md`
- Đầu ra: Dữ liệu động đã sửa (nếu phát hiện lỗi), kết quả kiểm tra `--partial` và ghi chú 5 câu hỏi – trả lời về dữ liệu động.
- Trạng thái: Chuẩn bị nội dung; chờ kết quả T072 để xác nhận/sửa lỗi và chạy kiểm tra cuối.

## 1. Mục tiêu

1. Xử lý các lỗi dữ liệu động được xác nhận trong dry run T072 (nếu có).
2. Nếu không phát hiện lỗi, ghi rõ đã rà soát và không có lỗi mới cần sửa; không thay đổi dữ liệu chỉ để giảm cảnh báo.
3. Chạy lại `python scripts/check_data.py --partial` sau khi xử lý.
4. Chuẩn bị 5 câu hỏi – trả lời ngắn gọn về Roads, PoI và Companies để phục vụ thuyết trình/báo cáo theo định hướng trong `docs/07-thuyet-trinh-va-bao-cao.md`.

## 2. Căn cứ và snapshot tham chiếu

Tài liệu căn cứ:

- `docs/07-thuyet-trinh-va-bao-cao.md` – phần nguồn/quy trình dữ liệu, nội dung slide Roads & PoI, doanh nghiệp, hạn chế và FAQ.
- `docs/T067_bao_cao_du_lieu_dong.md` – snapshot và các hạn chế đã ghi nhận của dữ liệu động.
- `docs/T072_ghi_chu_dry_run_du_lieu_dong.md` – kết quả dry run cần dùng làm đầu vào trực tiếp cho T077.

Snapshot tham chiếu từ lần kiểm tra ngày 25/12/2026:

| Chỉ tiêu | Giá trị |
|---|---:|
| Roads | 85.655 features |
| PoI | 3.345 features |
| Companies | 120 features |
| Companies approximate | 116 (96,67%) |
| Companies manual | 4 (3,33%) |
| Companies exact | 0 |
| Companies failed | 0 |
| Geocode coverage | 120/120 (100%) |

Đây là số liệu tham chiếu trước dry run T072, không mặc định là số liệu cuối của T077. Cần cập nhật nếu kết quả T072 hoặc dữ liệu sau xử lý thay đổi.

## 3. Kết quả rà soát và xử lý lỗi từ T072

### 3.1. Kết quả T072

| Hạng mục | Kết quả T072 | Việc cần làm trong T077 |
|---|---|---|
| Roads | Chờ kết quả dry run | Đối chiếu lỗi được ghi nhận; sửa khi có căn cứ |
| PoI | Chờ kết quả dry run | Đối chiếu lỗi được ghi nhận; sửa khi có căn cứ |
| Companies | Chờ kết quả dry run | Đối chiếu coverage, tọa độ, trạng thái geocode |
| Schema | Baseline ngày 25/12/2026: 0 lỗi, 83.767 cảnh báo | Chạy lại sau xử lý; ghi kết quả thực tế |

### 3.2. Nhật ký xử lý

| STT | File | Lỗi được xác nhận từ T072 | Cách xử lý | Kết quả kiểm tra lại |
|---|---|---|---|---|
| 1 | `roads.geojson` | Chờ kết quả T072 | Chưa thực hiện | Chưa thực hiện |
| 2 | `pois.geojson` | Chờ kết quả T072 | Chưa thực hiện | Chưa thực hiện |
| 3 | `companies.geojson` | Chờ kết quả T072 | Chưa thực hiện | Chưa thực hiện |

Nếu T072 không phát hiện lỗi mới, cập nhật bảng thành “Không phát hiện lỗi cần sửa theo T072”; giữ nguyên dữ liệu và nêu rõ các cảnh báo tồn tại. Không tự điền tên Roads/PoI hoặc simplify Roads nếu chưa xác minh nguồn và ảnh hưởng.

## 4. Kiểm tra dữ liệu sau xử lý

### 4.1. Lệnh kiểm tra

Chạy tại thư mục gốc repo:

```powershell
python scripts/check_data.py --partial
```

### 4.2. Kết quả baseline đã có ngày 25/12/2026

| File | Số feature | Kết quả |
|---|---:|---|
| `province.geojson` | 1 | OK |
| `wards.geojson` | 104 | OK |
| `roads.geojson` | 85.655 | OK, có cảnh báo |
| `pois.geojson` | 3.345 | OK, có cảnh báo |
| `companies.geojson` | 120 | OK |

- Lỗi: **0**.
- Cảnh báo: **83.767**.
- Kết luận script: **Dữ liệu hợp lệ theo schema.**

Cơ cấu cảnh báo của baseline:

- Roads: 82.285 đối tượng thiếu `name` và 1 cảnh báo dung lượng file 19,9 MB.
- PoI: 1.481 đối tượng thiếu `name`.
- Companies: không có cảnh báo hiển thị trong lần chạy này.

### 4.3. Kết quả chạy lại sau T072 – cần cập nhật

| Chỉ tiêu | Kết quả sau xử lý |
|---|---|
| Ngày chạy | Chưa cập nhật |
| Roads | Chưa cập nhật |
| PoI | Chưa cập nhật |
| Companies | Chưa cập nhật |
| Tổng lỗi | Chưa cập nhật |
| Tổng cảnh báo | Chưa cập nhật |
| Kết luận script | Chưa cập nhật |
| Log/ảnh chụp Terminal | Chưa đính kèm |

Dán log lần chạy sau xử lý vào đây hoặc lưu log có tên rõ ràng trong `docs/`. Không dùng số liệu baseline 25/12/2026 để thay cho kết quả kiểm tra sau T072.

## 5. Năm câu hỏi và trả lời về dữ liệu động (Q&A)

Các câu dưới đây được chuẩn bị theo nội dung nguồn dữ liệu, Roads/PoI, doanh nghiệp, hạn chế và FAQ trong `docs/07-thuyet-trinh-va-bao-cao.md`, đồng thời dùng số liệu tham chiếu từ T067.

**Câu 1. Roads và PoI được lấy từ nguồn nào?**
Roads và PoI được thu thập từ OpenStreetMap (OSM) thông qua Overpass API. Roads dựa trên các đối tượng có tag `highway`; PoI dựa trên các nhóm tag địa điểm liên quan. Độ phủ và mức độ đầy đủ phụ thuộc dữ liệu OSM do cộng đồng đóng góp.

**Câu 2. Vì sao nhiều Roads và PoI bị thiếu tên?**
Vì nhiều đối tượng OSM không có tag `name` hoặc nguồn không cung cấp tên. Script ghi nhận đây là cảnh báo về độ đầy đủ thuộc tính, không phải lỗi schema. Nhóm không tự đặt tên và không xóa đối tượng hợp lệ chỉ để giảm cảnh báo.

**Câu 3. Làm sao biết tọa độ doanh nghiệp đúng? Coverage geocode 100% có nghĩa là chính xác tuyệt đối không?**
Nhóm dùng WeMap Geocoder theo địa chỉ và phân loại kết quả `exact`, `approximate`, `manual`. Snapshot T067 có 120/120 hồ sơ có tọa độ, gồm 116 `approximate`, 4 `manual`, 0 `exact`. Vì vậy, coverage 100% chỉ có nghĩa là hồ sơ có tọa độ, không có nghĩa tọa độ chính xác tuyệt đối.

**Câu 4. Điểm doanh nghiệp khớp polygon xã/phường có chứng minh vị trí chính xác không?**
Không. Đối chiếu polygon chỉ xác nhận tính nhất quán hành chính giữa tọa độ với xã/phường được gán; không xác nhận tọa độ đúng đến số nhà, cổng vào, trụ sở hay vị trí nhà xưởng. Theo kết quả đối chiếu T062 được tổng hợp trong T067, 120/120 điểm khớp polygon xã/phường chứa tọa độ.

**Câu 5. Có thể dùng toàn bộ tọa độ doanh nghiệp để tính khoảng cách chính xác hoặc routing tới cổng nhà máy không?**
Chưa nên. Phần lớn tọa độ đang ở mức `approximate`; dữ liệu có các nhóm tọa độ trùng và một số tọa độ fallback đại diện khu vực/địa danh. Muốn phân tích khoảng cách hoặc routing tới cổng cơ sở cần tọa độ được xác minh ở cấp địa điểm và có nguồn chứng minh.

## 6. Hạn chế cần công bố khi thuyết trình

- OSM có thể thiếu một số ngõ nhỏ hoặc thông tin tên; dữ liệu phản ánh mức độ đóng góp của nguồn tại thời điểm thu thập.
- `name` rỗng là hạn chế về thuộc tính; không suy diễn thành đối tượng không tồn tại.
- Roads baseline có dung lượng 19,9 MB; cần theo dõi hiệu năng và chỉ simplify thêm khi đánh giá được tác động đến hình học.
- Geocode coverage 100% không đồng nghĩa accuracy 100%; phần lớn điểm Companies ở trạng thái `approximate`.
- Các tọa độ doanh nghiệp trùng hoặc fallback có thể đại diện khu vực/địa danh, không mặc nhiên là tọa độ cổng cơ sở.

## 7. Checklist hoàn thành T077

- [ ] Đã đọc kết quả dry run T072 và xác định lỗi cần xử lý.
- [ ] Đã sửa lỗi có căn cứ hoặc ghi rõ không có lỗi mới cần sửa.
- [ ] Đã ghi nhật ký file thay đổi và lý do thay đổi (nếu có).
- [ ] Đã chạy lại `python scripts/check_data.py --partial` sau xử lý.
- [ ] Đã cập nhật số lỗi, cảnh báo và số feature thực tế.
- [x] Đã soạn 5 câu Q&A dữ liệu động từ nội dung `docs/07` và số liệu T067.
- [ ] Đã đối chiếu Q&A với kết quả cuối sau T072.
- [ ] Đã lưu tài liệu và đẩy branch T077 lên remote.

## 8. Kết luận và bàn giao

Tài liệu đã chuẩn bị 5 câu Q&A về Roads, PoI và Companies dựa trên `docs/07` và snapshot T067. Lần kiểm tra baseline ngày 25/12/2026 ghi nhận 0 lỗi, 83.767 cảnh báo và dữ liệu hợp lệ theo schema.

T077 phụ thuộc kết quả dry run T072. Vì buổi dry run dự kiến ngày 08/01/2027 chưa diễn ra tại thời điểm lập bản nháp này, phần xác nhận/sửa lỗi và lần chạy kiểm tra cuối vẫn cần cập nhật sau T072. Chỉ kết luận T077 hoàn thành khi đã xác nhận lỗi từ T072, chạy lại `check_data.py --partial` và đối chiếu 5 câu Q&A với số liệu cuối.

### Tài liệu liên quan

- `docs/07-thuyet-trinh-va-bao-cao.md`
- `docs/T067_bao_cao_du_lieu_dong.md`
- `docs/T072_ghi_chu_dry_run_du_lieu_dong.md`
- `scripts/check_data.py`
