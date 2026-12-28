import { OPPORTUNITY_PRESETS } from '../map/analysis.js'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

const LAYER_SOURCES = {
  province: 'NQ 1666/NQ-UBTVQH15',
  wards: 'NQ 1666 · 2025',
  roads: 'OSM (ODbL 1.0)',
  pois: 'OSM (ODbL 1.0)',
  companies: 'CSDL DN công khai',
}

export default function DocsPanel({ manifest, expanded }) {
  const layers = manifest?.layers ?? []

  return (
    <div className={`docs-panel ${expanded ? 'docs-full-grid' : ''}`}>
      <details className="doc-card" open>
        <summary>Dùng nhanh</summary>
        <div className="quick-rows">
          <div><strong>Bản đồ</strong><span>Mặc định ẩn PoI & DN cho gọn; bật 1 click</span></div>
          <div><strong>Tìm kiếm</strong><span>Gõ không dấu, bay tới & popup</span></div>
          <div><strong>Khám phá</strong><span>Xếp hạng, bán kính, so sánh xã</span></div>
          <div><strong>AI</strong><span>Tách riêng Chiến lược & Hỏi đáp Hưng Yên</span></div>
          <div><strong>Toàn trang</strong><span>Bấm ⤢ để đóng bản đồ, dùng như web thường</span></div>
        </div>
      </details>

      <details className="doc-card" open={expanded}>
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

      <details className="doc-card" open={expanded}>
        <summary>Mô hình AI & công thức điểm cơ hội</summary>
        <ul className="doc-list">
          {Object.values(OPPORTUNITY_PRESETS).map((p) => (
            <li key={p.id}><strong>{p.label}:</strong> {p.shortDesc}.</li>
          ))}
        </ul>
        <ul className="doc-list note">
          <li><strong>AI mặc định:</strong> <code>local_grounded</code> (Python rule-based tính trực tiếp từ dữ liệu thật, không cần API key).</li>
          <li><strong>AI nâng cao (tùy chọn):</strong> tự dùng <code>gemini-2.5-flash</code> nếu cấu hình <code>GEMINI_API_KEY</code> trong <code>backend/.env</code>.</li>
          <li>Vĩ mô 2026: 17.650 DN, 519.396 lao động (TĐTKT 2026 – Cổng TTĐT tỉnh Hưng Yên).</li>
        </ul>
      </details>
    </div>
  )
}
