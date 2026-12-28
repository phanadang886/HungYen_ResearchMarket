import { POI_LABELS } from './layers.js'

const EARTH_RADIUS_KM = 6371.0088

export function normalizeVi(value) {
  if (value == null) return ''
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function getCompanySectors(props = {}) {
  if (Array.isArray(props.sectors) && props.sectors.length > 0) {
    const cleaned = [...new Set(props.sectors.map((s) => String(s || '').trim()).filter(Boolean))]
    if (cleaned.length) return cleaned
  }
  const single = typeof props.sector === 'string' && props.sector.trim() ? props.sector.trim() : 'Chưa xác định'
  return [single]
}

export function getFeatureCenter(feature) {
  const geom = feature?.geometry
  if (!geom?.coordinates) return null
  if (geom.type === 'Point') {
    const [lng, lat] = geom.coordinates
    return Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : null
  }
  let minLng = Infinity
  let minLat = Infinity
  let maxLng = -Infinity
  let maxLat = -Infinity
  const walk = (node) => {
    if (!Array.isArray(node)) return
    if (typeof node[0] === 'number' && typeof node[1] === 'number') {
      if (node[0] < minLng) minLng = node[0]
      if (node[0] > maxLng) maxLng = node[0]
      if (node[1] < minLat) minLat = node[1]
      if (node[1] > maxLat) maxLat = node[1]
      return
    }
    for (const child of node) walk(child)
  }
  walk(geom.coordinates)
  if (!Number.isFinite(minLng)) return null
  return [(minLng + maxLng) / 2, (minLat + maxLat) / 2]
}

export function haversineKm(lon1, lat1, lon2, lat2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)))
}

export function makeCircleGeoJson(centerLngLat, radiusKm, steps = 64) {
  const [lon, lat] = centerLngLat
  const latRad = (lat * Math.PI) / 180
  const dLat = (radiusKm / EARTH_RADIUS_KM) * (180 / Math.PI)
  const dLon = dLat / Math.max(0.01, Math.cos(latRad))
  const ring = []
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI
    ring.push([
      Number((lon + Math.cos(angle) * dLon).toFixed(6)),
      Number((lat + Math.sin(angle) * dLat).toFixed(6)),
    ])
  }
  ring[ring.length - 1] = [...ring[0]]
  return {
    type: 'Feature',
    properties: { radiusKm },
    geometry: { type: 'Polygon', coordinates: [ring] },
  }
}

function matchRank(haystackNorm, queryNorm) {
  if (!haystackNorm) return -1
  if (haystackNorm === queryNorm) return 0
  if (haystackNorm.startsWith(queryNorm)) return 1
  if (haystackNorm.includes(` ${queryNorm}`)) return 2
  if (haystackNorm.includes(queryNorm)) return 3
  return -1
}

export function searchFeatures(geoData, query, typeFilter = 'all', limit = 12) {
  const qNorm = normalizeVi(query)
  if (!qNorm || !geoData) return []

  const results = []
  const allow = (type) => typeFilter === 'all' || typeFilter === type

  if (allow('wards') && geoData.wards?.features) {
    for (const f of geoData.wards.features) {
      const p = f.properties || {}
      const rName = matchRank(normalizeVi(p.name), qNorm)
      const rCode = matchRank(normalizeVi(p.ward_code), qNorm)
      const rank = Math.min(rName < 0 ? 99 : rName, rCode < 0 ? 99 : rCode + 1)
      if (rank < 99) {
        const pop = Number.isFinite(p.population)
          ? `${new Intl.NumberFormat('vi-VN').format(p.population)} dân`
          : 'Chưa có dân số'
        results.push({
          type: 'wards',
          id: `ward:${p.ward_code}`,
          name: p.name,
          subtitle: `Xã/Phường · ${pop}`,
          rank,
          feature: f,
        })
      }
    }
  }

  if (allow('companies') && geoData.companies?.features) {
    let compHits = 0
    for (const f of geoData.companies.features) {
      const p = f.properties || {}
      const sectors = getCompanySectors(p)
      const validRanks = []
      const rn = matchRank(normalizeVi(p.name), qNorm)
      const rt = matchRank(normalizeVi(p.tax_code), qNorm)
      const rs = matchRank(normalizeVi(sectors.join(' ')), qNorm)
      const rv = matchRank(normalizeVi(p.vsic_primary), qNorm)
      const rw = matchRank(normalizeVi(p.ward_name), qNorm)
      if (rn >= 0) validRanks.push(rn)
      if (rt >= 0) validRanks.push(rt + 1)
      if (rs >= 0) validRanks.push(rs + 2)
      if (rv >= 0) validRanks.push(rv + 2)
      if (rw >= 0) validRanks.push(rw + 3)
      if (validRanks.length) {
        const secLabel = sectors.length > 1 ? `${sectors[0]} +${sectors.length - 1}` : sectors[0]
        results.push({
          type: 'companies',
          id: `company:${p.company_id}`,
          name: p.name,
          subtitle: `DN · ${secLabel}${p.ward_name ? ` · ${p.ward_name}` : ''}`,
          rank: Math.min(...validRanks),
          feature: f,
        })
        compHits += 1
        if (compHits >= 120) break
      }
    }
  }

  if (allow('pois') && geoData.pois?.features) {
    let poiHits = 0
    for (const f of geoData.pois.features) {
      const p = f.properties || {}
      const catLabel = POI_LABELS[p.category] || 'Khác'
      const rn = matchRank(normalizeVi(p.name), qNorm)
      const rsub = matchRank(normalizeVi(p.subtype_vi), qNorm)
      const redu = matchRank(normalizeVi(p.edu_level), qNorm)
      const rw = matchRank(normalizeVi(p.ward_name), qNorm)
      const raddr = matchRank(normalizeVi(p.address), qNorm)
      const validRanks = []
      if (rn >= 0) validRanks.push(rn)
      if (rsub >= 0) validRanks.push(rsub + 1)
      if (redu >= 0) validRanks.push(redu + 2)
      if (rw >= 0) validRanks.push(rw + 2)
      if (raddr >= 0) validRanks.push(raddr + 3)
      if (validRanks.length) {
        const display = p.name || p.subtype_vi || catLabel
        results.push({
          type: 'pois',
          id: `poi:${p.osm_id}`,
          name: display,
          subtitle: `PoI · ${p.subtype_vi || catLabel}${p.ward_name ? ` · ${p.ward_name}` : ''}`,
          rank: Math.min(...validRanks),
          feature: f,
        })
        poiHits += 1
        if (poiHits >= 120) break
      }
    }
  }

  if (allow('roads') && geoData.roads?.features) {
    const seenRoads = new Set()
    for (const f of geoData.roads.features) {
      const p = f.properties || {}
      if (!p.name || !String(p.name).trim()) continue
      const normName = normalizeVi(p.name)
      if (seenRoads.has(normName)) continue
      const rn = matchRank(normName, qNorm)
      if (rn >= 0) {
        seenRoads.add(normName)
        results.push({
          type: 'roads',
          id: `road:${p.osm_id}`,
          name: p.name,
          subtitle: p.is_alley ? 'Đường / Ngõ' : 'Đường chính',
          rank: rn + 1,
          feature: f,
        })
        if (seenRoads.size >= 40) break
      }
    }
  }

  const typeOrder = { wards: 0, companies: 1, pois: 2, roads: 3 }
  results.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank
    if (typeOrder[a.type] !== typeOrder[b.type]) return typeOrder[a.type] - typeOrder[b.type]
    return String(a.name).localeCompare(String(b.name), 'vi')
  })

  return results.slice(0, limit).map(({ rank, ...item }) => {
    void rank
    return item
  })
}

export const OPPORTUNITY_PRESETS = {
  retail: {
    id: 'retail',
    label: 'Bán lẻ & F&B',
    shortDesc: '30% dân số · 25% mật độ · 20% PoI · 15% dư địa cạnh tranh · 10% trường học',
  },
  industrial: {
    id: 'industrial',
    label: 'Sản xuất & KCN',
    shortDesc: '15% dân số · 25% cụm DN SX/Logistics · 20% diện tích · 20% PoI · 20% nhân lực ĐH/CĐ',
  },
  service: {
    id: 'service',
    label: 'Dịch vụ & YT/GD',
    shortDesc: '30% dân số · 20% mật độ · 25% nhân lực & thiếu hụt YT/GD · 25% DN dịch vụ',
  },
}

const INDUSTRIAL_SECTORS = new Set(['Sản xuất', 'Logistics', 'Vận tải'])
const RETAIL_SECTORS = new Set(['Thương mại', 'Dịch vụ'])
const SERVICE_SECTORS = new Set(['Dịch vụ', 'Bất động sản', 'Giáo dục & Y tế', 'Công nghệ & CNTT'])

export function computeWardMetrics(wardsGeo, companiesGeo, poisGeo) {
  const wards = wardsGeo?.features ?? []
  const byCode = new Map()

  for (const f of wards) {
    const p = f.properties || {}
    const code = String(p.ward_code || '').trim()
    if (!code) continue
    byCode.set(code, {
      ward_code: code,
      name: p.name || code,
      population: Number.isFinite(p.population) ? p.population : 0,
      hasPopulation: Number.isFinite(p.population),
      density: Number.isFinite(p.density) ? p.density : 0,
      area_km2: Number.isFinite(p.area_km2) ? p.area_km2 : 0,
      population_year: p.population_year ?? null,
      companyCount: 0,
      companiesBySector: {},
      poiCount: 0,
      poisByCategory: {},
      schoolCount: 0,
      higherEdCount: 0,
      highSchoolCount: 0,
      roadMainKm: Number.isFinite(p.road_main_km) ? p.road_main_km : 0,
      roadAlleyKm: Number.isFinite(p.road_alley_km) ? p.road_alley_km : 0,
      roadMainRatio: Number.isFinite(p.road_main_ratio) ? p.road_main_ratio : 0,
      center: getFeatureCenter(f),
      feature: f,
    })
  }

  for (const f of companiesGeo?.features ?? []) {
    const p = f.properties || {}
    const code = String(p.ward_code || '').trim()
    const w = byCode.get(code)
    if (!w) continue
    w.companyCount += 1
    for (const sector of getCompanySectors(p)) {
      w.companiesBySector[sector] = (w.companiesBySector[sector] ?? 0) + 1
    }
  }

  for (const f of poisGeo?.features ?? []) {
    const p = f.properties || {}
    const code = String(p.ward_code || '').trim()
    const w = byCode.get(code)
    if (!w) continue
    const cat = (typeof p.category === 'string' && p.category.trim()) || 'other'
    w.poiCount += 1
    w.poisByCategory[cat] = (w.poisByCategory[cat] ?? 0) + 1
    if (cat === 'education') {
      w.schoolCount += 1
      if (p.edu_level === 'higher_ed') w.higherEdCount += 1
      else if (p.edu_level === 'high_school') w.highSchoolCount += 1
    }
  }

  return [...byCode.values()]
}

function minMax(values) {
  let min = Infinity
  let max = -Infinity
  for (const v of values) {
    if (v < min) min = v
    if (v > max) max = v
  }
  if (!Number.isFinite(min) || max <= min) return () => 0
  return (v) => (v - min) / (max - min)
}

export function scoreWardOpportunities(wardMetrics, preset = 'retail') {
  const list = Array.isArray(wardMetrics) ? wardMetrics : []
  if (!list.length) return { preset, rows: [], byCode: {} }

  const normPop = minMax(list.map((w) => w.population))
  const normDens = minMax(list.map((w) => w.density))
  const normArea = minMax(list.map((w) => w.area_km2))

  const talentVals = list.map((w) => (w.higherEdCount ?? 0) * 8 + (w.highSchoolCount ?? 0) * 3 + (w.schoolCount ?? 0) * 0.5)
  const normTalent = minMax(talentVals)

  const retailPoiVals = list.map(
    (w) => (w.poisByCategory.retail ?? 0) + (w.poisByCategory.food ?? 0) + (w.poisByCategory.transport ?? 0)
  )
  const normRetailPoi = minMax(retailPoiVals)

  const retailCompVals = list.map((w) =>
    Object.entries(w.companiesBySector).reduce((s, [k, v]) => s + (RETAIL_SECTORS.has(k) ? v : 0), 0)
  )
  const normRetailComp = minMax(retailCompVals)

  const indCompVals = list.map((w) =>
    Object.entries(w.companiesBySector).reduce((s, [k, v]) => s + (INDUSTRIAL_SECTORS.has(k) ? v : 0), 0)
  )
  const normIndComp = minMax(indCompVals)

  const indPoiVals = list.map((w) => (w.poisByCategory.transport ?? 0) + (w.poisByCategory.other ?? 0))
  const normIndPoi = minMax(indPoiVals)

  const svcGapVals = list.map((w) => {
    const essential = (w.poisByCategory.health ?? 0) + (w.poisByCategory.education ?? 0)
    return w.population > 0 ? (essential / w.population) * 10000 : 0
  })
  const normSvcPer10k = minMax(svcGapVals)

  const svcCompVals = list.map((w) =>
    Object.entries(w.companiesBySector).reduce((s, [k, v]) => s + (SERVICE_SECTORS.has(k) ? v : 0), 0)
  )
  const normSvcComp = minMax(svcCompVals)

  const scored = list.map((w, idx) => {
    let demand = 0
    let infra = 0
    let headroom = 0
    let talent = normTalent(talentVals[idx])
    let raw = 0
    if (preset === 'industrial') {
      demand = normPop(w.population)
      infra = 0.5 * normArea(w.area_km2) + 0.5 * normIndPoi(indPoiVals[idx])
      headroom = normIndComp(indCompVals[idx])
      raw =
        0.15 * demand +
        0.25 * headroom +
        0.20 * normArea(w.area_km2) +
        0.20 * normIndPoi(indPoiVals[idx]) +
        0.20 * talent
    } else if (preset === 'service') {
      demand = 0.6 * normPop(w.population) + 0.4 * normDens(w.density)
      infra = 0.5 * (1 - normSvcPer10k(svcGapVals[idx])) + 0.5 * talent
      headroom = normSvcComp(svcCompVals[idx])
      raw =
        0.30 * normPop(w.population) +
        0.20 * normDens(w.density) +
        0.25 * infra +
        0.25 * headroom
    } else {
      demand = 0.6 * normPop(w.population) + 0.4 * normDens(w.density)
      infra = normRetailPoi(retailPoiVals[idx])
      headroom = 1 - normRetailComp(retailCompVals[idx])
      raw =
        0.30 * normPop(w.population) +
        0.25 * normDens(w.density) +
        0.20 * infra +
        0.15 * headroom +
        0.10 * talent
    }
    const score = Math.round(Math.max(0, Math.min(100, raw * 100)))
    return {
      ...w,
      score,
      breakdown: {
        demand: Math.round(demand * 100),
        infra: Math.round(infra * 100),
        headroom: Math.round(headroom * 100),
        talent: Math.round(talent * 100),
      },
    }
  })

  scored.sort((a, b) => b.score - a.score || b.population - a.population)
  const byCode = {}
  for (const row of scored) byCode[row.ward_code] = row.score
  return { preset, rows: scored, byCode }
}

function pointInRing(lng, lat, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0]
    const yi = ring[i][1]
    const xj = ring[j][0]
    const yj = ring[j][1]
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function pointInGeometry(lng, lat, geometry) {
  if (!geometry?.coordinates) return false
  const polys =
    geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates
        : []
  for (const poly of polys) {
    if (!poly?.length) continue
    if (pointInRing(lng, lat, poly[0])) {
      const inHole = poly.slice(1).some((hole) => pointInRing(lng, lat, hole))
      if (!inHole) return true
    }
  }
  return false
}

function getGeomBBox(geometry) {
  let minLng = Infinity
  let minLat = Infinity
  let maxLng = -Infinity
  let maxLat = -Infinity
  const walk = (node) => {
    if (!Array.isArray(node)) return
    if (typeof node[0] === 'number' && typeof node[1] === 'number') {
      if (node[0] < minLng) minLng = node[0]
      if (node[0] > maxLng) maxLng = node[0]
      if (node[1] < minLat) minLat = node[1]
      if (node[1] > maxLat) maxLat = node[1]
      return
    }
    for (const child of node) walk(child)
  }
  walk(geometry?.coordinates)
  return Number.isFinite(minLng) ? [minLng, minLat, maxLng, maxLat] : null
}

export function computeSectorMetrics(scoredRows, sector = '') {
  const list = Array.isArray(scoredRows) ? scoredRows : []
  let totalSectorCompanies = 0
  let totalPopulation = 0

  const draft = list.map((w, idx) => {
    const sectorCount = sector ? (w.companiesBySector?.[sector] ?? 0) : (w.companyCount ?? 0)
    const pop = Number.isFinite(w.population) ? w.population : 0
    const densityPer10k = pop > 0 ? Number(((sectorCount / pop) * 10000).toFixed(2)) : 0
    totalSectorCompanies += sectorCount
    totalPopulation += pop
    return { ...w, rank: idx + 1, sectorCount, densityPer10k }
  })

  const avgPer10k = totalPopulation > 0 ? Number(((totalSectorCompanies / totalPopulation) * 10000).toFixed(2)) : 0

  const rows = draft.map((w) => {
    let saturationKey = 'mid'
    let saturationLabel = 'Cân bằng'
    if (w.sectorCount === 0 || w.densityPer10k <= avgPer10k * 0.7) {
      saturationKey = 'low'
      saturationLabel = 'Dư địa cao'
    } else if (w.densityPer10k >= avgPer10k * 1.4) {
      saturationKey = 'high'
      saturationLabel = 'Cạnh tranh dày'
    }
    return { ...w, saturationKey, saturationLabel }
  })

  const popCutoffCount = Math.max(1, Math.min(rows.length, Math.max(26, Math.ceil(rows.length * 0.25))))
  const topPopPool = [...rows].sort((a, b) => b.population - a.population).slice(0, popCutoffCount)
  const whiteSpaceWard = topPopPool.sort((a, b) => a.densityPer10k - b.densityPer10k || b.population - a.population)[0] || null

  return {
    sector,
    rows,
    totalSectorCompanies,
    avgPer10k,
    topOpportunityWard: rows[0] || null,
    whiteSpaceWard,
  }
}

export function buildCsvContent(headers, rows) {
  const escape = (val) => {
    const s = val == null ? '' : String(val)
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ]
  return `\uFEFF${lines.join('\r\n')}`
}

export function downloadCsv(filename, headers, rows) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return
  const csv = buildCsvContent(headers, rows)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function analyzeRadius(centerLngLat, radiusKm, geoData) {
  if (!centerLngLat || !Array.isArray(centerLngLat) || centerLngLat.length < 2) return null
  const [lon, lat] = centerLngLat
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null

  const companiesBySector = {}
  let companiesCount = 0
  for (const f of geoData?.companies?.features ?? []) {
    const coords = f?.geometry?.coordinates
    if (!coords) continue
    if (haversineKm(lon, lat, coords[0], coords[1]) <= radiusKm) {
      companiesCount += 1
      for (const sector of getCompanySectors(f.properties || {})) {
        companiesBySector[sector] = (companiesBySector[sector] ?? 0) + 1
      }
    }
  }

  const poisByCategory = {}
  let poisCount = 0
  let schoolsCount = 0
  let higherEdCount = 0
  for (const f of geoData?.pois?.features ?? []) {
    const coords = f?.geometry?.coordinates
    if (!coords) continue
    if (haversineKm(lon, lat, coords[0], coords[1]) <= radiusKm) {
      poisCount += 1
      const p = f.properties || {}
      const cat = (typeof p.category === 'string' && p.category.trim()) || 'other'
      poisByCategory[cat] = (poisByCategory[cat] ?? 0) + 1
      if (cat === 'education') {
        schoolsCount += 1
        if (p.edu_level === 'higher_ed') higherEdCount += 1
      }
    }
  }

  const wardFeatures = geoData?.wards?.features ?? []
  const indexedWards = wardFeatures.map((f) => ({
    f,
    code: String(f.properties?.ward_code || ''),
    bbox: getGeomBBox(f.geometry),
    center: getFeatureCenter(f),
    pop: Number.isFinite(f.properties?.population) ? f.properties.population : 0,
    density: Number.isFinite(f.properties?.density) ? f.properties.density : 0,
  }))

  // Deterministic disk lattice sampling for area-proportional population estimate
  const latRad = (lat * Math.PI) / 180
  const dLatMax = (radiusKm / EARTH_RADIUS_KM) * (180 / Math.PI)
  const dLonMax = dLatMax / Math.max(0.01, Math.cos(latRad))
  const gridSteps = 6
  const samplePts = []
  for (let gx = -gridSteps; gx <= gridSteps; gx++) {
    for (let gy = -gridSteps; gy <= gridSteps; gy++) {
      const slng = lon + (gx / gridSteps) * dLonMax
      const slat = lat + (gy / gridSteps) * dLatMax
      if (haversineKm(lon, lat, slng, slat) <= radiusKm) {
        samplePts.push([slng, slat])
      }
    }
  }
  const diskAreaKm2 = Math.PI * radiusKm * radiusKm
  const cellArea = samplePts.length > 0 ? diskAreaKm2 / samplePts.length : diskAreaKm2
  const areaByCode = {}
  const popByCode = {}
  let centerWard = null

  for (const w of indexedWards) {
    if (!w.bbox) continue
    if (w.bbox[0] <= lon && lon <= w.bbox[2] && w.bbox[1] <= lat && lat <= w.bbox[3]) {
      if (pointInGeometry(lon, lat, w.f.geometry)) {
        centerWard = w
        break
      }
    }
  }

  for (const [slng, slat] of samplePts) {
    for (const w of indexedWards) {
      if (!w.bbox || !w.code) continue
      if (w.bbox[0] <= slng && slng <= w.bbox[2] && w.bbox[1] <= slat && slat <= w.bbox[3]) {
        if (pointInGeometry(slng, slat, w.f.geometry)) {
          areaByCode[w.code] = (areaByCode[w.code] || 0) + cellArea
          popByCode[w.code] = w
          break
        }
      }
    }
  }

  let estimatedPopulation = 0
  const matchedCodes = Object.keys(areaByCode)
  if (matchedCodes.length > 0) {
    for (const code of matchedCodes) {
      const w = popByCode[code]
      const est = w.density > 0 ? Math.min(w.pop || Infinity, w.density * areaByCode[code]) : 0
      estimatedPopulation += est
    }
    estimatedPopulation = Math.round(estimatedPopulation)
  } else if (centerWard?.density > 0) {
    estimatedPopulation = Math.round(Math.min(centerWard.pop || Infinity, centerWard.density * diskAreaKm2))
  }

  const nearbyWards = []
  for (const w of indexedWards) {
    if (!w.center) continue
    const dist = haversineKm(lon, lat, w.center[0], w.center[1])
    const contains = centerWard?.code === w.code
    const intersects = Boolean(w.code && areaByCode[w.code] > 0)
    if (contains || intersects || dist <= radiusKm) {
      nearbyWards.push({
        ward_code: w.f.properties?.ward_code,
        name: w.f.properties?.name,
        population: w.pop,
        distanceKm: Number(dist.toFixed(1)),
        contains,
        feature: w.f,
      })
    }
  }
  nearbyWards.sort((a, b) => Number(b.contains) - Number(a.contains) || a.distanceKm - b.distanceKm)

  return {
    center: [lon, lat],
    radiusKm,
    companiesCount,
    companiesBySector: Object.entries(companiesBySector)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    poisCount,
    schoolsCount,
    higherEdCount,
    poisByCategory: Object.entries(poisByCategory)
      .map(([category, count]) => ({ category, label: POI_LABELS[category] || category, count }))
      .sort((a, b) => b.count - a.count),
    nearbyWards,
    estimatedPopulation,
    circleFeature: makeCircleGeoJson([lon, lat], radiusKm),
  }
}
