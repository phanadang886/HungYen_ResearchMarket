import { useEffect, useState } from 'react'
import MapView from './components/MapView.jsx'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')

export default function App() {
  const [manifest, setManifest] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch(`${API_BASE_URL}/api/layers`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => {
        if (!cancelled) setManifest(data)
      })
      .catch(() => {
        if (!cancelled) {
          setError(`Chưa kết nối được backend tại ${API_BASE_URL}. Hãy chạy backend theo docs/06-van-hanh-va-trien-khai.md.`)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const layers = manifest?.layers ?? []
  const provinceName = manifest?.province?.name

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="eyebrow">Market Research</p>
          <h1>{provinceName ? `Bản đồ dữ liệu – ${provinceName}` : 'Bản đồ dữ liệu tỉnh'}</h1>
        </div>
        <span className="status-pill">{layers.length ? `${layers.length}/5 lớp dữ liệu` : 'Chưa có dữ liệu'}</span>
      </header>

      <main className="layout">
        <aside className="sidebar">
          <section>
            <h2>Lớp dữ liệu</h2>
            {error && <p className="notice error">{error}</p>}
            {!error && !manifest && <p className="notice">Đang tải danh mục lớp...</p>}
            {manifest && layers.length === 0 && (
              <p className="notice">
                Backend chưa có dữ liệu. Chạy <code>python scripts/build_manifest.py</code> sau khi đặt
                GeoJSON vào <code>data/processed/</code>, hoặc chạy backend với <code>DATA_DIR=data/samples</code>{' '}
                để xem dữ liệu mẫu.
              </p>
            )}
            <ul className="layer-list">
              {layers.map((layer) => (
                <li key={layer.id}>
                  <span>{layer.name}</span>
                  <small>{layer.featureCount} đối tượng</small>
                </li>
              ))}
            </ul>
          </section>

          <section className="hint">
            <h2>Việc tiếp theo</h2>
            <p>
              Nút bật/tắt lớp, bộ lọc, popup và biểu đồ sẽ do Minh Quân (P4) / Tuấn Anh (P5) bổ sung theo{' '}
              <code>Ke_hoach_du_an_Market_Research.xlsx</code>.
            </p>
          </section>
        </aside>

        <section className="map-wrap">
          <MapView />
        </section>
      </main>
    </div>
  )
}