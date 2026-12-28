import { useEffect, useRef, useState } from 'react'
import wemapgl from 'wemap-gl-js'
import 'wemap-gl-js/dist/wemap-gl.css'
import {
  WARD_COLORS,
  NO_DATA_COLOR,
  NO_DATA_LABEL,
  WARD_BREAKS,
  ROAD_COLORS,
  POI_LABELS,
  POI_COLORS,
  COMPANY_COLOR,
  sourceId,
  layerId,
  wardColor,
  buildFeaturePopupData,
  syncLayers,
  removeLayer,
} from '../map/layers.js'

const TOKEN = import.meta.env.VITE_WEMAP_TOKEN
const CENTER = (import.meta.env.VITE_MAP_CENTER || '106.0511,20.6464').split(',').map(Number)
const ZOOM = Number(import.meta.env.VITE_MAP_ZOOM || 10)

export { sourceId, layerId, syncLayers, removeLayer }

const CLICK_PRIORITY = [
  ['companies', 'layer-companies'],
  ['pois', 'layer-pois'],
  ['roads', 'layer-roads'],
  ['wards', 'layer-wards'],
]

function wardDetails({ name, population, density, population_year, source_population }) {
  const content = document.createElement('div')
  const format = (value, unit) => Number.isFinite(value) ? value.toLocaleString('vi-VN') + ' ' + unit : NO_DATA_LABEL
  const title = document.createElement('strong')
  title.textContent = name
  content.append(title)
  for (const [label, value] of [
    ['Dân số', format(population, 'người')],
    ['Mật độ', format(density, 'người/km²')],
    ['Năm', population_year ?? NO_DATA_LABEL],
  ]) {
    const row = document.createElement('div')
    const number = document.createElement('b')
    number.textContent = value
    row.append(label, number)
    content.append(row)
  }
  if (source_population) {
    const src = document.createElement('small')
    src.textContent = `Nguồn: ${source_population}`
    content.append(src)
  }
  return content
}

function renderPopupDOM(data) {
  const wrap = document.createElement('div')
  wrap.className = 'popup-card'

  const badge = document.createElement('span')
  badge.className = 'popup-badge'
  badge.style.background = data.badgeColor
  badge.textContent = data.badge
  wrap.append(badge)

  const title = document.createElement('strong')
  title.className = 'popup-title'
  title.textContent = data.title
  wrap.append(title)

  if (data.rows?.length) {
    const list = document.createElement('div')
    list.className = 'popup-rows'
    for (const [label, value] of data.rows) {
      const row = document.createElement('div')
      const key = document.createElement('span')
      key.textContent = label
      const val = document.createElement('b')
      val.textContent = value
      row.append(key, val)
      list.append(row)
    }
    wrap.append(list)
  }

  const src = document.createElement('div')
  src.className = 'popup-source'
  src.textContent = `Nguồn: ${data.source}`
  wrap.append(src)

  return wrap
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
  const clickPopupRef = useRef(null)
  const activePopupLayerRef = useRef(null)
  const [legendOpen, setLegendOpen] = useState(() => window.matchMedia('(min-width: 1100px) and (min-height: 650px)').matches)
  const managed = useRef([])
  const [map, setMap] = useState(null)
  const [plain, setPlain] = useState(boundaries || !TOKEN)
  const [error, setError] = useState('')

  useEffect(() => {
    let instance
    try {
      instance = new wemapgl.Map({
        container: container.current,
        center: CENTER,
        zoom: ZOOM,
        accessToken: TOKEN,
        ...(plain && {
          style: {
            version: 8,
            sources: {},
            layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#edf2f7' } }],
          },
        }),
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
      if (clickPopupRef.current) {
        clickPopupRef.current.remove()
        clickPopupRef.current = null
      }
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

  // Đóng popup click nếu lớp đang mở bị tắt
  useEffect(() => {
    if (clickPopupRef.current && activePopupLayerRef.current && !visibleIds?.has(activePopupLayerRef.current)) {
      clickPopupRef.current.remove()
      clickPopupRef.current = null
      activePopupLayerRef.current = null
    }
  }, [visibleIds])

  const showWards = !!geoData.wards && visibleIds?.has('wards')
  useEffect(() => {
    if (!map || !showWards) return
    const layer = layerId('wards')
    const popup = new wemapgl.Popup({
      offset: 12,
      className: 'ward-popup',
      closeButton: false,
      closeOnClick: false,
    })
    let currentWard
    function hideWard() {
      currentWard = undefined
      popup.remove()
    }
    function showWard(event) {
      if (clickPopupRef.current?.isOpen()) return hideWard()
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

  // Popup chi tiết khi click đối tượng của mọi lớp đang bật (ưu tiên: companies > pois > roads > wards)
  useEffect(() => {
    if (!map) return
    const visibleQueryLayers = CLICK_PRIORITY
      .filter(([id, lid]) => visibleIds?.has(id) && geoData[id] && map.getLayer(lid))

    function onMapClick(event) {
      const layerIds = visibleQueryLayers.map(([, lid]) => lid).filter(lid => map.getLayer(lid))
      if (!layerIds.length) return
      const hits = map.queryRenderedFeatures(event.point, { layers: layerIds })
      if (!hits.length) {
        if (clickPopupRef.current) {
          clickPopupRef.current.remove()
          clickPopupRef.current = null
          activePopupLayerRef.current = null
        }
        return
      }
      let chosenType = null
      let chosenFeature = null
      for (const [type, lid] of visibleQueryLayers) {
        const found = hits.find(f => f.layer?.id === lid)
        if (found) {
          chosenType = type
          chosenFeature = found
          break
        }
      }
      if (!chosenFeature) return
      const popupData = buildFeaturePopupData(chosenType, chosenFeature.properties)
      if (clickPopupRef.current) clickPopupRef.current.remove()
      const popup = new wemapgl.Popup({
        offset: 12,
        className: 'feature-popup',
        closeButton: true,
        closeOnClick: true,
        maxWidth: '320px',
      })
        .setLngLat(event.lngLat)
        .setDOMContent(renderPopupDOM(popupData))
        .addTo(map)
      popup.on('close', () => {
        if (clickPopupRef.current === popup) {
          clickPopupRef.current = null
          activePopupLayerRef.current = null
        }
      })
      clickPopupRef.current = popup
      activePopupLayerRef.current = chosenType
    }

    function onPointerMove(event) {
      const layerIds = visibleQueryLayers.map(([, lid]) => lid).filter(lid => map.getLayer(lid))
      if (!layerIds.length) {
        map.getCanvas().style.cursor = ''
        return
      }
      const hits = map.queryRenderedFeatures(event.point, { layers: layerIds })
      map.getCanvas().style.cursor = hits.length ? 'pointer' : ''
    }

    map.on('click', onMapClick)
    map.on('mousemove', onPointerMove)
    return () => {
      map.off('click', onMapClick)
      map.off('mousemove', onPointerMove)
      map.getCanvas().style.cursor = ''
    }
  }, [map, geoData, visibleIds])

  useEffect(() => { fit(map, geoData.province?.features) }, [map, geoData.province])
  useEffect(() => { if (target) fit(map, [target.feature]) }, [map, target])

  const showLayer = id => visibleIds?.has(id) && !!geoData[id]

  return <>
    <div ref={container} className="map-container" />
    <select
      id="basemap-select"
      name="basemap"
      className="base"
      aria-label="Bản đồ nền"
      value={plain ? 'plain' : 'wemap'}
      onChange={e => { setError(''); setPlain(e.target.value === 'plain') }}
    >
      <option disabled={!TOKEN} value="wemap">Bản đồ nền · WeMap</option>
      <option value="plain">Nền trơn</option>
    </select>
    {error && <div className="warning" role="alert">{error} {!plain && <button onClick={() => { setError(''); setPlain(true) }}>Dùng nền trơn</button>}</div>}
    <div className="controls">
      <button aria-label="Phóng to" onClick={() => map?.zoomIn()}>+</button>
      <button aria-label="Thu nhỏ" onClick={() => map?.zoomOut()}>−</button>
      <button aria-label="Về toàn tỉnh" title="Về toàn tỉnh" onClick={() => {
        onResetTarget()
        fit(map, geoData.province?.features)
      }}>⌖</button>
    </div>
    <details className="legend" open={legendOpen} onToggle={event => setLegendOpen(event.currentTarget.open)}>
      <summary>Chú giải</summary>
      {visibleIds?.size === 0 && <small>Chưa bật lớp bản đồ nào.</small>}
      {showLayer('province') && (
        <div className="key"><i className="province" />Ranh giới tỉnh</div>
      )}
      {showWards && (metric === 'basic' ? (
        <div className="key"><i style={{ background: wardColor(metric), borderRadius: 2 }} />{geoData.wards.features.length} xã, phường</div>
      ) : (
        <div className="legend-group">
          <div className="scale-title">{metric === 'density' ? 'Mật độ dân số' : 'Dân số'}<small>{metric === 'density' ? 'người/km²' : 'người'}</small></div>
          <div className="scale">{WARD_COLORS.map(color => <i key={color} style={{ background: color }} />)}</div>
          <div className="ticks">{WARD_BREAKS[metric].map(n => <span key={n}>{n.toLocaleString('vi-VN')}</span>)}</div>
          <div className="key"><i style={{ background: NO_DATA_COLOR, borderRadius: 2 }} />{NO_DATA_LABEL}</div>
        </div>
      ))}
      {showLayer('roads') && (
        <div className="legend-group">
          <div className="scale-title">Giao thông</div>
          <div className="key"><i className="road-line" style={{ background: ROAD_COLORS.main }} />Đường chính</div>
          <div className="key"><i className="road-line alley" style={{ background: ROAD_COLORS.alley }} />Ngõ / ngách (zoom ≥ 11.5)</div>
        </div>
      )}
      {showLayer('pois') && (
        <div className="legend-group">
          <div className="scale-title">Điểm tiện ích (PoI)</div>
          <div className="legend-grid">
            {Object.entries(POI_LABELS).map(([cat, label]) => (
              <div className="key" key={cat}><i style={{ background: POI_COLORS[cat] }} />{label}</div>
            ))}
          </div>
        </div>
      )}
      {showLayer('companies') && (
        <div className="key"><i style={{ background: COMPANY_COLOR }} />Doanh nghiệp ({geoData.companies.features.length})</div>
      )}
      <small className="legend-source">Nguồn: NQ 1666/NQ-UBTVQH15, © OpenStreetMap contributors (ODbL 1.0), CSDL doanh nghiệp.</small>
    </details>
  </>
}
