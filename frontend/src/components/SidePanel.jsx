import { useState } from 'react'
import Icon from './Icon.jsx'
import { TopPopulationChart, CompanySectorChart, PoiCategoryChart } from './Charts.jsx'
import { POI_LABELS } from '../map/layers.js'

const filters = [
  ['pois', 'category', 'Loại tiện ích', 'Tất cả tiện ích'],
  ['companies', 'sector', 'Ngành nghề', 'Tất cả ngành nghề'],
]

function total(layers) {
  return layers.reduce((sum, layer) => sum + (layer.featureCount ?? 0), 0).toLocaleString('vi-VN')
}

export default function SidePanel({
  collapsed, wide, onToggleWide, samples, manifest, geoData, loading, errors, retry,
  visibleIds, toggleLayer, metric, setMetric, filter, setFilter,
}) {
  const [stats, setStats] = useState(false)
  const layers = manifest?.layers ?? []
  const isActive = id => visibleIds?.has(id) && !!geoData[id]
  const activeLayers = layers.filter(({ id }) => isActive(id))

  return (
    <aside aria-label="Bảng điều khiển lớp dữ liệu" hidden={collapsed}>
      <nav>
        <button aria-pressed={!stats} onClick={() => setStats(false)}><Icon name="layers" />Lớp dữ liệu</button>
        <button aria-pressed={stats} onClick={() => setStats(true)}><Icon name="stats" />Thống kê</button>
      </nav>
      <div className="heading">
        <h2>{stats ? 'Số đối tượng' : 'Lớp bản đồ'}</h2>
        <div className="heading-actions">
          {!stats && !!layers.length && <small>{activeLayers.length}/{layers.length} đang bật</small>}
          {onToggleWide && (
            <button
              type="button"
              className="panel-width-btn"
              aria-label={wide ? 'Thu hẹp bảng' : 'Mở rộng bảng'}
              aria-pressed={wide}
              title={wide ? 'Thu hẹp bảng điều khiển' : 'Mở rộng bảng điều khiển'}
              onClick={onToggleWide}
            >
              {wide ? '⤡' : '⤢'}
            </button>
          )}
        </div>
      </div>
      {loading && <p role="status">Đang tải {manifest ? 'dữ liệu bản đồ' : 'danh mục lớp'}…</p>}
      {!!Object.keys(errors).length && <p role="alert">Không tải được {Object.values(errors).join(', ')}. <button onClick={retry}>Thử lại</button></p>}
      {manifest && !layers.length && <p>Danh mục chưa có lớp dữ liệu. <button onClick={retry}>Tải lại</button></p>}
      {layers.map(({ id, name, featureCount }) => (
        <div className="layer" key={id}>
          <div className="row">
            <span className={'icon ' + id}><Icon name={id} /></span>
            <span title={featureCount == null ? undefined : featureCount + ' đối tượng'}>{name}
              {samples && !stats && id === 'wards' && <small className="layer-note">{featureCount} xã/phường · 2025</small>}
            </span>
            {stats ? <strong>{featureCount?.toLocaleString('vi-VN') ?? '–'}</strong> : (
              <input
                id={`layer-toggle-${id}`}
                name={`layer-toggle-${id}`}
                type="checkbox"
                role="switch"
                aria-label={name}
                disabled={!geoData[id]}
                checked={isActive(id)}
                onChange={() => toggleLayer(id)}
              />
            )}
          </div>
          {!stats && id === 'wards' && (
            <select
              id="wards-metric-select"
              name="wards-metric"
              aria-label="Tô màu theo"
              value={metric}
              onChange={e => setMetric(e.target.value)}
            >
              <option value="basic">Màu cơ bản</option>
              <option value="density">Mật độ dân số</option>
              <option value="population">Dân số</option>
            </select>
          )}
        </div>
      ))}
      {!stats && filters.some(([id]) => geoData[id]) && <section>
        <h3><Icon name="filter" />Bộ lọc</h3>
        {filters.map(([id, key, title, all]) => geoData[id] && (
          <label key={id} htmlFor={`filter-${id}`}>{title}
            <select
              id={`filter-${id}`}
              name={`filter-${id}`}
              value={filter[id] || ''}
              onChange={e => setFilter({ ...filter, [id]: e.target.value })}
            >
              <option value="">{all}</option>
              {[...new Set(geoData[id].features.map(f => f.properties?.[key]).filter(Boolean))]
                .sort((a, b) => (id === 'pois' ? (POI_LABELS[a] || a) : a).localeCompare(id === 'pois' ? (POI_LABELS[b] || b) : b, 'vi'))
                .map(value => (
                  <option key={value} value={value}>{id === 'pois' ? (POI_LABELS[value] || value) : value}</option>
                ))}
            </select>
          </label>
        ))}
        <button className="reset" onClick={() => setFilter({})}><Icon name="reset" />Đặt lại bộ lọc</button>
      </section>}
      {stats && !!layers.length && <section>
        <div className="row">Tổng số đối tượng<strong>{total(layers)}</strong></div>
        <div className="row">Thuộc các lớp đang bật<strong>{total(activeLayers)}</strong></div>
      </section>}
      {stats && !!layers.length && <TopPopulationChart wardsGeojson={geoData.wards} />}
      {stats && !!layers.length && <CompanySectorChart companiesGeo={geoData.companies} />}
      {stats && !!layers.length && <PoiCategoryChart poisGeo={geoData.pois} />}
      {manifest && <footer>{manifest.province?.name} · {layers.length} lớp dữ liệu
        {samples && <p>Đường, điểm tiện ích và doanh nghiệp chỉ dùng để minh họa.</p>}
      </footer>}
    </aside>
  )
}
