import { useEffect, useState } from 'react'
import MapView from './components/MapView.jsx'
import Icon from './components/Icon.jsx'
import SidePanel from './components/SidePanel.jsx'

const samples = import.meta.env.MODE === 'samples'
const preview = new URLSearchParams(window.location.search).get('preview')
const boundaries = preview === 'boundaries' || preview === 'm1'
const previewLabel = preview === 'm1' ? 'Demo M1 · Dân số' : 'Xem trước · Địa giới'
const base = samples ? '' : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

async function fetchJson(path, signal) {
  const response = await fetch(base + path, { signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export function useLayers() {
  const [attempt, setAttempt] = useState(0)
  const [manifest, setManifest] = useState(null)
  const [visibleIds, setVisibleIds] = useState(null)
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
        const layers = boundaries ? catalog.layers.filter(l => ['province', 'wards'].includes(l.id)) : catalog.layers
        setManifest({ ...catalog, layers })
        setVisibleIds(current => current ?? new Set(layers.map(layer => layer.id)))
        await Promise.all(layers.map(async ({ id, url, name }) => {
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

  function toggleLayer(id) {
    setVisibleIds(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  return { manifest, geoData, visibleIds, toggleLayer, loading, errors, retry: () => setAttempt(n => n + 1) }
}

export default function App() {
  const { manifest, geoData, visibleIds, toggleLayer, loading, errors, retry } = useLayers()
  const [metric, setMetric] = useState(preview === 'boundaries' ? 'basic' : 'density')
  const [filter, setFilter] = useState({})
  const [collapsed, setCollapsed] = useState(false)
  const [wide, setWide] = useState(false)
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
          <input
            id="map-search-input"
            name="map-search"
            type="search"
            aria-label="Tìm trên bản đồ"
            placeholder="Tìm xã, phường hoặc địa điểm…"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === 'Escape') setQuery('') }}
          />
          {query.trim() && <div className="results">
            {results.map((f, index) => <button key={index} onClick={() => {
              setQuery('')
              setTarget({ feature: f })
            }}>{f.properties.name}</button>)}
            {!results.length && <p>Không có kết quả</p>}
          </div>}
        </div>
        <span className="dataset">{boundaries ? previewLabel : samples ? 'Hưng Yên · Demo' : manifest?.province?.name}</span>
        <button className="help" onClick={() => document.getElementById('help').showModal()}><Icon name="help" /> Hướng dẫn</button>
        <dialog id="help"><h2>Hướng dẫn</h2>
          <p>Bật hoặc tắt từng lớp ở bảng bên trái. Chọn mật độ hoặc dân số để đổi thang màu; bấm vào xã/phường, đường, PoI hoặc doanh nghiệp để xem chi tiết.</p>
          <p>Tìm tên địa điểm để phóng to. Bấm ⌖ để xem lại toàn tỉnh. Dùng nút ⤢ để mở rộng bảng thống kê trên máy tính.</p>
          <form method="dialog"><button>Đóng</button></form>
        </dialog>
      </header>
      <main className={`${collapsed ? 'collapsed' : ''} ${wide ? 'wide' : ''}`.trim()}>
        <SidePanel
          collapsed={collapsed}
          wide={wide}
          onToggleWide={() => setWide(v => !v)}
          samples={samples}
          {...{ manifest, geoData, loading, errors, retry }}
          {...{ visibleIds, toggleLayer, metric, setMetric, filter, setFilter }}
        />
        <div className="map-wrap">
          <button className="collapse" aria-label={collapsed ? 'Mở bảng lớp' : 'Thu gọn bảng lớp'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? '›' : '‹'}</button>
          <MapView {...{ layers, geoData, visibleIds, metric, filter, target, boundaries }}
            onResetTarget={() => setTarget(null)} />
        </div>
      </main>
    </div>
  )
}
