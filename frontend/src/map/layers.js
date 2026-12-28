export const WARD_COLORS = ['#bfdbfe', '#93c5fd', '#60a5fa', '#357dea', '#1d4eb7']
export const OPPORTUNITY_COLORS = ['#fef3c7', '#fde68a', '#86efac', '#34d399', '#059669']
export const NO_DATA_COLOR = '#969da7'
export const NO_DATA_LABEL = 'Chưa có số liệu'

export const WARD_BREAKS = {
  density: [1000, 1300, 1600, 2000],
  population: [10000, 20000, 30000, 50000],
  opportunity: [35, 50, 65, 80],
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

export const SIZE_TIER_LABELS = {
  '1_large_fdi_or_major_plant': 'Lớn / FDI & Nhà máy trọng điểm',
  '2_medium_industrial_park': 'Vừa / Doanh nghiệp trong KCN',
  '3_sme_outside_ip': 'Vừa & nhỏ (SME) ngoài KCN',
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

function opportunityBucketColor(score) {
  if (!Number.isFinite(score)) return NO_DATA_COLOR
  const breaks = WARD_BREAKS.opportunity
  for (let i = 0; i < breaks.length; i++) {
    if (score < breaks[i]) return OPPORTUNITY_COLORS[i]
  }
  return OPPORTUNITY_COLORS[OPPORTUNITY_COLORS.length - 1]
}

export function wardColor(metric, opportunityScores = null) {
  if (metric === 'basic') return '#57bdb4'
  if (metric === 'opportunity') {
    const entries = opportunityScores ? Object.entries(opportunityScores) : []
    if (!entries.length) return NO_DATA_COLOR
    return [
      'match',
      ['get', 'ward_code'],
      ...entries.flatMap(([code, score]) => [String(code), opportunityBucketColor(score)]),
      NO_DATA_COLOR,
    ]
  }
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

export function buildFeaturePopupData(type, props = {}, wardStats = null) {
  const p = props || {}
  switch (type) {
    case 'wards': {
      const rows = [
        ['Mã đơn vị', p.ward_code || NO_DATA_LABEL],
        ['Dân số', formatNumber(p.population, 'người')],
        ['Diện tích', formatNumber(p.area_km2, 'km²')],
        ['Mật độ', formatNumber(p.density, 'người/km²')],
      ]
      if (wardStats) {
        rows.push(['Điểm cơ hội', `${wardStats.score}/100 · Hạng #${wardStats.rank}/${wardStats.totalWards}`])
        rows.push(['Doanh nghiệp', `${fmt(wardStats.companyCount)} DN mẫu`])
        rows.push([
          'Tiện ích & Trường',
          `${fmt(wardStats.poiCount)} PoI · ${fmt(wardStats.schoolCount)} trường${wardStats.higherEdCount > 0 ? ` (${wardStats.higherEdCount} ĐH/CĐ)` : ''}`,
        ])
        if (wardStats.roadMainKm > 0 || wardStats.roadAlleyKm > 0) {
          rows.push([
            'Mạng lưới đường',
            `${formatNumber(wardStats.roadMainKm, 'km')} trục chính · ${formatNumber(wardStats.roadAlleyKm, 'km')} ngõ (${wardStats.roadMainRatio}%)`,
          ])
        }
      }
      rows.push(['Năm số liệu', p.population_year != null ? String(p.population_year) : NO_DATA_LABEL])
      return {
        badge: 'Xã / Phường',
        badgeColor: '#225fd1',
        title: p.name || NO_DATA_LABEL,
        rows,
        source: formatSource(p.source_population),
      }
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
      const rows = [
        ['Nhóm PoI', catLabel],
        [cat === 'education' ? 'Cấp đào tạo' : 'Loại', p.subtype_vi || p.raw_type || NO_DATA_LABEL],
      ]
      if (p.ward_name) rows.push(['Xã / Phường', p.ward_name])
      rows.push(['Địa chỉ', p.address || NO_DATA_LABEL])
      if (p.brand) rows.push(['Thương hiệu', p.brand])
      if (p.opening_hours) rows.push(['Giờ mở cửa', p.opening_hours])
      if (p.phone) rows.push(['Điện thoại', p.phone])
      if (p.website) rows.push(['Website', p.website])
      return {
        badge: catLabel,
        badgeColor: POI_COLORS[cat] ?? POI_COLORS.other,
        title: (p.name && String(p.name).trim()) || p.subtype_vi || `Điểm tiện ích (${catLabel})`,
        rows,
        source: formatSource(p.source),
      }
    }
    case 'companies': {
      const status = typeof p.geocode_status === 'string' ? p.geocode_status.trim() : ''
      const sector = (typeof p.sector === 'string' && p.sector.trim()) || 'Chưa xác định'
      const sectors = Array.isArray(p.sectors) ? p.sectors.filter(Boolean) : []
      const rows = [['Ngành chính', sector]]
      if (sectors.length > 1) rows.push(['Đa lĩnh vực', sectors.join(', ')])
      rows.push(['Quy mô', SIZE_TIER_LABELS[p.size_tier] || 'Chưa công khai'])
      if (p.public_employees) rows.push(['Nhân sự công khai', p.public_employees])
      if (p.public_revenue_or_capital) rows.push(['Doanh thu / Vốn', p.public_revenue_or_capital])
      if (p.vsic_primary) rows.push(['Mã ngành VSIC', p.vsic_primary])
      else if (p.sector_detail) rows.push(['Chi tiết ngành', p.sector_detail])
      rows.push(['Mã số thuế', p.tax_code || NO_DATA_LABEL])
      rows.push(['Xã / Phường', p.ward_name || p.ward_code || NO_DATA_LABEL])
      rows.push(['Địa chỉ', p.address || NO_DATA_LABEL])
      rows.push(['Định vị', GEOCODE_LABELS[status] ?? (status || NO_DATA_LABEL)])
      return {
        badge: 'Doanh nghiệp',
        badgeColor: COMPANY_COLOR,
        title: p.name || NO_DATA_LABEL,
        rows,
        source: p.public_scale_source ? `${formatSource(p.source)} · Quy mô: ${p.public_scale_source}` : formatSource(p.source),
      }
    }
    case 'culture': {
      const rows = [['Xã / Phường', p.wardName || NO_DATA_LABEL]]
      if (p.season) rows.push(['Mùa vụ', p.season])
      if (p.summary) rows.push(['Giới thiệu', p.summary])
      if (p.marketInsight) rows.push(['Market Research', p.marketInsight])
      return {
        badge: p.categoryLabel || 'Văn hóa – Xã hội',
        badgeColor: '#b9311e',
        image: p.image || null,
        title: p.title || p.name || NO_DATA_LABEL,
        rows,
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
export function syncLayers(map, layers, geoData, visibleIds, metric, filter = {}, opportunityScores = null) {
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
    if (id === 'wards') map.setPaintProperty(layer, 'fill-color', wardColor(metric, opportunityScores))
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
    if (id === 'companies') {
      const wantSector = filter.companies
      const wantWard = filter.ward_code
      const wantSize = filter.companySize
      const src = map.getSource(source)
      if (src?.setData) {
        const filtered = !wantSector && !wantWard && !wantSize
          ? geoData[id]
          : {
              type: 'FeatureCollection',
              features: geoData[id].features.filter((f) => {
                const p = f.properties || {}
                if (wantWard && String(p.ward_code) !== String(wantWard)) return false
                if (wantSize === 'has_public_scale' && !p.public_employees && !p.public_revenue_or_capital) return false
                if (wantSize === 'unclassified' && p.size_tier) return false
                if (wantSize && wantSize !== 'unclassified' && wantSize !== 'has_public_scale' && p.size_tier !== wantSize) return false
                if (wantSector) {
                  if (Array.isArray(p.sectors) && p.sectors.includes(wantSector)) return true
                  return p.sector === wantSector
                }
                return true
              }),
            }
        src.setData(filtered)
      }
      map.setFilter(layer, null)
    } else if (id === 'pois') {
      const wantCat = filter.pois
      const wantWard = filter.ward_code
      const src = map.getSource(source)
      if (src?.setData) {
        const filtered = !wantCat && !wantWard
          ? geoData[id]
          : {
              type: 'FeatureCollection',
              features: geoData[id].features.filter((f) => {
                const p = f.properties || {}
                if (wantWard && String(p.ward_code) !== String(wantWard)) return false
                if (wantCat && p.category !== wantCat) return false
                return true
              }),
            }
        src.setData(filtered)
      }
      map.setFilter(layer, null)
    }
    before = layer
  }
}

export function removeLayer(map, id) {
  if (id === 'province' && map.getLayer('province-outline')) map.removeLayer('province-outline')
  if (map.getLayer(layerId(id))) map.removeLayer(layerId(id))
  if (map.getSource(sourceId(id))) map.removeSource(sourceId(id))
}
