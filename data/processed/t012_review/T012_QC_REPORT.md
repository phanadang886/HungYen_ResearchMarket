# T012 – Báo cáo chuẩn hóa roads và PoI

- Thời điểm chạy: 2026-12-19T15:17:35
- Thư mục đầu vào: `C:\Users\Dell\HungYen_ResearchMarket\data\processed`
- Ranh giới: `C:\Users\Dell\HungYen_ResearchMarket\data\processed\province.geojson`
- Chế độ: REVIEW – không ghi đè file gốc
- Không simplify hình học trong lần chạy này.
- Đối tượng thiếu tên được giữ lại với `name = ""` theo schema.

### Roads
- kept: 85,655
- missing_name_kept: 82,285

**Road geometry types:**
- LineString: 85,543
- MultiLineString: 112

**Road alley flags:**
- alley_false: 7,142
- alley_true: 78,513

### PoI
- kept: 3,345
- missing_name_kept: 1,481

**PoI categories:**
- education: 241
- food: 239
- government: 176
- health: 165
- other: 1,145
- retail: 822
- tourism: 146
- transport: 411

## File đầu ra
- `C:\Users\Dell\HungYen_ResearchMarket\data\processed\t012_review\roads.geojson` (85,655 features)
- `C:\Users\Dell\HungYen_ResearchMarket\data\processed\t012_review\pois.geojson` (3,345 features)
