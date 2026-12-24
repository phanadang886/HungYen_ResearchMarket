import { useEffect, useState } from 'react'
import MapView from './components/MapView.jsx'
import Icon from './components/Icon.jsx'
import SidePanel from './components/SidePanel.jsx'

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

export default function App() {
  const { manifest, geoData, loading, errors, retry } = useLayers()
  const [visible, setVisible] = useState({})
  const [metric, setMetric] = useState('density')
  const [filter, setFilter] = useState({})
  const [collapsed, setCollapsed] = useState(false)
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState(null)
  const layers = manifest?.layers ?? []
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
        <SidePanel
          collapsed={collapsed}
          samples={samples}
          {...{ manifest, geoData, loading, errors, retry }}
          {...{ visible, setVisible, metric, setMetric, filter, setFilter }}
        />
        <div className="map-wrap">
          <button className="collapse" aria-label={collapsed ? 'Mở bảng lớp' : 'Thu gọn bảng lớp'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? '›' : '‹'}</button>
          <MapView {...{ layers, geoData, visible, metric, filter, target }} />
        </div>
      </main>
    </div>
  )
}
