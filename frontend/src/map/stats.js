import { POI_LABELS, formatSource } from './layers.js'

// Lấy top N theo dân số; bỏ xã có population = null
export function getTopPopulation(geojson, n = 10) {
  const features = geojson?.features ?? []
  const valid = features
    .map((f) => f.properties)
    .filter((p) => typeof p?.population === 'number' && Number.isFinite(p.population))
  const top = [...valid]
    .sort((a, b) => b.population - a.population)
    .slice(0, n)
  return {
    top,
    total: features.length,
    missing: features.length - valid.length,
    year: top[0]?.population_year ?? null,
    source: top[0]?.source_population ?? null,
  }
}

function groupFeatures(geojson, getEntry, lastLabel = null) {
  const features = geojson?.features ?? []
  const counts = new Map()
  const sources = new Set()
  for (const f of features) {
    const p = f?.properties ?? {}
    const { key, label } = getEntry(p)
    const prev = counts.get(label)
    if (prev) prev.count += 1
    else counts.set(label, { key, label, count: 1 })
    if (typeof p.source === 'string' && p.source.trim()) {
      sources.add(formatSource(p.source))
    }
  }
  const rows = [...counts.values()]
    .sort((a, b) => {
      if (lastLabel && a.label === lastLabel && b.label !== lastLabel) return 1
      if (lastLabel && b.label === lastLabel && a.label !== lastLabel) return -1
      return b.count - a.count
    })
  return { rows, total: features.length, sources: [...sources] }
}

export function getCompanyBySector(companiesGeo) {
  const features = companiesGeo?.features ?? []
  const counts = new Map()
  const sources = new Set()
  let multiSectorCount = 0
  for (const f of features) {
    const p = f?.properties ?? {}
    let secs
    if (Array.isArray(p.sectors) && p.sectors.length) {
      secs = [...new Set(p.sectors.map((s) => String(s || '').trim()).filter(Boolean))]
    } else {
      const s0 = typeof p.sector === 'string' && p.sector.trim() ? p.sector.trim() : 'Chưa xác định'
      secs = [s0]
    }
    if (secs.length > 1) multiSectorCount += 1
    for (const label of secs) {
      const prev = counts.get(label)
      if (prev) prev.count += 1
      else counts.set(label, { key: label, label, count: 1 })
    }
    if (typeof p.source === 'string' && p.source.trim()) {
      sources.add(formatSource(p.source))
    }
  }
  const rows = [...counts.values()].sort((a, b) => {
    if (a.label === 'Chưa xác định' && b.label !== 'Chưa xác định') return 1
    if (b.label === 'Chưa xác định' && a.label !== 'Chưa xác định') return -1
    return b.count - a.count
  })
  return {
    rows,
    total: features.length,
    multiSectorCount,
    isMultiSector: true,
    sources: [...sources],
  }
}

export function getPoiByCategory(poisGeo) {
  return groupFeatures(poisGeo, (p) => {
    const raw = typeof p.category === 'string' ? p.category.trim() : ''
    const key = raw && POI_LABELS[raw] ? raw : 'other'
    return { key, label: POI_LABELS[key] ?? raw ?? 'Khác' }
  })
}
