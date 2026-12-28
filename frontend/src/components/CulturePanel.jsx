import { useMemo, useState } from 'react'
import Icon from './Icon.jsx'
import { CULTURE_CATEGORIES, CULTURE_ITEMS } from '../data/cultureData.js'

const PESTEL_NOTES = [
  ['Du lịch & Mùa vụ', 'Xác định đỉnh lưu lượng khách theo lịch lễ hội & mùa thu hoạch'],
  ['Ẩm thực & OCOP', 'Gợi ý ngách F&B, chế biến sâu, quà biếu & TMĐT nông sản'],
  ['Tâm lý cộng đồng', 'Hiểu thói quen mua sắm chợ phiên, giỗ Tết & niềm tin làng xã'],
  ['Nhân lực & Làng nghề', 'Gắn kết truyền thống hiếu học và tay nghề thủ công bản địa'],
]

export default function CulturePanel({ onLocateOnMap, onOpenMap }) {
  const [activeCat, setActiveCat] = useState('all')

  const counts = useMemo(() => {
    const map = { all: CULTURE_ITEMS.length }
    for (const item of CULTURE_ITEMS) {
      map[item.category] = (map[item.category] || 0) + 1
    }
    return map
  }, [])

  const filtered = useMemo(
    () => (activeCat === 'all' ? CULTURE_ITEMS : CULTURE_ITEMS.filter((i) => i.category === activeCat)),
    [activeCat]
  )

  return (
    <div className="culture-page">
      <div className="culture-shell">
        <div className="culture-hero">
          <p className="lp-section-index">VĂN HÓA – XÃ HỘI · PESTEL MARKET RESEARCH</p>
          <h1>Văn hóa, Di sản &amp; Nhịp sống Hưng Yên</h1>
          <p className="culture-lead">
            Trong nghiên cứu thị trường (khung <strong>PESTEL</strong>), yếu tố <strong>Văn hóa – Xã hội</strong> giúp doanh nghiệp
            hiểu lịch mùa vụ lễ hội, luồng khách du lịch, khẩu vị đặc sản địa phương và thói quen tiêu dùng cộng đồng.
            Bấm <strong>Vị trí</strong> trên bất kỳ địa điểm nào để mở bản đồ, đánh dấu và quét bán kính ngay.
          </p>

          <div className="culture-pestel-bar">
            {PESTEL_NOTES.map(([title, desc]) => (
              <div className="culture-pestel-item" key={title}>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="culture-filter-bar" role="tablist" aria-label="Nhóm văn hóa xã hội">
          {CULTURE_CATEGORIES.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeCat === id}
              className={`culture-cat-btn ${activeCat === id ? 'active' : ''}`}
              onClick={() => setActiveCat(id)}
            >
              <span>{label}</span>
              <small>{counts[id] || 0}</small>
            </button>
          ))}
        </div>

        <div className="culture-grid">
          {filtered.map((item) => (
            <article className="culture-card" key={item.id}>
              <div className="culture-img-wrap">
                <img src={item.image} alt={item.title} loading="lazy" />
                <span className="culture-img-badge">{item.categoryLabel}</span>
              </div>

              <div className="culture-card-body">
                <div className="culture-card-meta">
                  <span className="culture-ward">{item.wardName}</span>
                  <span className="culture-season">{item.season}</span>
                </div>
                <h2>{item.title}</h2>
                <p className="culture-summary">{item.summary}</p>

                <div className="culture-insight">
                  <span>Góc nhìn Market Research</span>
                  <p>{item.marketInsight}</p>
                </div>

                <div className="culture-card-foot">
                  <small className="culture-source">{item.source}</small>
                  {item.coords ? (
                    <button
                      type="button"
                      className="culture-locate-btn"
                      onClick={() => onLocateOnMap(item)}
                    >
                      <Icon name="pois" />
                      <span>Vị trí</span>
                      <Icon name="arrowRight" />
                    </button>
                  ) : (
                    <span className="culture-scope-pill">Phạm vi toàn tỉnh</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="culture-bottom-cta">
          <div>
            <strong>Muốn kết hợp địa điểm văn hóa với dữ liệu dân số, doanh nghiệp &amp; trường học?</strong>
            <p>Mở bản đồ để bật thêm lớp PoI, doanh nghiệp hoặc chạy phân tích bán kính 1–10 km.</p>
          </div>
          <button type="button" className="lp-btn-primary" onClick={() => onOpenMap('map')}>
            <Icon name="map" />
            <span>Mở bản đồ</span>
            <Icon name="arrowRight" />
          </button>
        </div>
      </div>
    </div>
  )
}
