# T018 – Rà soát kỹ thuật script geocode & bảo mật API key (P3)

**Ngày rà soát:** 22/12/2026  
**Người rà soát:** P3 – Phan Anh (Backend + tích hợp + giữ token)  
**Phạm vi:** Đánh giá chỉ-đọc các script geocode/probe của P2 trên `origin/develop` (`a603df5`), không sửa chéo file của P2 theo `CONTRIBUTING.md`.

## 1. File được rà soát

- `scripts/geocode_companies.py`
- `scripts/probe_wemap_known_request.py`
- `scripts/probe_wemap_auth.py`

## 2. Điểm đạt yêu cầu trong `scripts/geocode_companies.py`

| Hạng mục | Kết quả | Chi tiết ghi nhận |
|---|---|---|
| Nguồn API key | Đạt | Đọc `WEMAP_API_KEY` từ `backend/.env`, không hard-code key trong mã nguồn |
| Phương thức xác thực v2 | Đạt | Gửi qua query parameter `key` tới `https://apis.wemap.asia/v2/geocode-2/search` (đúng cấu hình đã nhận HTTP 200) |
| Chống lộ key khi redirect | Đạt | Tắt tự động redirect (`allow_redirects=False`), tránh gửi tiếp query `key` sang host khác |
| Che key khi log lỗi | Đạt | Hàm `sanitize_text()` thay giá trị `api_key` và mẫu `key=` / `api_key=` bằng `[REDACTED]` |
| Giới hạn tốc độ & retry | Đạt | Throttle tối thiểu ~2 request/giây; retry lỗi mạng và HTTP 429/5xx với backoff `(1.0, 2.0)` |
| An toàn cache | Đạt | Ghi nguyên tử qua file tạm `.json.tmp` rồi `replace()`; không lưu API key trong cache hay GeoJSON |
| Không coi lỗi tạm thời là thành công | Đạt | Lỗi tạm thời/xác thực không ghi `failed` vào cache |

## 3. Góp ý cải tiến gửi P2 (không sửa chéo file)

1. **`scripts/probe_wemap_known_request.py`:**
   - Đang xác định gốc repo bằng `ROOT = Path.cwd()`, dễ báo không tìm thấy `backend/.env` nếu chạy script từ thư mục con khác. Nên đổi thành `ROOT = Path(__file__).resolve().parents[1]` để thống nhất với `scripts/probe_wemap_auth.py`.
   - Trước khi in `response.text` hoặc thông điệp lỗi JSON, nên che `api_key` (thay bằng `[REDACTED]`) phòng trường hợp server echo lại tham số truy vấn.
2. **`scripts/probe_wemap_auth.py`:**
   - Đang gửi xác thực theo header `Authorization: Bearer <key>` và `X-API-Key: <key>` thay vì query parameter `key` của endpoint v2 thực tế. Nên ghi chú rõ ở docstring là script chẩn đoán cũ (deprecated) để thành viên mới không nhầm cấu hình xác thực.
   - Dòng in lỗi `REQUEST ERROR` đang in `str(exc)` trực tiếp; nên bỏ `str(exc)` hoặc che `key` trước khi in (giống `probe_wemap_known_request.py`).
3. **Lưu ý vận hành & quota trước khi mở rộng lên 100–300 công ty (`T032`):**
   - Kiểm tra lại chế độ `--cached-only` khi chỉ cần dựng lại GeoJSON/CSV để không tốn lượt gọi API lặp lại.
   - Không commit `backend/.env`, `frontend/.env`, `scripts/.env` hoặc bản sao chứa khóa.
   - Theo dõi số lượt request thành công / 429 / 401 trong log; nếu chạm hạn mức hoặc key hết hiệu lực, báo P3 để cấp key dự phòng trước buổi demo.

## 4. Phương án cho dữ liệu lớn (>10 MB)

Hiện tại `data/processed/roads.geojson` nặng **20.876.865 bytes (~19,91 MiB)**, vượt ngưỡng 10 MB. Chi tiết bảng kích thước và thiết kế bật `GZipMiddleware` + `Cache-Control` cho FastAPI được ghi tại [`docs/02-kien-truc-va-cong-nghe.md`](02-kien-truc-va-cong-nghe.md) mục 8.

## 5. Kết luận rà soát

- Không phát hiện API key/token bị ghi cứng trong 3 script đã rà soát.
- `scripts/geocode_companies.py` đáp ứng các nguyên tắc an toàn, cache, rate limit và retry của dự án.
- Còn 2 góp ý nhỏ cho 2 script probe phụ trợ (`probe_wemap_known_request.py`, `probe_wemap_auth.py`) để P2 cân nhắc cập nhật.
