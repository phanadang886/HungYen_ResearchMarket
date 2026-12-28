import { OPPORTUNITY_PRESETS } from '../map/analysis.js'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

const LAYER_SOURCES = {
  province: 'NQ 1666/NQ-UBTVQH15',
  wards: 'NQ 1666 · 2025',
  roads: 'OSM (ODbL 1.0)',
  pois: 'OSM (ODbL 1.0)',
  companies: 'CSDL DN công khai',
}

export default function DocsPanel({ manifest }) {
  const layers = manifest?.layers ?? []

  return (
    <div className="docs-panel">
      <details className="doc-card" open>
        <summary>Dùng nhanh</summary>
        <div className="quick-rows">
          <div><strong>Bản đồ</strong><span>Bật lớp, đổi màu, lọc nhanh</span></div>
          <div><strong>Tìm kiếm</strong><span>Gõ không dấu, bấm để bay tới</span></div>
          <div><strong>Khám phá</strong><span>Xếp hạng, bán kính, so sánh xã</span></div>
          <div><strong>Thống kê</strong><span>Bấm cột biểu đồ để lọc / định vị</span></div>
        </div>
      </details>

      <details className="doc-card">
        <summary>6 lớp dữ liệu & nguồn</summary>
        <table className="doc-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th style={{ textAlign: 'right' }}>SL</th>
              <th>Nguồn</th>
            </tr>
          </thead>
          <tbody>
            {layers.map((l) => (
              <tr key={l.id}>
                <td>{l.name}</td>
                <td style={{ textAlign: 'right' }}>{l.featureCount != null ? fmt(l.featureCount) : '–'}</td>
                <td>{LAYER_SOURCES[l.id] || 'Dự án'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <details className="doc-card">
        <summary>Công thức điểm cơ hội</summary>
        <ul className="doc-list">
          {Object.values(OPPORTUNITY_PRESETS).map((p) => (
            <li key={p.id}><strong>{p.label}:</strong> {p.shortDesc}.</li>
          ))}
        </ul>
        <ul className="doc-list note">
          <li>PoI/đường từ cộng đồng OSM, có thể thiếu ở nông thôn.</li>
          <li>Một số DN định vị gần đúng theo địa chỉ hành chính.</li>
        </ul>
      </details>
    </div>
  )
}
