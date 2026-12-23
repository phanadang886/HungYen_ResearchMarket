import { useEffect, useState } from 'react'
import MapView from './components/MapView.jsx'

const samples = import.meta.env.MODE === 'samples'
const base = samples ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

async function fetchJson(path, signal) {
  const response = await fetch(base + path, { signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export function useLayers() {
  const [attempt, setAttempt] = useState(0)
  const [manifest, setManifest] = useState(null)
  const [geoData, setGeoData] = useState({})
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      setLoading(true)
      setErrors({})
      setManifest(null)
      setGeoData({})
      try {
        const catalog = await fetchJson('/api/layers', signal)
        if (!Array.isArray(catalog?.layers)) throw new Error('Danh mục không hợp lệ')
        if (signal.aborted) return
        setManifest(catalog)
        await Promise.all(catalog.layers.map(async ({ id, url, name }) => {
          try {
            const data = await fetchJson(url, signal)
            if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
              throw new Error('GeoJSON không hợp lệ')
            }
            if (!signal.aborted) setGeoData(prev => ({ ...prev, [id]: data }))
          } catch {
            if (!signal.aborted) setErrors(prev => ({ ...prev, [id]: name }))
          }
        }))
      } catch {
        if (!signal.aborted) setErrors({ manifest: 'danh mục lớp' })
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])

  return { manifest, geoData, loading, errors, retry: () => setAttempt(n => n + 1) }
}

const icons = {
  province: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
  wards: 'M3 21v-2a6 6 0 0112 0v2 M13 7a4 4 0 11-8 0 4 4 0 018 0 M16 4a4 4 0 010 7m1 3q4 1 4 7',
  roads: 'M7 3L2 21M17 3l5 18M12 3v4m0 4v3m0 4v3',
  pois: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1116 0 M15 10a3 3 0 11-6 0 3 3 0 016 0',
  companies: 'M2 21h20M4 21V3h11v18m0-12h5v12M8 7h3m-3 4h3m-3 4h3',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  stats: 'M3 3v18h18M8 16V9m5 7V4m5 12v-5',
  filter: 'M2 8h5m4 0h11M2 16h11m4 0h5M11 8a2 2 0 11-4 0 2 2 0 014 0m6 8a2 2 0 11-4 0 2 2 0 014 0',
  search: 'M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6',
  reset: 'M3 4v6h6M3 10a9 9 0 112 8',
  help: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 0c0 2-3 2-3 5m0 3h.01',
}

function Icon({ name }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name] || icons.layers} /></svg>
}

const filters = [
  ['pois', 'category', 'Loại tiện ích', 'Tất cả tiện ích'],
  ['companies', 'sector', 'Ngành nghề', 'Tất cả ngành nghề'],
]
const labels = { education: 'Giáo dục', health: 'Y tế' }

export default function App() {
  const { manifest, geoData, loading, errors, retry } = useLayers()
  const [visible, setVisible] = useState({})
  const [metric, setMetric] = useState('density')
  const [filter, setFilter] = useState({})
  const [stats, setStats] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState(null)
  const layers = manifest?.layers ?? []
  const count = layers.filter(({ id }) => visible[id] !== false && geoData[id]).length
  const results = query.trim() ? Object.values(geoData).flatMap(data => data.features)
    .filter(f => f.properties?.name?.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8) : []

  return (
    <div className="app">
      <header>
        <div className="brand"><span><Icon name="province" /></span>
          <div><h1>Hưng Yên</h1><small>MARKET RESEARCH</small></div>
        </div>
        <div className="search">
          <Icon name="search" />
          <input type="search" aria-label="Tìm trên bản đồ" placeholder="Tìm xã, phường hoặc địa điểm…"
            value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === 'Escape') setQuery('') }} />
          {query.trim() && <div className="results">
            {results.map((f, index) => <button key={index} onClick={() => {
              setQuery('')
              setTarget({ feature: f })
            }}>{f.properties.name}</button>)}
            {!results.length && <p>Không có kết quả</p>}
          </div>}
        </div>
        <span className="dataset">{samples ? 'Hưng Yên · Demo' : manifest?.province?.name}</span>
        <button className="help" onClick={() => document.getElementById('help').showModal()}><Icon name="help" /> Hướng dẫn</button>
        <dialog id="help"><h2>Hướng dẫn</h2><p>Bật hoặc tắt từng lớp ở bảng bên trái. Tìm tên địa điểm để đưa bản đồ đến vị trí đó. Dùng nút định vị để xem lại toàn tỉnh.</p><form method="dialog"><button>Đóng</button></form></dialog>
      </header>
      <main className={collapsed ? 'collapsed' : ''}>
        <aside hidden={collapsed}>
          <nav>
            <button aria-pressed={!stats} onClick={() => setStats(false)}><Icon name="layers" />Lớp dữ liệu</button>
            <button aria-pressed={stats} onClick={() => setStats(true)}><Icon name="stats" />Thống kê</button>
          </nav>
          <div className="heading"><h2>{stats ? 'Số đối tượng' : 'Lớp bản đồ'}</h2>
            {!stats && !!layers.length && <small>{count}/{layers.length} đang bật</small>}
          </div>
          {loading && <p role="status">Đang tải {manifest ? 'dữ liệu bản đồ' : 'danh mục lớp'}…</p>}
          {!!Object.keys(errors).length && <p role="alert">Không tải được {Object.values(errors).join(', ')}. <button onClick={retry}>Thử lại</button></p>}
          {manifest && !layers.length && <p>Danh mục chưa có lớp dữ liệu. <button onClick={retry}>Tải lại</button></p>}
          {layers.map(({ id, name, featureCount }) => (
            <div className="layer" key={id}>
              <div className="row">
                <span className={'icon ' + id}><Icon name={id} /></span>
                <span title={featureCount + ' đối tượng'}>{name}
                  {samples && !stats && id === 'wards' && <small className="layer-note">{featureCount} xã/phường · 2025</small>}
                </span>
                {stats ? <strong>{featureCount.toLocaleString('vi-VN')}</strong> :
                  <input type="checkbox" role="switch" aria-label={name} disabled={!geoData[id]}
                    checked={visible[id] !== false && !!geoData[id]}
                    onChange={event => setVisible({ ...visible, [id]: event.target.checked })} />}
              </div>
              {!stats && id === 'wards' && <select aria-label="Tô màu theo" value={metric} onChange={e => setMetric(e.target.value)}>
                <option value="density">Mật độ dân số</option><option value="population">Dân số</option>
              </select>}
            </div>
          ))}
          {!stats && !!layers.length && <section>
            <h3><Icon name="filter" />Bộ lọc</h3>
            {filters.map(([id, key, title, all]) => geoData[id] && (
              <label key={id}>{title}
                <select value={filter[id] || ''} onChange={e => setFilter({ ...filter, [id]: e.target.value })}>
                  <option value="">{all}</option>
                  {[...new Set(geoData[id].features.map(f => f.properties?.[key]).filter(Boolean))].map(value =>
                    <option key={value} value={value}>{labels[value] || value}</option>)}
                </select>
              </label>
            ))}
            <button className="reset" onClick={() => setFilter({})}><Icon name="reset" />Đặt lại bộ lọc</button>
          </section>}
          {manifest && <footer>{manifest.province?.name} · {layers.length} lớp dữ liệu
            {samples && <p>Đường, điểm tiện ích và doanh nghiệp chỉ dùng để minh họa.</p>}
          </footer>}
        </aside>
        <div className="map-wrap">
          <button className="collapse" aria-label={collapsed ? 'Mở bảng lớp' : 'Thu gọn bảng lớp'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? '›' : '‹'}</button>
          <MapView {...{ layers, geoData, visible, metric, filter, target }} />
        </div>
      </main>
    </div>
  )
}
