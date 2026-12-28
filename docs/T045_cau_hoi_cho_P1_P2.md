# T045 – Câu hỏi xác nhận dữ liệu cho P1 và P2 (Đã xác nhận cuối)

**Ngày tổng hợp ban đầu:** 27/12/2026 (P5 – Tuấn Anh)  
**Ngày xác nhận chốt cuối:** 28/12/2026 (sau khi merge PR #32 – gói 240 doanh nghiệp & kiểm định lại toàn bộ 5 file GeoJSON)

## 1. Câu hỏi dành cho P1 – Minh Tuấn (`Đã xác nhận`)

1. **Số liệu chính thức tỉnh Hưng Yên:** **104 xã/phường** (gồm **11 phường** và **93 xã**), diện tích **`2.514,81 km²`**, dân số **`3.567.943` người** (`0` xã null), mật độ trung bình **`1.418,8` người/km²**. Đây là **bản chốt cuối** đã qua `check_data.py` (`0 lỗi`).
2. **Nguồn dân số năm 2025:** `sapnhap.bando.com.vn (Nghị quyết số 1666/NQ-UBTVQH15)`. Cần giữ nguyên chú thích năm `2025` và nêu rõ trong phần hạn chế rằng số liệu theo đợt sắp xếp ĐVHC sau 01/7/2025 (chưa cập nhật nếu có nghị quyết chuyển đổi mới trong năm 2026).
3. **Top 10 xã/phường đông dân nhất:** Đã kiểm chứng tự động bằng Python (`frontend/tests/frontend.test.mjs` & `verified_stats.json`) khớp 100% với bảng thống kê 104 xã/phường: dẫn đầu là **Phường Trần Lãm (`92.136` người)** → thứ 10 **Xã Đông Hưng (`49.134` người)**.

## 2. Câu hỏi dành cho P2 – Viết Cường (`Đã xác nhận`)

1. **Bộ dữ liệu doanh nghiệp chính thức:** **Chốt bộ `240 doanh nghiệp`** (snapshot `27/12/2026`, PR #32 đã merge vào `develop`), thay thế snapshot lịch sử 30 và 120 bản ghi.
2. **Số lượng đường & PoI:** Chốt **`85.655` đoạn đường** (`7.142` đường chính, `78.513` ngõ/ngách = `91,7%`; `3.370` có tên, `82.285` chưa đặt tên) và **`3.345` điểm PoI** (`1.864` có tên, `1.481` chưa đặt tên; đủ 8 nhóm chuẩn). Hạn chế: nguồn OSM còn nhiều đoạn đường/ngõ chưa đặt tên và nhóm PoI "Khác" chiếm `1.145/3.345` (`34,2%`).
3. **Phân loại geocode 240 doanh nghiệp:** **`236` `approximate`** (`98,3%`), **`4` `manual`** (`1,7%`), **`0` `exact`**, **`0` `failed`**. Toàn bộ **`240/240` điểm** đã kiểm chứng nằm trong đa giác xã/phường tương ứng (`82/104` xã/phường), `240` `company_id` và `240` `tax_code` duy nhất. Lưu ý độ chính xác tọa độ chỉ xác nhận tính nhất quán hành chính/khu vực, không khẳng định đúng từng số nhà/cổng nhà máy.
4. **Tính ổn định khi demo:** Đã ổn định hoàn toàn sau PR #33 (`26343aa`): popup click đủ 5 lớp, lọc PoI đủ 8 nhãn tiếng Việt, tối ưu zoom giảm rối đường/PoI, chú giải đầy đủ và có sẵn nút **"Nền trơn"** offline nếu rớt mạng hoặc lỗi token WeMap.

## 3. Trạng thái xác nhận

| Người | Nội dung | Trạng thái |
|---|---|---|
| P1 – Minh Tuấn | Số liệu nền (`104` xã/phường, `2.514,81 km²`, `3.567.943` người), nguồn NQ 1666 | **Đã xác nhận (28/12/2026)** |
| P2 – Viết Cường | `85.655` roads, `3.345` PoIs, **`240` companies** (`236` approximate, `4` manual, `0` failed) | **Đã xác nhận (28/12/2026)** |
