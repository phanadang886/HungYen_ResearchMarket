# T037 – Đối chiếu 30 doanh nghiệp với OpenStreetMap

## Phạm vi và giới hạn
- Đã rà soát các đối tượng/địa danh OSM có thể tra cứu được, gồm điểm dân cư và khu công nghiệp có OSM ID.
- Với một số thôn/địa danh không có đối tượng OSM đủ rõ, dùng danh mục địa danh chính thức làm nguồn bổ trợ; các trường hợp này được ghi rõ trong `review_note`, không gọi là xác minh OSM.
- Khoảng cách là đường chim bay từ tọa độ công ty đến điểm tham chiếu OSM/OSM-derived, không phải khoảng cách đến cổng hoặc nhà máy, và không thay thế phép kiểm tra polygon.
- OSM không có đầy đủ dữ liệu doanh nghiệp. Việc gần một khu công nghiệp/thị trấn/thôn không chứng minh điểm nằm đúng trụ sở hay nhà máy.

## Tổng hợp
- Tổng mẫu: 30 doanh nghiệp.
- Khớp cấp khu vực (`area_consistent`): 10.
- Chỉ khớp gần đúng (`approximate_only`): 18.
- Chưa xác minh được trên OSM (`unverified`): 2.
- Xác minh chính xác cấp doanh nghiệp/nhà máy chỉ bằng OSM: 0/30.

## Danh sách rà soát

| Mã | Doanh nghiệp | Kết quả | Tham chiếu | Khoảng cách (km) |
|---|---|---|---|---:|
| cty_001 | CÔNG TY TNHH NGUYỄN THÀNH HƯNG | area_consistent | Như Quỳnh town · OSM node 369487985 | 0.175 |
| cty_004 | CÔNG TY TNHH VÀNG BẠC HOÀNG ĐỨC ANH | approximate_only | Bần Yên Nhân suburb · OSM node 4772256228 | 1.382 |
| cty_009 | CÔNG TY TNHH HOÀNG BÍCH HƯNG YÊN | approximate_only | OSM way 628326078 – đoạn đường Chùa Đông (theo source URL trong GeoJSON) | — |
| cty_014 | CÔNG TY TNHH DỊCH VỤ THƯƠNG MẠI ANH ĐỨC HƯNG YÊN | approximate_only | Phố Hiến · OSM node 13155709564 | 1.122 |
| cty_017 | CÔNG TY TNHH KOKWANG INDUSTRY VIỆT NAM | area_consistent | KCN Yên Mỹ II · OSM way 736768941 | 0.818 |
| cty_018 | CÔNG TY TNHH DỊCH VỤ CƯỜNG PHÁT | approximate_only | Phụng Công locality | 0.355 |
| cty_021 | CÔNG TY TNHH DỊCH VỤ KỸ THUẬT ÔTÔ AN MINH | unverified | OSM feature not individually matched | — |
| cty_023 | CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ PHÚC KHANG HƯNG YÊN | approximate_only | Phạm Ngũ Lão · OSM node 13155709565 | 0.23 |
| cty_025 | CÔNG TY TNHH MTV DỊCH VỤ VÀ THƯƠNG MẠI NGỌC ÁNH HƯNG YÊN | approximate_only | Cù Tu locality | 1.261 |
| cty_032 | Công ty Cổ phần TPTECH Quốc tế | area_consistent | KCN Yên Mỹ II · OSM way 736768941 | 0.465 |
| cty_040 | Công ty TNHH Dược phẩm Bimex | area_consistent | KCN Yên Mỹ II · OSM way 736768941 | 0.818 |
| cty_115 | Công ty TNHH Công nghệ Raidon | approximate_only | KCN Yên Mỹ II · OSM way 736768941 (tham chiếu cấp KCN) | 0.477 |
| cty_149 | Công ty Cổ phần ADC Plastics – Nhà máy Yên Mỹ II | approximate_only | KCN Yên Mỹ II · OSM way 736768941 (tham chiếu cấp KCN) | 0.818 |
| cty_002 | CÔNG TY TNHH MÔI TRƯỜNG ĐO NA VA | approximate_only | Thôn Hành Lạc · official gazetteer reference | 0.302 |
| cty_003 | DOANH NGHIỆP TƯ NHÂN SẢN XUẤT VÀ DỊCH VỤ THƯƠNG MẠI MAI HÁT | approximate_only | Thôn Hảo / Ông Hảo · official gazetteer reference | 0.509 |
| cty_005 | CÔNG TY TNHH TOÀN CẦU CHIẾN VIỆT | approximate_only | Phố Hiến · OSM node 13155709564 | 1.137 |
| cty_006 | CÔNG TY TNHH DỊCH VỤ BẢO VỆ NHẤT LONG VIỆT NAM | approximate_only | KCN Minh Quang / Đình Xuân Đào context | 1.885 |
| cty_007 | CÔNG TY TNHH XUẤT NHẬP KHẨU TOÀN CẦU HƯNG YÊN | approximate_only | Thôn Đạo Khê · official gazetteer reference | 0.373 |
| cty_008 | CÔNG TY CỔ PHẦN CHĂN NUÔI VÀ CHẾ BIẾN THỰC PHẨM HƯNG YÊN | approximate_only | Thụy Lôi locality | 0.745 |
| cty_010 | CÔNG TY TNHH THƯƠNG MẠI VÀ DỊCH VỤ HƯNG TUYẾT | approximate_only | Thôn Cẩm Bối · official gazetteer reference | 0.103 |
| cty_011 | CÔNG TY TNHH XNK AN CƯỜNG THỊNH | area_consistent | Thụy Lân village · OSM node 4772256243 | 0.227 |
| cty_012 | CÔNG TY CỔ PHẦN HỮU CƠ SEQUOIA | approximate_only | Ecopark · OSM way 161074924 | 1.511 |
| cty_013 | CÔNG TY TNHH TM VÀ DV TÙNG DƯƠNG METAL | area_consistent | Kho ICCI / Nghĩa Lộ · OSM way 1446904633 | 0.375 |
| cty_015 | CÔNG TY TNHH PHÁT TRIỂN NGUỒN NHÂN LỰC THỊNH VƯỢNG | approximate_only | Thôn Hảo / Ông Hảo · official gazetteer reference | 0.605 |
| cty_016 | CÔNG TY TNHH ĐẦU TƯ VÀ TƯ VẤN ĐĂNG KHOA | approximate_only | Yên Mỹ locality | 0.044 |
| cty_033 | Công ty Cổ phần Austrong Group | area_consistent | KCN Phố Nối A · OSM way 1284411573 | 0.437 |
| cty_042 | Công ty Cổ phần Kim Khí Thăng Long | area_consistent | KCN Minh Quang · OSM way 1308941469 | 0.167 |
| cty_049 | Công ty TNHH Văn Minh | area_consistent | KCN Yên Mỹ · OSM way 1308939951 | 0.112 |
| cty_061 | Công ty Cổ phần FSI Việt Nam | unverified | KCN số 05 · OSM object not located | — |
| cty_066 | Công ty TNHH GBM Hưng Yên | area_consistent | KCN Sạch · OSM way 1299254693 | 0.644 |

## Các trường hợp cần chú ý
- **cty_004:** tọa độ cách điểm tham chiếu OSM của Bần Yên Nhân khoảng 1,38 km; chỉ coi là gần khu vực, cần xem lại fallback.
- **cty_023:** tọa độ gần địa danh Phạm Ngũ Lão, nhưng địa chỉ chi tiết là thôn Huệ Lai; cần kiểm tra thêm theo địa chỉ thôn, không kết luận điểm đúng chỉ từ node thị trấn.
- **cty_017, cty_040, cty_149:** cùng dùng một tọa độ fallback cấp xã/phường; không coi là ba vị trí nhà máy đã xác minh độc lập.
- **cty_021 và cty_061:** chưa tìm được đối tượng OSM đủ rõ để xác minh; cần nguồn tọa độ/ranh giới dự án cụ thể.
- **cty_032 và cty_115:** có tài liệu môi trường/ranh giới khu đất làm căn cứ tọa độ; OSM chỉ hỗ trợ đối chiếu bối cảnh khu công nghiệp.
- **cty_115 và cty_149:** chỉ có thể đối chiếu cấp KCN Yên Mỹ II; không có đối tượng OSM riêng xác nhận từng doanh nghiệp.

## Nguồn tham chiếu chính
- https://banqlkcn.hungyen.gov.vn/khu-cong-nghiep-9.html
- https://hieuluat.vn/tai-nguyen/thong-tu-10-2019-tt-btnmt-bo-tai-nguyen-va-moi-truong-2ac07.html
- https://luatvietnam.vn/tai-nguyen/thong-tu-10-2019-tt-btnmt-danh-muc-dia-danh-dan-cu-phuc-vu-viec-lap-ban-do-tinh-hung-yen-175111-d1.html
- https://mapcarta.com/15475244
- https://mapcarta.com/29571130
- https://mapcarta.com/29571162
- https://mapcarta.com/29571180
- https://mapcarta.com/29571200
- https://mapcarta.com/29571418
- https://mapcarta.com/29571626
- https://mapcarta.com/39334062
- https://mapcarta.com/N13155709565
- https://mapcarta.com/W1284411573
- https://mapcarta.com/W1299254693
- https://mapcarta.com/W1308939951
- https://mapcarta.com/W1308941469
- https://mapcarta.com/W1446904633
- https://mapcarta.com/W736768941
- https://mapcarta.com/vi/N13155709564
- https://thuvienphapluat.vn/van-ban/Bat-dong-san/Thong-tu-10-2019-TT-BTNMT-Danh-muc-dia-danh-dan-cu-son-van-thuy-van-kinh-te-xa-hoi-Hung-Yen-418268.aspx
- https://vupc.mae.gov.vn/Data/files/10-2019-tt-btnmt.pdf#page=31
- https://www.openstreetmap.org/way/628326078
