import { useEffect, useRef, useState } from 'react'
import wemapgl from 'wemap-gl-js'
import 'wemap-gl-js/dist/wemap-gl.css'

const TOKEN = import.meta.env.VITE_WEMAP_TOKEN
const CENTER = (import.meta.env.VITE_MAP_CENTER || '106.0511,20.6464').split(',').map(Number)
const ZOOM = Number(import.meta.env.VITE_MAP_ZOOM || 10)

export const sourceId = id => `src-${id}`
export const layerId = id => `layer-${id}`

const colors = ['#bfdbfe', '#93c5fd', '#60a5fa', '#357dea', '#1d4eb7']
const noDataColor = '#969da7'
const noData = 'Chưa có dữ liệu'
const breaks = { density: [1000, 1300, 1600, 2000], population: [10000, 20000, 30000, 50000] }

function wardColor(metric) {
  if (metric === 'basic') return '#57bdb4'
  const value = ['get', metric]
  return ['case', ['==', ['typeof', value], 'number'],
    ['step', ['number', value], colors[0], ...breaks[metric].flatMap((n, i) => [n, colors[i + 1]])],
    noDataColor]
}

function wardDetails({ name, population, density, population_year }) {
  const content = document.createElement('div')
  const format = (value, unit) => Number.isFinite(value) ? value.toLocaleString('vi-VN') + ' ' + unit : noData
  const title = document.createElement('strong')
  title.textContent = name
  content.append(title)
  for (const [label, value] of [
    ['Dân số', format(population, 'người')],
    ['Mật độ', format(density, 'người/km²')],
    ['Năm', population_year ?? noData],
  ]) {
    const row = document.createElement('div')
    const number = document.createElement('b')
    number.textContent = value
    row.append(label, number)
    content.append(row)
  }
  return content
}

function paintFor(id, metric) {
  switch (id) {
    case 'province': return { 'fill-color': '#193c74', 'fill-opacity': 0.18, 'fill-outline-color': '#193c74' }
    case 'wards': return { 'fill-color': wardColor(metric), 'fill-opacity': 0.72, 'fill-outline-color': '#fff' }
    case 'roads': return { 'line-color': ['case', ['==', ['get', 'is_alley'], true], '#758195', '#ee9c28'], 'line-width': 3 }
    case 'pois': return { 'circle-radius': 6, 'circle-color': ['match', ['get', 'category'], 'health', '#e34863', '#009b7a'], 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' }
    case 'companies': return { 'circle-radius': 7, 'circle-color': '#753ad9', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' }
    default: return {}
  }
}

// Duyệt ngược để giữ thứ tự vẽ trong manifest dù các file tải xong khác lúc.
export function syncLayers(map, layers, geoData, visibleIds, metric, filter) {
  const outline = 'province-outline'
  let before = map.getLayer(outline) ? outline : undefined
  for (const { id, mapLayerType } of [...layers].reverse()) {
    if (!geoData[id]) continue
    const source = sourceId(id)
    const layer = layerId(id)
    if (!map.getSource(source)) map.addSource(source, { type: 'geojson', data: geoData[id] })
    if (!map.getLayer(layer)) {
      map.addLayer({ id: layer, source, type: mapLayerType, paint: paintFor(id, metric) }, before)
    }
    const visibility = visibleIds.has(id) ? 'visible' : 'none'
    map.setLayoutProperty(layer, 'visibility', visibility)
    if (id === 'wards') map.setPaintProperty(layer, 'fill-color', wardColor(metric))
    if (id === 'province') {
      if (!map.getLayer(outline)) {
        map.addLayer({ id: outline, source, type: 'line', layout: { 'line-join': 'round' },
          paint: { 'line-color': '#193c74', 'line-width': 2.5 } })
      }
      map.setLayoutProperty(outline, 'visibility', visibility)
    }
    const key = { pois: 'category', companies: 'sector' }[id]
    if (key) map.setFilter(layer, filter[id] ? ['==', ['get', key], filter[id]] : null)
    before = layer
  }
}

export function removeLayer(map, id) {
  if (id === 'province' && map.getLayer('province-outline')) map.removeLayer('province-outline')
  if (map.getLayer(layerId(id))) map.removeLayer(layerId(id))
  if (map.getSource(sourceId(id))) map.removeSource(sourceId(id))
}

function fit(map, features) {
  if (!map || !features?.length) return
  const bounds = new wemapgl.LngLatBounds()
  function extend(coords) {
    if (typeof coords[0] === 'number') bounds.extend(coords)
    else coords.forEach(extend)
  }
  features.forEach(f => extend(f.geometry.coordinates))
  const { clientWidth, clientHeight } = map.getContainer()
  const padding = Math.min(70, Math.floor(Math.min(clientWidth, clientHeight) * 0.16))
  if (!bounds.isEmpty()) map.fitBounds(bounds, { padding, maxZoom: 16, duration: 0 })
}

export default function MapView({ layers, geoData, visibleIds, metric, filter, target, boundaries, onResetTarget }) {
  const container = useRef(null)
  const [legendOpen, setLegendOpen] = useState(() => window.matchMedia('(min-width: 1100px) and (min-height: 650px)').matches)
  const managed = useRef([])
  const [map, setMap] = useState(null)
  const [plain, setPlain] = useState(boundaries || !TOKEN)
  const [error, setError] = useState('')

  useEffect(() => {
    let instance
    try {
      instance = new wemapgl.Map({
        container: container.current, center: CENTER, zoom: ZOOM, accessToken: TOKEN,
        ...(plain && { style: { version: 8, sources: {}, layers: [
          { id: 'background', type: 'background', paint: { 'background-color': '#edf2f7' } },
        ] } }),
      })
    } catch {
      setError('Không thể khởi tạo bản đồ. Kiểm tra WebGL trên trình duyệt.')
      return
    }
    const ready = () => setMap(instance)
    instance.once('style.load', ready)
    instance.once('load', ready)
    instance.on('error', () => setError('Không tải được một phần bản đồ.'))
    const observer = new ResizeObserver(() => instance.resize())
    observer.observe(container.current)
    return () => {
      observer.disconnect()
      managed.current = []
      instance.remove()
      setMap(null)
    }
  }, [plain, boundaries])

  useEffect(() => {
    if (!map) return
    for (const id of managed.current) {
      if (!geoData[id]) removeLayer(map, id)
    }
    managed.current = Object.keys(geoData)
    const sync = () => syncLayers(map, layers, geoData, visibleIds, metric, filter)
    sync()
    map.on('style.load', sync)
    return () => { map.off('style.load', sync) }
  }, [map, layers, geoData, visibleIds, metric, filter])

  const showWards = !!geoData.wards && visibleIds.has('wards')
  useEffect(() => {
    if (!map || !showWards) return
    const layer = layerId('wards')
    const popup = new wemapgl.Popup({
      offset: 12, className: 'ward-popup', closeButton: false, closeOnClick: false,
    })
    let currentWard
    function hideWard() {
      currentWard = undefined
      popup.remove()
    }
    function showWard(event) {
      const ward = event.features[0]?.properties
      if (!ward?.name || map.isMoving()) return hideWard()
      const id = ward.ward_code ?? ward.name
      popup.setLngLat(event.lngLat)
      if (id !== currentWard) {
        popup.setDOMContent(wardDetails(ward))
        if (currentWard === undefined) popup.addTo(map)
        currentWard = id
      }
    }
    map.on('mousemove', layer, showWard)
    map.on('mouseleave', layer, hideWard)
    map.on('movestart', hideWard)
    return () => {
      map.off('mousemove', layer, showWard)
      map.off('mouseleave', layer, hideWard)
      map.off('movestart', hideWard)
      hideWard()
    }
  }, [map, showWards])

  useEffect(() => { fit(map, geoData.province?.features) }, [map, geoData.province])
  useEffect(() => { if (target) fit(map, [target.feature]) }, [map, target])

  return <>
    <div ref={container} className="map-container" />
    <select className="base" aria-label="Bản đồ nền" value={plain ? 'plain' : 'wemap'}
      onChange={e => { setError(''); setPlain(e.target.value === 'plain') }}>
      <option disabled={!TOKEN} value="wemap">Bản đồ nền · WeMap</option>
      <option value="plain">Nền trơn</option>
    </select>
    {error && <div className="warning" role="alert">{error} {!plain && <button onClick={() => { setError(''); setPlain(true) }}>Dùng nền trơn</button>}</div>}
    <div className="controls">
      <button aria-label="Phóng to" onClick={() => map?.zoomIn()}>+</button>
      <button aria-label="Thu nhỏ" onClick={() => map?.zoomOut()}>−</button>
      <button aria-label="Về toàn tỉnh" onClick={() => {
        onResetTarget()
        fit(map, geoData.province?.features)
      }}>⌖</button>
    </div>
    <details className="legend" open={legendOpen} onToggle={event => setLegendOpen(event.currentTarget.open)}>
      <summary>Chú giải</summary>
      {visibleIds?.size === 0 && <small>Chưa bật lớp bản đồ nào.</small>}
      {showWards && (metric === 'basic' ?
        <div className="key"><i style={{ background: wardColor(metric), borderRadius: 2 }} />{geoData.wards.features.length} xã, phường</div> : <>
        <div className="scale-title">{metric === 'density' ? 'Mật độ dân số' : 'Dân số'}<small>{metric === 'density' ? 'người/km²' : 'người'}</small></div>
        <div className="scale">{colors.map(color => <i key={color} style={{ background: color }} />)}</div>
        <div className="ticks">{breaks[metric].map(n => <span key={n}>{n.toLocaleString('vi-VN')}</span>)}</div>
        <div className="key"><i style={{ background: noDataColor, borderRadius: 2 }} />{noData}</div>
      </>)}
      {layers.filter(l => l.id !== 'wards' && visibleIds.has(l.id) && geoData[l.id]).map(l =>
        <div className="key" key={l.id}><i className={l.id} />{l.name}</div>)}
    </details>
  </>
}
