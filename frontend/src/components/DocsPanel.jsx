import { OPPORTUNITY_PRESETS } from '../map/analysis.js'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

const LAYER_SOURCES = {
  province: 'NQ 1666/NQ-UBTVQH15',
  wards: 'NQ 1666 · Dân số 2025',
  roads: 'OSM (ODbL 1.0)',
  pois: 'OSM (ODbL 1.0)',
  companies: 'CSDL DN công khai',
}

export default function DocsPanel({ manifest }) {
  const layers = manifest?.layers ?? []

  return (
    <div className="docs-panel">
      <details className="doc-card" open>
        <summary>1. Ba chức năng chính</summary>
        <ul className="doc-list">
          <li><strong>Visualization:</strong> Bản đồ 6 nhóm dữ liệu Hưng Yên (ranh tỉnh, xã/phường, dân số, đường, PoI, DN) trên nền WeMap SDK.</li>
          <li><strong>Search:</strong> Tìm không dấu theo xã/phường, doanh nghiệp, MST, PoI hoặc tên đường.</li>
          <li><strong>Decision Support:</strong> Xếp hạng cơ hội 104 xã, phân tích vùng bán kính và so sánh tối đa 3 địa bàn.</li>
        </ul>
      </details>

      <details className="doc-card" open>
        <summary>2. Dùng nhanh 4 bước</summary>
        <ol className="doc-list steps">
          <li><strong>Bản đồ:</strong> Bật/tắt lớp, đổi thang màu, lọc theo tiện ích / ngành / xã.</li>
          <li><strong>Tìm kiếm:</strong> Gõ tên không dấu ở thanh trên, chọn gợi ý để bay tới & mở popup.</li>
          <li><strong>Khám phá:</strong> Chọn kịch bản, bấm Top 10, vẽ bán kính 1–10 km hoặc so sánh xã.</li>
          <li><strong>Thống kê:</strong> Bấm trực tiếp cột biểu đồ để lọc lớp hoặc định vị xã.</li>
        </ol>
      </details>

      <details className="doc-card" open>
        <summary>3. Lớp dữ liệu & nguồn</summary>
        <table className="doc-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th style={{ textAlign: 'right' }}>Số lượng</th>
              <th>Nguồn</th>
            </tr>
          </thead>
          <tbody>
            {layers.map((l) => (
              <tr key={l.id}>
                <td>{l.name}</td>
                <td style={{ textAlign: 'right' }}>{l.featureCount != null ? fmt(l.featureCount) : '–'}</td>
                <td>{LAYER_SOURCES[l.id] || 'Nguồn dự án'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <details className="doc-card">
        <summary>4. Điểm cơ hội & lưu ý dữ liệu</summary>
        <ul className="doc-list">
          {Object.values(OPPORTUNITY_PRESETS).map((p) => (
            <li key={p.id}><strong>{p.label}:</strong> {p.shortDesc}.</li>
          ))}
        </ul>
        <ul className="doc-list note">
          <li>Dữ liệu PoI/đường lấy từ cộng đồng OpenStreetMap nên có thể chưa đầy đủ ở vùng nông thôn.</li>
          <li>Một số doanh nghiệp được gán tọa độ gần đúng theo địa chỉ hành chính (ghi rõ trong popup).</li>
        </ul>
      </details>
    </div>
  )
}
