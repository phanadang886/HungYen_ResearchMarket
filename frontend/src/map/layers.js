export const WARD_COLORS = ['#bfdbfe', '#93c5fd', '#60a5fa', '#357dea', '#1d4eb7']
export const NO_DATA_COLOR = '#969da7'
export const NO_DATA_LABEL = 'Chưa có số liệu'

export const WARD_BREAKS = {
  density: [1000, 1300, 1600, 2000],
  population: [10000, 20000, 30000, 50000],
}

export const ROAD_COLORS = {
  main: '#d97706',
  alley: '#94a3b8',
}

export const POI_LABELS = {
  education: 'Giáo dục',
  health: 'Y tế',
  food: 'Ăn uống',
  retail: 'Bán lẻ',
  government: 'Cơ quan hành chính',
  transport: 'Giao thông',
  tourism: 'Du lịch',
  other: 'Khác',
}

export const POI_COLORS = {
  education: '#2563eb',
  health: '#dc2626',
  food: '#ea580c',
  retail: '#059669',
  government: '#7c2d12',
  transport: '#0284c7',
  tourism: '#db2777',
  other: '#64748b',
}

export const COMPANY_COLOR = '#7c3aed'

export const GEOCODE_LABELS = {
  exact: 'Chính xác',
  approximate: 'Gần đúng',
  manual: 'Chỉnh tay',
}

export const sourceId = id => `src-${id}`
export const layerId = id => `layer-${id}`

const fmt = value => new Intl.NumberFormat('vi-VN').format(value)

export function formatNumber(value, unit = '') {
  if (typeof value !== 'number' || !Number.isFinite(value)) return NO_DATA_LABEL
  return unit ? `${fmt(value)} ${unit}` : fmt(value)
}

export function formatSource(raw) {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return NO_DATA_LABEL
  const trimmed = raw.trim()
  if (trimmed === 'OSM') return 'OSM (© OpenStreetMap contributors, ODbL 1.0)'
  return trimmed
}

export function wardColor(metric) {
  if (metric === 'basic') return '#57bdb4'
  const value = ['get', metric]
  return [
    'case',
    ['==', ['typeof', value], 'number'],
    ['step', ['number', value], WARD_COLORS[0], ...WARD_BREAKS[metric].flatMap((n, i) => [n, WARD_COLORS[i + 1]])],
    NO_DATA_COLOR,
  ]
}

export function poiColorExpression() {
  return [
    'match',
    ['get', 'category'],
    ...Object.entries(POI_COLORS).flatMap(([cat, color]) => [cat, color]),
    POI_COLORS.other,
  ]
}

export function paintFor(id, metric) {
  switch (id) {
    case 'province':
      return {
        'fill-color': '#193c74',
        'fill-opacity': 0.04,
        'fill-outline-color': '#193c74',
      }
    case 'wards':
      return {
        'fill-color': wardColor(metric),
        'fill-opacity': 0.72,
        'fill-outline-color': '#ffffff',
      }
    case 'roads':
      return {
        'line-color': ['case', ['==', ['get', 'is_alley'], true], ROAD_COLORS.alley, ROAD_COLORS.main],
        'line-width': [
          'interpolate', ['linear'], ['zoom'],
          9, ['case', ['==', ['get', 'is_alley'], true], 0.35, 1.0],
          11, ['case', ['==', ['get', 'is_alley'], true], 0.65, 1.6],
          13, ['case', ['==', ['get', 'is_alley'], true], 1.1, 2.5],
          16, ['case', ['==', ['get', 'is_alley'], true], 2.0, 4.0],
        ],
        'line-opacity': [
          'interpolate', ['linear'], ['zoom'],
          9, ['case', ['==', ['get', 'is_alley'], true], 0.0, 0.55],
          11, ['case', ['==', ['get', 'is_alley'], true], 0.0, 0.8],
          11.5, ['case', ['==', ['get', 'is_alley'], true], 0.5, 0.88],
          14, ['case', ['==', ['get', 'is_alley'], true], 0.78, 0.95],
        ],
      }
    case 'pois':
      return {
        'circle-radius': [
          'interpolate', ['linear'], ['zoom'],
          9, 2.5,
          11, 4.0,
          14, 6.5,
          16, 8.0,
        ],
        'circle-color': poiColorExpression(),
        'circle-stroke-width': [
          'interpolate', ['linear'], ['zoom'],
          9, 0.5,
          12, 1.5,
        ],
        'circle-stroke-color': '#ffffff',
        'circle-opacity': 0.9,
      }
    case 'companies':
      return {
        'circle-radius': [
          'interpolate', ['linear'], ['zoom'],
          9, 3.5,
          11, 5.5,
          14, 7.5,
          16, 9.0,
        ],
        'circle-color': COMPANY_COLOR,
        'circle-stroke-width': 1.8,
        'circle-stroke-color': '#ffffff',
        'circle-opacity': 0.95,
      }
    default:
      return {}
  }
}

export function buildFeaturePopupData(type, props = {}) {
  const p = props || {}
  switch (type) {
    case 'wards':
      return {
        badge: 'Xã / Phường',
        badgeColor: '#225fd1',
        title: p.name || NO_DATA_LABEL,
        rows: [
          ['Mã đơn vị', p.ward_code || NO_DATA_LABEL],
          ['Dân số', formatNumber(p.population, 'người')],
          ['Diện tích', formatNumber(p.area_km2, 'km²')],
          ['Mật độ', formatNumber(p.density, 'người/km²')],
          ['Năm số liệu', p.population_year != null ? String(p.population_year) : NO_DATA_LABEL],
        ],
        source: formatSource(p.source_population),
      }
    case 'roads': {
      const isAlley = p.is_alley === true || p.is_alley === 'true'
      return {
        badge: isAlley ? 'Ngõ / Ngách' : 'Đường chính',
        badgeColor: isAlley ? ROAD_COLORS.alley : ROAD_COLORS.main,
        title: (p.name && String(p.name).trim()) || 'Đường chưa đặt tên',
        rows: [
          ['Phân loại OSM', p.highway || NO_DATA_LABEL],
          ['Loại tuyến', isAlley ? 'Ngõ / ngách' : 'Đường chính'],
          ['Mặt đường', p.surface || NO_DATA_LABEL],
          ['OSM ID', p.osm_id != null ? String(p.osm_id) : NO_DATA_LABEL],
        ],
        source: formatSource(p.source),
      }
    }
    case 'pois': {
      const cat = typeof p.category === 'string' ? p.category.trim() : ''
      const catLabel = cat ? (POI_LABELS[cat] ?? cat) : 'Khác'
      return {
        badge: catLabel,
        badgeColor: POI_COLORS[cat] ?? POI_COLORS.other,
        title: (p.name && String(p.name).trim()) || `Điểm tiện ích (${catLabel})`,
        rows: [
          ['Nhóm PoI', catLabel],
          ['Loại chi tiết', p.raw_type || NO_DATA_LABEL],
          ['Địa chỉ', p.address || NO_DATA_LABEL],
          ['OSM ID', p.osm_id != null ? String(p.osm_id) : NO_DATA_LABEL],
        ],
        source: formatSource(p.source),
      }
    }
    case 'companies': {
      const status = typeof p.geocode_status === 'string' ? p.geocode_status.trim() : ''
      const sector = (typeof p.sector === 'string' && p.sector.trim()) || 'Chưa xác định'
      return {
        badge: 'Doanh nghiệp',
        badgeColor: COMPANY_COLOR,
        title: p.name || NO_DATA_LABEL,
        rows: [
          ['Ngành nghề', sector],
          ['Mã số thuế', p.tax_code || NO_DATA_LABEL],
          ['Xã / Phường', p.ward_name || p.ward_code || NO_DATA_LABEL],
          ['Địa chỉ', p.address || NO_DATA_LABEL],
          ['Định vị', GEOCODE_LABELS[status] ?? (status || NO_DATA_LABEL)],
        ],
        source: formatSource(p.source),
      }
    }
    default:
      return {
        badge: 'Đối tượng',
        badgeColor: '#334155',
        title: p.name || NO_DATA_LABEL,
        rows: [],
        source: formatSource(p.source),
      }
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
        map.addLayer({
          id: outline,
          source,
          type: 'line',
          layout: { 'line-join': 'round' },
          paint: { 'line-color': '#193c74', 'line-width': 2.5 },
        })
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
