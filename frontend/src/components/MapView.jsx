import { useEffect, useRef, useState } from 'react'
import wemapgl from 'wemap-gl-js'
import 'wemap-gl-js/dist/wemap-gl.css'
import {
  WARD_COLORS,
  OPPORTUNITY_COLORS,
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
import { getFeatureCenter } from '../map/analysis.js'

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
  const format = (value, unit) => (Number.isFinite(value) ? `${value.toLocaleString('vi-VN')} ${unit}` : NO_DATA_LABEL)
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

function renderPopupDOM(data, actions = []) {
  const wrap = document.createElement('div')
  wrap.className = 'popup-card'

  if (data.image) {
    const img = document.createElement('img')
    img.src = data.image
    img.alt = data.title || ''
    img.className = 'popup-thumb'
    wrap.append(img)
  }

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

  if (actions.length) {
    const actRow = document.createElement('div')
    actRow.className = 'popup-actions'
    for (const act of actions) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `popup-action-btn ${act.active ? 'active' : ''}`
      btn.disabled = !!act.disabled
      btn.textContent = act.label
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        act.onClick()
      })
      actRow.append(btn)
    }
    wrap.append(actRow)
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
  features.forEach((f) => { if (f?.geometry?.coordinates) extend(f.geometry.coordinates) })
  const { clientWidth, clientHeight } = map.getContainer()
  const padding = Math.min(72, Math.floor(Math.min(clientWidth, clientHeight) * 0.16))
  if (!bounds.isEmpty()) map.fitBounds(bounds, { padding, maxZoom: 16, duration: 350 })
}

function ensureHighlightLayers(map, feature) {
  const empty = { type: 'FeatureCollection', features: [] }
  const data = feature?.geometry ? { type: 'FeatureCollection', features: [feature] } : empty
  if (!map.getSource('src-highlight')) {
    map.addSource('src-highlight', { type: 'geojson', data })
  } else {
    map.getSource('src-highlight').setData(data)
  }
  if (!map.getLayer('layer-highlight-fill')) {
    map.addLayer({
      id: 'layer-highlight-fill',
      source: 'src-highlight',
      type: 'fill',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: { 'fill-color': '#245de9', 'fill-opacity': 0.14 },
    })
  }
  if (!map.getLayer('layer-highlight-line')) {
    map.addLayer({
      id: 'layer-highlight-line',
      source: 'src-highlight',
      type: 'line',
      filter: ['in', ['geometry-type'], ['literal', ['Polygon', 'LineString']]],
      paint: { 'line-color': '#1d4ed8', 'line-width': 3.5 },
    })
  }
  if (!map.getLayer('layer-highlight-point')) {
    map.addLayer({
      id: 'layer-highlight-point',
      source: 'src-highlight',
      type: 'circle',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 13,
        'circle-color': '#b9311e',
        'circle-opacity': 0.22,
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#b9311e',
      },
    })
  }
  if (!map.getLayer('layer-highlight-point-core')) {
    map.addLayer({
      id: 'layer-highlight-point-core',
      source: 'src-highlight',
      type: 'circle',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 6,
        'circle-color': '#b9311e',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff',
      },
    })
  }
}

function ensureRadiusLayers(map, radiusAnalysis) {
  const empty = { type: 'FeatureCollection', features: [] }
  const data = radiusAnalysis?.circleFeature
    ? {
        type: 'FeatureCollection',
        features: [
          radiusAnalysis.circleFeature,
          { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: radiusAnalysis.center } },
        ],
      }
    : empty
  if (!map.getSource('src-radius')) {
    map.addSource('src-radius', { type: 'geojson', data })
  } else {
    map.getSource('src-radius').setData(data)
  }
  if (!map.getLayer('layer-radius-fill')) {
    map.addLayer({
      id: 'layer-radius-fill',
      source: 'src-radius',
      type: 'fill',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: { 'fill-color': '#0ea5e9', 'fill-opacity': 0.14 },
    })
  }
  if (!map.getLayer('layer-radius-line')) {
    map.addLayer({
      id: 'layer-radius-line',
      source: 'src-radius',
      type: 'line',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: { 'line-color': '#0284c7', 'line-width': 2.5, 'line-dasharray': [3, 2] },
    })
  }
  if (!map.getLayer('layer-radius-center')) {
    map.addLayer({
      id: 'layer-radius-center',
      source: 'src-radius',
      type: 'circle',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 6,
        'circle-color': '#0284c7',
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff',
      },
    })
  }
}

function setMapCursor(mapInst, cursor) {
  try {
    const canvas = mapInst?.getCanvas?.()
    if (canvas?.style) canvas.style.cursor = cursor
  } catch {
    // Map already torn down during unmount
  }
}

export default function MapView({
  layers,
  geoData,
  visibleIds,
  metric,
  filter,
  opportunityScores,
  wardSummaryByCode,
  target,
  selectedFeature,
  radiusAnalysis,
  pickMode,
  onCancelPick,
  onPickPoint,
  onSelectFeature,
  onStartRadiusAt,
  onToggleCompareWard,
  compareWardCodes = [],
  activePoiFilter = '',
  onQuickFilterPoi,
  boundaries,
  onConsumeTarget,
  onResetTarget,
}) {
  const container = useRef(null)
  const clickPopupRef = useRef(null)
  const activePopupLayerRef = useRef(null)
  const [legendOpen, setLegendOpen] = useState(() => window.matchMedia('(min-width: 1440px) and (min-height: 760px)').matches)
  const managed = useRef([])
  const [map, setMap] = useState(null)
  const plain = !TOKEN
  const [error, setError] = useState('')

  const callbacksRef = useRef({ onStartRadiusAt, onToggleCompareWard, compareWardCodes, onPickPoint, onSelectFeature, onResetTarget, onConsumeTarget, wardSummaryByCode })
  callbacksRef.current = { onStartRadiusAt, onToggleCompareWard, compareWardCodes, onPickPoint, onSelectFeature, onResetTarget, onConsumeTarget, wardSummaryByCode }

  function buildActions(type, feature, lngLat) {
    const acts = []
    const center = lngLat ? [lngLat.lng, lngLat.lat] : getFeatureCenter(feature)
    if (center && callbacksRef.current.onStartRadiusAt) {
      acts.push({
        label: 'Phân tích bán kính',
        onClick: () => callbacksRef.current.onStartRadiusAt(center),
      })
    }
    if (type === 'wards' && feature?.properties?.ward_code && callbacksRef.current.onToggleCompareWard) {
      const code = String(feature.properties.ward_code)
      const inList = callbacksRef.current.compareWardCodes.includes(code)
      acts.push({
        label: inList ? '✓ Đang so sánh' : '+ So sánh',
        active: inList,
        disabled: !inList && callbacksRef.current.compareWardCodes.length >= 3,
        onClick: () => callbacksRef.current.onToggleCompareWard(code),
      })
    }
    return acts
  }

  function openFeaturePopup(mapInst, type, feature, lngLat) {
    const coords = lngLat ?? (() => {
      const c = getFeatureCenter(feature)
      return c ? { lng: c[0], lat: c[1] } : null
    })()
    if (!coords) return
    const wardStats = type === 'wards'
      ? (callbacksRef.current.wardSummaryByCode?.[String(feature?.properties?.ward_code)] ?? null)
      : null
    const popupData = buildFeaturePopupData(type, feature.properties, wardStats)
    const actions = buildActions(type, feature, coords)
    if (clickPopupRef.current) {
      const prev = clickPopupRef.current
      clickPopupRef.current = null
      activePopupLayerRef.current = null
      prev.remove()
    }
    const popup = new wemapgl.Popup({
      offset: 12,
      className: 'feature-popup',
      closeButton: true,
      closeOnClick: true,
      maxWidth: '330px',
    })
      .setLngLat(coords)
      .setDOMContent(renderPopupDOM(popupData, actions))
      .addTo(mapInst)
    popup.on('close', () => {
      if (clickPopupRef.current === popup) {
        clickPopupRef.current = null
        activePopupLayerRef.current = null
        callbacksRef.current.onResetTarget?.()
      }
    })
    clickPopupRef.current = popup
    activePopupLayerRef.current = type
  }

  useEffect(() => {
    let instance
    let removed = false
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
    const ready = () => { if (!removed) setMap(instance) }
    instance.once('style.load', ready)
    instance.once('load', ready)
    instance.on('error', () => { if (!removed) setError('Không tải được một phần bản đồ.') })
    const observer = new ResizeObserver(() => {
      if (!removed) {
        try { instance.resize() } catch { /* ignore after teardown */ }
      }
    })
    observer.observe(container.current)
    return () => {
      removed = true
      observer.disconnect()
      if (clickPopupRef.current) {
        const prev = clickPopupRef.current
        clickPopupRef.current = null
        activePopupLayerRef.current = null
        try { prev.remove() } catch { /* ignore */ }
      }
      managed.current = []
      try { instance.remove() } catch { /* ignore */ }
      setMap(null)
    }
  }, [plain, boundaries])

  useEffect(() => {
    if (!map) return
    for (const id of managed.current) {
      if (!geoData[id]) removeLayer(map, id)
    }
    managed.current = Object.keys(geoData)
    const sync = () => {
      syncLayers(map, layers, geoData, visibleIds, metric, filter, opportunityScores)
      ensureHighlightLayers(map, selectedFeature?.feature ?? null)
      ensureRadiusLayers(map, radiusAnalysis)
    }
    sync()
    map.on('style.load', sync)
    return () => {
      try { map.off('style.load', sync) } catch { /* ignore after teardown */ }
    }
  }, [map, layers, geoData, visibleIds, metric, filter, opportunityScores, selectedFeature, radiusAnalysis])

  useEffect(() => {
    if (clickPopupRef.current && activePopupLayerRef.current && !visibleIds?.has(activePopupLayerRef.current)) {
      const prev = clickPopupRef.current
      clickPopupRef.current = null
      activePopupLayerRef.current = null
      prev.remove()
    }
  }, [visibleIds])

  const showWards = !!geoData.wards && visibleIds?.has('wards')
  useEffect(() => {
    if (!map || !showWards || pickMode) return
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
      try {
        map.off('mousemove', layer, showWard)
        map.off('mouseleave', layer, hideWard)
        map.off('movestart', hideWard)
      } catch {
        // ignore after teardown
      }
      try { hideWard() } catch { /* ignore after teardown */ }
    }
  }, [map, showWards, pickMode])

  useEffect(() => {
    if (!map) return
    const visibleQueryLayers = CLICK_PRIORITY
      .filter(([id, lid]) => visibleIds?.has(id) && geoData[id] && map.getLayer(lid))

    if (pickMode) {
      setMapCursor(map, 'crosshair')
    }

    function onMapClick(event) {
      if (pickMode && callbacksRef.current.onPickPoint) {
        callbacksRef.current.onPickPoint([event.lngLat.lng, event.lngLat.lat])
        return
      }
      const layerIds = visibleQueryLayers.map(([, lid]) => lid).filter((lid) => map.getLayer(lid))
      if (!layerIds.length) return
      const hits = map.queryRenderedFeatures(event.point, { layers: layerIds })
      if (!hits.length) {
        if (clickPopupRef.current) {
          const prev = clickPopupRef.current
          clickPopupRef.current = null
          activePopupLayerRef.current = null
          prev.remove()
        }
        callbacksRef.current.onResetTarget?.()
        return
      }
      let chosenType = null
      let chosenFeature = null
      for (const [type, lid] of visibleQueryLayers) {
        const found = hits.find((f) => f.layer?.id === lid)
        if (found) {
          chosenType = type
          chosenFeature = found
          break
        }
      }
      if (!chosenFeature) return
      callbacksRef.current.onSelectFeature?.({ type: chosenType, feature: chosenFeature })
      openFeaturePopup(map, chosenType, chosenFeature, event.lngLat)
    }

    function onPointerMove(event) {
      if (pickMode) {
        setMapCursor(map, 'crosshair')
        return
      }
      const layerIds = visibleQueryLayers.map(([, lid]) => lid).filter((lid) => map.getLayer(lid))
      if (!layerIds.length) {
        setMapCursor(map, '')
        return
      }
      const hits = map.queryRenderedFeatures(event.point, { layers: layerIds })
      setMapCursor(map, hits.length ? 'pointer' : '')
    }

    map.on('click', onMapClick)
    map.on('mousemove', onPointerMove)
    return () => {
      try {
        map.off('click', onMapClick)
        map.off('mousemove', onPointerMove)
      } catch {
        // ignore after teardown
      }
      setMapCursor(map, '')
    }
  }, [map, geoData, visibleIds, pickMode])

  useEffect(() => { fit(map, geoData.province?.features) }, [map, geoData.province])

  useEffect(() => {
    if (!map || !target?.feature) return
    if (target.type === 'culture' && Array.isArray(target.feature.geometry?.coordinates)) {
      try {
        map.flyTo({ center: target.feature.geometry.coordinates, zoom: 13.5, duration: 750 })
      } catch {
        fit(map, [target.feature])
      }
    } else {
      fit(map, [target.feature])
    }
    if (target.type) {
      openFeaturePopup(map, target.type, target.feature, null)
    }
    callbacksRef.current.onConsumeTarget?.()
  }, [map, target])

  useEffect(() => {
    if (!map || !radiusAnalysis?.circleFeature) return
    fit(map, [radiusAnalysis.circleFeature])
  }, [map, radiusAnalysis?.circleFeature])

  const showLayer = (id) => visibleIds?.has(id) && !!geoData[id]
  const scaleColors = metric === 'opportunity' ? OPPORTUNITY_COLORS : WARD_COLORS
  const scaleBreaks = WARD_BREAKS[metric] ?? WARD_BREAKS.density
  const scaleTitle = metric === 'opportunity' ? 'Điểm cơ hội' : metric === 'density' ? 'Mật độ dân số' : 'Dân số'
  const scaleUnit = metric === 'opportunity' ? '0–100' : metric === 'density' ? 'người/km²' : 'người'

  return <>
    <div ref={container} className="map-container" />
    {pickMode && (
      <div className="pick-banner" role="status">
        <span>Bấm vào bản đồ để phân tích bán kính</span>
        <button type="button" onClick={onCancelPick}>Hủy</button>
      </div>
    )}
    {error && (
      <div className="warning" role="alert">{error}</div>
    )}
    <div className="controls">
      <button type="button" aria-label="Phóng to" onClick={() => map?.zoomIn()}>+</button>
      <button type="button" aria-label="Thu nhỏ" onClick={() => map?.zoomOut()}>−</button>
      <button type="button" aria-label="Về toàn tỉnh" title="Về toàn tỉnh" onClick={() => {
        onResetTarget()
        fit(map, geoData.province?.features)
      }}>⌖</button>
    </div>
    <details className="legend" open={legendOpen} onToggle={(event) => setLegendOpen(event.currentTarget.open)}>
      <summary>Chú giải</summary>
      {visibleIds?.size === 0 && <small>Chưa bật lớp bản đồ nào.</small>}
      {showLayer('province') && (
        <div className="key"><i className="province" />Ranh giới tỉnh</div>
      )}
      {showWards && (metric === 'basic' ? (
        <div className="key"><i style={{ background: wardColor(metric), borderRadius: 2 }} />{geoData.wards.features.length} xã, phường</div>
      ) : (
        <div className="legend-group">
          <div className="scale-title">{scaleTitle}<small>{scaleUnit}</small></div>
          <div className="scale">{scaleColors.map((color) => <i key={color} style={{ background: color }} />)}</div>
          <div className="ticks">{scaleBreaks.map((n) => <span key={n}>{n.toLocaleString('vi-VN')}</span>)}</div>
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
          <div className="scale-title">PoI <small>(bấm để lọc)</small></div>
          <div className="legend-grid">
            {Object.entries(POI_LABELS).map(([cat, label]) => {
              const isAct = activePoiFilter === cat
              return (
                <button
                  type="button"
                  key={cat}
                  className={`legend-poi-btn ${isAct ? 'active' : ''}`}
                  aria-pressed={isAct}
                  onClick={() => onQuickFilterPoi?.(isAct ? '' : cat)}
                >
                  <i style={{ background: POI_COLORS[cat] }} />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      {showLayer('companies') && (
        <div className="key"><i style={{ background: COMPANY_COLOR }} />Doanh nghiệp ({geoData.companies.features.length})</div>
      )}
      <small className="legend-source">Nguồn: NQ 1666/NQ-UBTVQH15, © OpenStreetMap contributors (ODbL 1.0), CSDL DN.</small>
    </details>
  </>
}
