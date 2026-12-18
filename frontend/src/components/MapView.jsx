import { useEffect, useRef } from 'react'
import wemapgl from 'wemap-gl-js'
import 'wemap-gl-js/dist/wemap-gl.css'

const TOKEN = import.meta.env.VITE_WEMAP_TOKEN
const CENTER = (import.meta.env.VITE_MAP_CENTER || '106.0511,20.6464')
  .split(',')
  .map((value) => Number(value.trim()))
const ZOOM = Number(import.meta.env.VITE_MAP_ZOOM || 10)

export default function MapView() {
  const containerRef = useRef(null)
  const mapRef = useRef(null)

  useEffect(() => {
    if (!TOKEN || !containerRef.current) return undefined

    mapRef.current = new wemapgl.Map({
      accessToken: TOKEN,
      container: containerRef.current,
      center: CENTER,
      zoom: ZOOM,
    })

    return () => {
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  if (!TOKEN) {
    return (
      <div className="map-placeholder">
        <h2>Chưa có VITE_WEMAP_TOKEN</h2>
        <p>
          Sao chép <code>frontend/.env.example</code> thành <code>frontend/.env</code>, rồi điền token do P3 (Phan Anh) cấp.
          Khởi động lại <code>npm run dev</code> sau khi điền token.
        </p>
        <p className="muted">Bản đồ sẽ hiển thị tại đây khi có token hợp lệ.</p>
      </div>
    )
  }

  return <div id="map-container" ref={containerRef} className="map-container" />
}