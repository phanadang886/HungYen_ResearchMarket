T042 – GÓI QGIS KIỂM TRA 30 ĐIỂM DOANH NGHIỆP

1) Giải nén toàn bộ thư mục này, không di chuyển riêng file t042.qgz.
2) Mở t042.qgz bằng QGIS. Project dùng đường dẫn dữ liệu tương đối trong data/processed/.
3) Các layer trong project:
   - T042 – 30 điểm kiểm tra: 30 điểm được tô nổi bật.
   - companies: toàn bộ 113 điểm đang được chấp nhận.
   - wards: 104 polygon xã/phường.
   - OpenStreetMap: bản đồ nền trực tuyến, cần internet.
4) Bảng docs/T042_30_diem_kiem_tra.csv chứa tọa độ, nguồn, phương pháp, kết quả point-in-polygon và ghi chú đối chiếu OSM đã có từ T037.
5) Báo cáo ở docs/T042_bao_cao_kiem_tra_du_lieu_doanh_nghiep.md.
6) Chạy lại kiểm tra trong repo gốc: python scripts/check_data.py --partial.

LƯU Ý QUAN TRỌNG
- Phép kiểm tra 30/30 điểm nằm trong polygon ward_code chỉ xác nhận tính nhất quán hành chính, không xác nhận vị trí cổng/nhà máy/trụ sở chính xác.
- Không tự sửa tọa độ approximate khi chưa có nguồn vị trí cụ thể. Hai centroid site-boundary là tâm khu đất tham chiếu, không phải cổng cơ sở.
- Không có tọa độ nào trong companies.geojson được tự ý thay đổi trong gói bàn giao này.
